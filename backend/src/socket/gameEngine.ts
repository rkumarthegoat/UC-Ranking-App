import { Server, Socket } from 'socket.io';
import { prisma } from '../config/prisma';
import { redis, KEYS } from '../config/redis';
import { auth } from '../config/firebase';
import { config } from '../config';
import { logger } from '../utils/logger';
import { getQuestionsForGame } from '../services/ai/questionGenerator';
import { calculateElo, calculateQuestionPoints } from '../services/ranking/elo';
import { joinQueue, leaveQueue, findMatch } from '../services/matchmaking/queue';
import {
  GameState, PlayerState, UCCampus, RankTier, QuestionDifficulty,
  getMajorCategory, getDifficultyFromRank,
} from '../types';

const activeGames = new Map<string, GameState>();
const userSockets = new Map<string, string>();

export function initGameEngine(io: Server) {
  io.use(async (socket, next) => {
    const token = socket.handshake.auth.token;
    if (!token) return next(new Error('No token'));

    try {
      const decoded = await auth.verifyIdToken(token);
      const user = await prisma.user.findUnique({
        where: { firebaseUid: decoded.uid },
        select: { id: true, isActive: true },
      });
      if (!user || !user.isActive) return next(new Error('Unauthorized'));
      (socket as any).userId = user.id;
      next();
    } catch {
      next(new Error('Invalid token'));
    }
  });

  io.on('connection', async (socket: Socket) => {
    const userId = (socket as any).userId as string;
    userSockets.set(userId, socket.id);
    logger.debug('[Socket] User connected', { userId, socketId: socket.id });

    socket.on('matchmaking:join', async (data: { major: string }) => {
      try {
        const user = await prisma.user.findUnique({
          where: { id: userId },
          select: { id: true, campus: true, major: true, rankPoints: true, displayName: true, rankTier: true },
        });
        if (!user) return;

        const majorCategory = getMajorCategory(data.major || user.major);
        const entry = {
          userId: user.id,
          major: data.major || user.major,
          majorCategory,
          campus: user.campus as UCCampus,
          rankPoints: user.rankPoints,
          socketId: socket.id,
          joinedAt: Date.now(),
        };

        await joinQueue(entry);
        socket.emit('matchmaking:searching', { message: 'Searching for opponent...' });

        const pollMatch = async (attempts = 0) => {
          if (attempts > 30) {
            await leaveQueue(userId, majorCategory);
            socket.emit('matchmaking:timeout', { message: 'No opponent found. Try again.' });
            return;
          }

          const currentSocketId = userSockets.get(userId);
          if (currentSocketId !== socket.id) return;

          const match = await findMatch(entry);
          if (!match) {
            setTimeout(() => pollMatch(attempts + 1), 1000);
            return;
          }

          const questions = await getQuestionsForGame(
            match.major,
            match.majorCategory,
            getDifficultyFromRank(Math.round((match.player1.rankPoints + match.player2.rankPoints) / 2)),
            match.player1.userId,
            match.player2.userId,
            config.game.questionsPerGame,
          );

          const [p1User, p2User] = await Promise.all([
            prisma.user.findUnique({
              where: { id: match.player1.userId },
              select: { displayName: true, rankTier: true, photoUrl: true },
            }),
            prisma.user.findUnique({
              where: { id: match.player2.userId },
              select: { displayName: true, rankTier: true, photoUrl: true },
            }),
          ]);

          const gameState: GameState = {
            gameId: match.gameId,
            roomId: match.roomId,
            player1: {
              userId: match.player1.userId,
              displayName: p1User?.displayName || 'Player 1',
              campus: match.player1.campus,
              major: match.player1.major,
              rankTier: p1User?.rankTier as RankTier || RankTier.BRONZE,
              score: 0,
              isConnected: true,
              photoUrl: p1User?.photoUrl || undefined,
            },
            player2: {
              userId: match.player2.userId,
              displayName: p2User?.displayName || 'Player 2',
              campus: match.player2.campus,
              major: match.player2.major,
              rankTier: p2User?.rankTier as RankTier || RankTier.BRONZE,
              score: 0,
              isConnected: true,
              photoUrl: p2User?.photoUrl || undefined,
            },
            questions,
            currentQuestionIndex: -1,
            status: 'countdown',
            timePerQuestion: config.game.timePerQuestionMs,
          };

          activeGames.set(match.gameId, gameState);

          const p1Socket = io.sockets.sockets.get(match.player1.socketId);
          const p2Socket = io.sockets.sockets.get(match.player2.socketId);

          p1Socket?.join(match.roomId);
          p2Socket?.join(match.roomId);

          await prisma.game.update({
            where: { id: match.gameId },
            data: { status: 'IN_PROGRESS', startedAt: new Date() },
          });

          io.to(match.roomId).emit('game:matched', {
            gameId: match.gameId,
            roomId: match.roomId,
            opponent: {
              p1: { ...gameState.player1 },
              p2: { ...gameState.player2 },
            },
            major: match.major,
            questionCount: questions.length,
          });

          await prisma.gameQuestion.createMany({
            data: questions.map(q => ({
              gameId: match.gameId,
              questionId: q.id,
              orderIndex: q.orderIndex,
            })),
          });

          startCountdown(io, match.gameId);
        };

        setTimeout(() => pollMatch(0), 500);
      } catch (err) {
        logger.error('[Socket] Matchmaking error', { err });
        socket.emit('error', { message: 'Matchmaking failed' });
      }
    });

    socket.on('matchmaking:leave', async () => {
      const user = await prisma.user.findUnique({
        where: { id: userId },
        select: { major: true },
      });
      if (user) {
        await leaveQueue(userId, getMajorCategory(user.major));
      }
      socket.emit('matchmaking:left');
    });

    socket.on('game:answer', async (data: { gameId: string; questionIndex: number; selectedOption: number; timeMs: number }) => {
      try {
        const game = activeGames.get(data.gameId);
        if (!game || game.status !== 'question') return;
        if (game.currentQuestionIndex !== data.questionIndex) return;

        const isPlayer1 = game.player1.userId === userId;
        const isPlayer2 = game.player2.userId === userId;
        if (!isPlayer1 && !isPlayer2) return;

        const player = isPlayer1 ? game.player1 : game.player2;
        if (player.currentAnswer !== undefined) return;

        const question = game.questions[data.questionIndex];
        const isCorrect = data.selectedOption === question.correctOption;
        const points = calculateQuestionPoints(isCorrect, data.timeMs, config.game.timePerQuestionMs);

        player.currentAnswer = data.selectedOption;
        player.answeredAt = Date.now();
        if (isCorrect) player.score += points;

        await prisma.gameAnswer.create({
          data: {
            gameId: data.gameId,
            questionId: question.id,
            userId,
            selectedOption: data.selectedOption,
            isCorrect,
            timeMs: data.timeMs,
            pointsEarned: points,
          },
        });

        socket.emit('game:answer:ack', { isCorrect, points, correctOption: question.correctOption });

        io.to(game.roomId).emit('game:opponent_answered', {
          playerId: userId,
          answered: true,
        });

        const bothAnswered =
          game.player1.currentAnswer !== undefined &&
          game.player2.currentAnswer !== undefined;

        if (bothAnswered) {
          showQuestionResult(io, data.gameId);
        }
      } catch (err) {
        logger.error('[Socket] Answer error', { err });
      }
    });

    socket.on('disconnect', () => {
      userSockets.delete(userId);
      logger.debug('[Socket] User disconnected', { userId });

      for (const [gameId, game] of activeGames.entries()) {
        if (game.player1.userId === userId) game.player1.isConnected = false;
        if (game.player2.userId === userId) game.player2.isConnected = false;

        if (!game.player1.isConnected && !game.player2.isConnected) {
          abandonGame(io, gameId);
        }
      }
    });

    socket.on('game:reconnect', async (data: { gameId: string }) => {
      const game = activeGames.get(data.gameId);
      if (!game) return;

      const isPlayer = game.player1.userId === userId || game.player2.userId === userId;
      if (!isPlayer) return;

      socket.join(game.roomId);
      if (game.player1.userId === userId) game.player1.isConnected = true;
      if (game.player2.userId === userId) game.player2.isConnected = true;

      socket.emit('game:state', {
        gameState: sanitizeGameState(game, userId),
      });
    });
  });
}

function startCountdown(io: Server, gameId: string) {
  const game = activeGames.get(gameId);
  if (!game) return;

  game.status = 'countdown';
  io.to(game.roomId).emit('game:countdown', { seconds: 3 });

  setTimeout(() => sendNextQuestion(io, gameId), config.game.countdownMs);
}

function sendNextQuestion(io: Server, gameId: string) {
  const game = activeGames.get(gameId);
  if (!game) return;

  game.currentQuestionIndex++;

  if (game.currentQuestionIndex >= game.questions.length) {
    finishGame(io, gameId);
    return;
  }

  game.status = 'question';
  game.questionStartTime = Date.now();
  game.player1.currentAnswer = undefined;
  game.player2.currentAnswer = undefined;
  game.player1.answeredAt = undefined;
  game.player2.answeredAt = undefined;

  const question = game.questions[game.currentQuestionIndex];
  const clientQuestion = {
    index: game.currentQuestionIndex,
    total: game.questions.length,
    questionText: question.questionText,
    options: question.options,
    topic: question.topic,
    timeMs: config.game.timePerQuestionMs,
  };

  io.to(game.roomId).emit('game:question', {
    question: clientQuestion,
    scores: {
      player1: game.player1.score,
      player2: game.player2.score,
    },
  });

  setTimeout(() => {
    const currentGame = activeGames.get(gameId);
    if (!currentGame || currentGame.currentQuestionIndex !== game.currentQuestionIndex) return;
    if (currentGame.status === 'question') {
      showQuestionResult(io, gameId);
    }
  }, config.game.timePerQuestionMs + 500);
}

function showQuestionResult(io: Server, gameId: string) {
  const game = activeGames.get(gameId);
  if (!game || game.status !== 'question') return;

  game.status = 'review';
  const question = game.questions[game.currentQuestionIndex];

  io.to(game.roomId).emit('game:question_result', {
    correctOption: question.correctOption,
    explanation: question.explanation,
    player1Answer: game.player1.currentAnswer,
    player2Answer: game.player2.currentAnswer,
    scores: {
      player1: game.player1.score,
      player2: game.player2.score,
    },
  });

  setTimeout(() => sendNextQuestion(io, gameId), config.game.reviewTimeMs);
}

async function finishGame(io: Server, gameId: string) {
  const game = activeGames.get(gameId);
  if (!game) return;

  game.status = 'finished';

  const winnerId =
    game.player1.score > game.player2.score ? game.player1.userId :
    game.player2.score > game.player1.score ? game.player2.userId :
    null;

  const [p1, p2] = await Promise.all([
    prisma.user.findUnique({ where: { id: game.player1.userId }, select: { rankPoints: true, currentStreak: true, wins: true, losses: true } }),
    prisma.user.findUnique({ where: { id: game.player2.userId }, select: { rankPoints: true, currentStreak: true, wins: true, losses: true } }),
  ]);

  if (!p1 || !p2) return;

  const eloResult = calculateElo(
    p1.rankPoints, p2.rankPoints,
    game.player1.score, game.player2.score,
    p1.currentStreak, p2.currentStreak,
  );

  const p1Won = winnerId === game.player1.userId;
  const p2Won = winnerId === game.player2.userId;

  await Promise.all([
    prisma.user.update({
      where: { id: game.player1.userId },
      data: {
        rankPoints: eloResult.player1NewPoints,
        rankTier: eloResult.player1NewTier,
        wins: p1Won ? { increment: 1 } : undefined,
        losses: !p1Won && winnerId !== null ? { increment: 1 } : undefined,
        currentStreak: p1Won ? { increment: 1 } : 0,
        bestStreak: p1Won ? { increment: 1 } : undefined,
        totalGamesPlayed: { increment: 1 },
        lastPlayedAt: new Date(),
      },
    }),
    prisma.user.update({
      where: { id: game.player2.userId },
      data: {
        rankPoints: eloResult.player2NewPoints,
        rankTier: eloResult.player2NewTier,
        wins: p2Won ? { increment: 1 } : undefined,
        losses: !p2Won && winnerId !== null ? { increment: 1 } : undefined,
        currentStreak: p2Won ? { increment: 1 } : 0,
        bestStreak: p2Won ? { increment: 1 } : undefined,
        totalGamesPlayed: { increment: 1 },
        lastPlayedAt: new Date(),
      },
    }),
    prisma.game.update({
      where: { id: gameId },
      data: {
        status: 'COMPLETED',
        winnerId,
        player1Score: game.player1.score,
        player2Score: game.player2.score,
        player1Points: eloResult.player1Change,
        player2Points: eloResult.player2Change,
        eloChange: Math.abs(eloResult.player1Change),
        completedAt: new Date(),
      },
    }),
    prisma.questionSeen.createMany({
      data: game.questions.flatMap(q => [
        { userId: game.player1.userId, questionId: q.id },
        { userId: game.player2.userId, questionId: q.id },
      ]),
      skipDuplicates: true,
    }),
  ]);

  io.to(game.roomId).emit('game:finished', {
    winnerId,
    player1: {
      userId: game.player1.userId,
      displayName: game.player1.displayName,
      score: game.player1.score,
      pointsChange: eloResult.player1Change,
      newPoints: eloResult.player1NewPoints,
      newTier: eloResult.player1NewTier,
    },
    player2: {
      userId: game.player2.userId,
      displayName: game.player2.displayName,
      score: game.player2.score,
      pointsChange: eloResult.player2Change,
      newPoints: eloResult.player2NewPoints,
      newTier: eloResult.player2NewTier,
    },
  });

  activeGames.delete(gameId);
}

async function abandonGame(io: Server, gameId: string) {
  const game = activeGames.get(gameId);
  if (!game) return;

  await prisma.game.update({
    where: { id: gameId },
    data: { status: 'ABANDONED', completedAt: new Date() },
  });

  io.to(game.roomId).emit('game:abandoned');
  activeGames.delete(gameId);
}

function sanitizeGameState(game: GameState, requestingUserId: string) {
  return {
    gameId: game.gameId,
    status: game.status,
    currentQuestionIndex: game.currentQuestionIndex,
    player1: { ...game.player1, currentAnswer: undefined },
    player2: { ...game.player2, currentAnswer: undefined },
  };
}

enum RankTier {
  BRONZE = 'BRONZE',
  SILVER = 'SILVER',
  GOLD = 'GOLD',
  DIAMOND = 'DIAMOND',
  ELITE = 'ELITE',
}
