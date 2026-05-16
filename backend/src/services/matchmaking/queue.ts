import { redis, KEYS } from '../../config/redis';
import { prisma } from '../../config/prisma';
import { MatchmakingEntry, UCCampus, getDifficultyFromRank } from '../../types';
import { logger } from '../../utils/logger';
import { config } from '../../config';
import { v4 as uuidv4 } from 'uuid';

export interface MatchResult {
  gameId: string;
  roomId: string;
  player1: MatchmakingEntry;
  player2: MatchmakingEntry;
  major: string;
  majorCategory: string;
}

export async function joinQueue(entry: MatchmakingEntry): Promise<void> {
  const key = KEYS.matchmakingQueue(entry.majorCategory);
  await redis.setex(
    `${key}:${entry.userId}`,
    60,
    JSON.stringify(entry),
  );
  logger.debug('[Matchmaking] Player joined queue', { userId: entry.userId, category: entry.majorCategory });
}

export async function leaveQueue(userId: string, majorCategory: string): Promise<void> {
  const key = KEYS.matchmakingQueue(majorCategory);
  await redis.del(`${key}:${userId}`);
}

export async function findMatch(entry: MatchmakingEntry): Promise<MatchResult | null> {
  const key = KEYS.matchmakingQueue(entry.majorCategory);
  const allKeys = await redis.keys(`${key}:*`);

  const candidates: MatchmakingEntry[] = [];

  for (const k of allKeys) {
    if (k.endsWith(`:${entry.userId}`)) continue;
    const raw = await redis.get(k);
    if (!raw) continue;
    const candidate: MatchmakingEntry = JSON.parse(raw);
    if (candidate.campus === entry.campus) continue;
    candidates.push(candidate);
  }

  if (candidates.length === 0) return null;

  const waitTimeFactor = Math.min((Date.now() - entry.joinedAt) / config.game.matchmakingTimeoutMs, 1);
  const maxRankDiff = config.game.maxRankDifferenceForMatch * (1 + waitTimeFactor * 3);

  const eligible = candidates.filter(
    c => Math.abs(c.rankPoints - entry.rankPoints) <= maxRankDiff,
  );

  const match = eligible.length > 0
    ? eligible.sort((a, b) => Math.abs(a.rankPoints - entry.rankPoints) - Math.abs(b.rankPoints - entry.rankPoints))[0]
    : candidates.sort((a, b) => (a.joinedAt - entry.joinedAt) - (b.joinedAt - entry.joinedAt))[0];

  if (!match) return null;

  await redis.del(`${key}:${entry.userId}`);
  await redis.del(`${key}:${match.userId}`);

  const todayKey = new Date().toISOString().split('T')[0];
  const alreadyPlayed1 = await redis.get(KEYS.dailyMatch(entry.userId, todayKey));
  const alreadyPlayed2 = await redis.get(KEYS.dailyMatch(match.userId, todayKey));

  if (alreadyPlayed1 || alreadyPlayed2) {
    logger.info('[Matchmaking] Players already played today, allowing rematch');
  }

  const gameId = uuidv4();
  const roomId = `game:${gameId}`;
  const avgRankPoints = Math.round((entry.rankPoints + match.rankPoints) / 2);
  const difficulty = getDifficultyFromRank(avgRankPoints);

  const game = await prisma.game.create({
    data: {
      id: gameId,
      player1Id: entry.userId,
      player2Id: match.userId,
      major: entry.major,
      majorCategory: entry.majorCategory,
      difficulty,
      socketRoomId: roomId,
      status: 'WAITING',
    },
  });

  await redis.setex(KEYS.dailyMatch(entry.userId, todayKey), 86400, gameId);
  await redis.setex(KEYS.dailyMatch(match.userId, todayKey), 86400, gameId);

  return {
    gameId: game.id,
    roomId,
    player1: entry,
    player2: match,
    major: entry.major,
    majorCategory: entry.majorCategory,
  };
}
