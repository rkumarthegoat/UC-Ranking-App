export enum UCCampus {
  UCLA = 'UCLA',
  UCSD = 'UCSD',
  UCB = 'UCB',
  UCSB = 'UCSB',
  UCI = 'UCI',
  UCD = 'UCD',
  UCSC = 'UCSC',
  UCR = 'UCR',
  UCM = 'UCM',
}

export const UC_CAMPUS_NAMES: Record<UCCampus, string> = {
  UCLA: 'UC Los Angeles',
  UCSD: 'UC San Diego',
  UCB: 'UC Berkeley',
  UCSB: 'UC Santa Barbara',
  UCI: 'UC Irvine',
  UCD: 'UC Davis',
  UCSC: 'UC Santa Cruz',
  UCR: 'UC Riverside',
  UCM: 'UC Merced',
};

export const UC_EMAIL_DOMAINS: Record<UCCampus, string[]> = {
  UCLA: ['ucla.edu', 'g.ucla.edu'],
  UCSD: ['ucsd.edu', 'eng.ucsd.edu'],
  UCB: ['berkeley.edu', 'grad.berkeley.edu'],
  UCSB: ['ucsb.edu', 'geog.ucsb.edu'],
  UCI: ['uci.edu', 'ics.uci.edu'],
  UCD: ['ucdavis.edu', 'ucd.edu'],
  UCSC: ['ucsc.edu', 'soe.ucsc.edu'],
  UCR: ['ucr.edu'],
  UCM: ['ucmerced.edu', 'ucm.edu'],
};

export enum RankTier {
  BRONZE = 'BRONZE',
  SILVER = 'SILVER',
  GOLD = 'GOLD',
  DIAMOND = 'DIAMOND',
  ELITE = 'ELITE',
}

export const RANK_THRESHOLDS: Record<RankTier, number> = {
  BRONZE: 0,
  SILVER: 1200,
  GOLD: 1500,
  DIAMOND: 1800,
  ELITE: 2100,
};

export enum QuestionDifficulty {
  EASY = 'EASY',
  MEDIUM = 'MEDIUM',
  HARD = 'HARD',
  EXPERT = 'EXPERT',
}

export enum BloomLevel {
  REMEMBER = 'REMEMBER',
  UNDERSTAND = 'UNDERSTAND',
  APPLY = 'APPLY',
  ANALYZE = 'ANALYZE',
  EVALUATE = 'EVALUATE',
  CREATE = 'CREATE',
}

export interface UserProfile {
  id: string;
  firebaseUid: string;
  email: string;
  displayName: string;
  photoUrl?: string;
  campus: UCCampus;
  major: string;
  majorCategory: string;
  graduationYear: number;
  rankPoints: number;
  rankTier: RankTier;
  wins: number;
  losses: number;
  currentStreak: number;
  bestStreak: number;
  totalGamesPlayed: number;
  winRate: number;
  isVerified: boolean;
}

export interface Question {
  id: string;
  major: string;
  majorCategory: string;
  topic: string;
  difficulty: QuestionDifficulty;
  bloomLevel: BloomLevel;
  questionText: string;
  options: [string, string, string, string];
  correctOption: number;
  explanation: string;
}

export interface GameQuestion extends Question {
  orderIndex: number;
}

export interface GameState {
  gameId: string;
  roomId: string;
  player1: PlayerState;
  player2: PlayerState;
  questions: GameQuestion[];
  currentQuestionIndex: number;
  status: 'waiting' | 'countdown' | 'question' | 'review' | 'finished';
  questionStartTime?: number;
  timePerQuestion: number;
}

export interface PlayerState {
  userId: string;
  displayName: string;
  campus: UCCampus;
  major: string;
  rankTier: RankTier;
  score: number;
  currentAnswer?: number;
  answeredAt?: number;
  isConnected: boolean;
  photoUrl?: string;
}

export interface AnswerSubmission {
  gameId: string;
  questionIndex: number;
  selectedOption: number;
  timeMs: number;
}

export interface GameResult {
  gameId: string;
  winnerId: string | null;
  player1: { userId: string; score: number; pointsChange: number };
  player2: { userId: string; score: number; pointsChange: number };
  newRankTiers: { player1: RankTier; player2: RankTier };
}

export interface MatchmakingEntry {
  userId: string;
  major: string;
  majorCategory: string;
  campus: UCCampus;
  rankPoints: number;
  socketId: string;
  joinedAt: number;
}

export const MAJOR_CATEGORIES: Record<string, string[]> = {
  'Computer Science': [
    'Computer Science', 'Computer Engineering', 'Software Engineering',
    'Data Science', 'Information Systems', 'Cybersecurity', 'AI & Machine Learning',
  ],
  'Biology': [
    'Biology', 'Biochemistry', 'Molecular Biology', 'Neuroscience',
    'Microbiology', 'Ecology', 'Genetics',
  ],
  'Chemistry': [
    'Chemistry', 'Chemical Engineering', 'Materials Science', 'Biochemistry',
  ],
  'Physics': [
    'Physics', 'Astrophysics', 'Applied Physics', 'Engineering Physics',
  ],
  'Mathematics': [
    'Mathematics', 'Applied Mathematics', 'Statistics', 'Pure Mathematics',
  ],
  'Economics': [
    'Economics', 'Business Economics', 'Econometrics', 'Finance',
  ],
  'Psychology': [
    'Psychology', 'Cognitive Science', 'Behavioral Science', 'Clinical Psychology',
  ],
  'Political Science': [
    'Political Science', 'International Relations', 'Public Policy', 'Law & Society',
  ],
  'Engineering': [
    'Mechanical Engineering', 'Civil Engineering', 'Electrical Engineering',
    'Aerospace Engineering', 'Biomedical Engineering', 'Environmental Engineering',
  ],
  'Humanities': [
    'History', 'Philosophy', 'English Literature', 'Linguistics',
    'Comparative Literature', 'Art History', 'Religious Studies',
  ],
  'Social Sciences': [
    'Sociology', 'Anthropology', 'Geography', 'Communication Studies',
    'Gender Studies', 'Ethnic Studies',
  ],
  'Arts': [
    'Fine Art', 'Graphic Design', 'Film & Media Studies', 'Music',
    'Theater', 'Dance', 'Architecture',
  ],
  'Business': [
    'Business Administration', 'Marketing', 'Management', 'Accounting',
    'Entrepreneurship', 'Supply Chain Management',
  ],
  'Medicine & Health': [
    'Pre-Medicine', 'Public Health', 'Nursing', 'Kinesiology',
    'Nutrition', 'Pharmacy', 'Dentistry Pre-track',
  ],
  'Environmental Science': [
    'Environmental Science', 'Environmental Studies', 'Ecology',
    'Marine Biology', 'Conservation Biology',
  ],
};

export function getMajorCategory(major: string): string {
  for (const [category, majors] of Object.entries(MAJOR_CATEGORIES)) {
    if (majors.some(m => m.toLowerCase() === major.toLowerCase())) {
      return category;
    }
  }
  return 'General Studies';
}

export function getDifficultyFromRank(rankPoints: number): QuestionDifficulty {
  if (rankPoints < 1100) return QuestionDifficulty.EASY;
  if (rankPoints < 1400) return QuestionDifficulty.MEDIUM;
  if (rankPoints < 1700) return QuestionDifficulty.HARD;
  return QuestionDifficulty.EXPERT;
}

export function getTierFromPoints(points: number): RankTier {
  if (points >= RANK_THRESHOLDS.ELITE) return RankTier.ELITE;
  if (points >= RANK_THRESHOLDS.DIAMOND) return RankTier.DIAMOND;
  if (points >= RANK_THRESHOLDS.GOLD) return RankTier.GOLD;
  if (points >= RANK_THRESHOLDS.SILVER) return RankTier.SILVER;
  return RankTier.BRONZE;
}
