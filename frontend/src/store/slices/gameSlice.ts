import { createSlice, PayloadAction } from '@reduxjs/toolkit';

export interface GameQuestion {
  index: number;
  total: number;
  questionText: string;
  options: [string, string, string, string];
  topic: string;
  timeMs: number;
}

export interface PlayerInfo {
  userId: string;
  displayName: string;
  campus: string;
  major: string;
  rankTier: string;
  score: number;
  isConnected: boolean;
  photoUrl?: string;
}

export interface QuestionResult {
  correctOption: number;
  explanation: string;
  player1Answer?: number;
  player2Answer?: number;
  scores: { player1: number; player2: number };
}

export interface GameFinishedPayload {
  winnerId: string | null;
  player1: {
    userId: string;
    displayName: string;
    score: number;
    pointsChange: number;
    newPoints: number;
    newTier: string;
  };
  player2: {
    userId: string;
    displayName: string;
    score: number;
    pointsChange: number;
    newPoints: number;
    newTier: string;
  };
}

type GameStatus = 'idle' | 'searching' | 'matched' | 'countdown' | 'question' | 'review' | 'finished' | 'timeout' | 'error';

interface GameState {
  status: GameStatus;
  gameId: string | null;
  roomId: string | null;
  myPlayer: PlayerInfo | null;
  opponent: PlayerInfo | null;
  currentQuestion: GameQuestion | null;
  questionResult: QuestionResult | null;
  myAnswer: number | null;
  opponentAnswered: boolean;
  countdownSeconds: number;
  gameResult: GameFinishedPayload | null;
  errorMessage: string | null;
  questionStartTime: number | null;
}

const initialState: GameState = {
  status: 'idle',
  gameId: null,
  roomId: null,
  myPlayer: null,
  opponent: null,
  currentQuestion: null,
  questionResult: null,
  myAnswer: null,
  opponentAnswered: false,
  countdownSeconds: 3,
  gameResult: null,
  errorMessage: null,
  questionStartTime: null,
};

const gameSlice = createSlice({
  name: 'game',
  initialState,
  reducers: {
    setSearching: (state) => {
      state.status = 'searching';
      state.errorMessage = null;
    },
    setMatched: (state, action: PayloadAction<{
      gameId: string;
      roomId: string;
      myPlayer: PlayerInfo;
      opponent: PlayerInfo;
    }>) => {
      state.status = 'matched';
      state.gameId = action.payload.gameId;
      state.roomId = action.payload.roomId;
      state.myPlayer = action.payload.myPlayer;
      state.opponent = action.payload.opponent;
    },
    setCountdown: (state, action: PayloadAction<number>) => {
      state.status = 'countdown';
      state.countdownSeconds = action.payload;
    },
    setQuestion: (state, action: PayloadAction<{ question: GameQuestion; scores: { player1: number; player2: number } }>) => {
      state.status = 'question';
      state.currentQuestion = action.payload.question;
      state.myAnswer = null;
      state.opponentAnswered = false;
      state.questionResult = null;
      state.questionStartTime = Date.now();
      if (state.myPlayer) state.myPlayer.score = action.payload.scores.player1;
      if (state.opponent) state.opponent.score = action.payload.scores.player2;
    },
    setMyAnswer: (state, action: PayloadAction<number>) => {
      state.myAnswer = action.payload;
    },
    setOpponentAnswered: (state) => {
      state.opponentAnswered = true;
    },
    setQuestionResult: (state, action: PayloadAction<QuestionResult>) => {
      state.status = 'review';
      state.questionResult = action.payload;
      if (state.myPlayer) state.myPlayer.score = action.payload.scores.player1;
      if (state.opponent) state.opponent.score = action.payload.scores.player2;
    },
    setGameFinished: (state, action: PayloadAction<GameFinishedPayload>) => {
      state.status = 'finished';
      state.gameResult = action.payload;
    },
    setGameTimeout: (state) => {
      state.status = 'timeout';
    },
    setGameError: (state, action: PayloadAction<string>) => {
      state.status = 'error';
      state.errorMessage = action.payload;
    },
    resetGame: () => initialState,
  },
});

export const {
  setSearching, setMatched, setCountdown, setQuestion,
  setMyAnswer, setOpponentAnswered, setQuestionResult,
  setGameFinished, setGameTimeout, setGameError, resetGame,
} = gameSlice.actions;

export default gameSlice.reducer;
