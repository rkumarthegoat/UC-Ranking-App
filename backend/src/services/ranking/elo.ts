import { RankTier, getTierFromPoints } from '../../types';

const K_FACTOR = 32;
const SPEED_BONUS_MAX = 200;
const STREAK_BONUS = 50;

export interface EloResult {
  player1NewPoints: number;
  player2NewPoints: number;
  player1Change: number;
  player2Change: number;
  player1NewTier: RankTier;
  player2NewTier: RankTier;
}

export function calculateElo(
  player1Points: number,
  player2Points: number,
  player1Score: number,
  player2Score: number,
  player1Streak: number,
  player2Streak: number,
): EloResult {
  const expected1 = 1 / (1 + Math.pow(10, (player2Points - player1Points) / 400));
  const expected2 = 1 - expected1;

  let actual1: number;
  let actual2: number;

  if (player1Score > player2Score) {
    actual1 = 1;
    actual2 = 0;
  } else if (player2Score > player1Score) {
    actual1 = 0;
    actual2 = 1;
  } else {
    actual1 = 0.5;
    actual2 = 0.5;
  }

  const baseChange1 = Math.round(K_FACTOR * (actual1 - expected1));
  const baseChange2 = Math.round(K_FACTOR * (actual2 - expected2));

  const streakBonus1 = actual1 === 1 ? Math.min(player1Streak * STREAK_BONUS, 150) : 0;
  const streakBonus2 = actual2 === 1 ? Math.min(player2Streak * STREAK_BONUS, 150) : 0;

  const change1 = baseChange1 + streakBonus1;
  const change2 = baseChange2 + streakBonus2;

  const new1 = Math.max(0, player1Points + change1);
  const new2 = Math.max(0, player2Points + change2);

  return {
    player1NewPoints: new1,
    player2NewPoints: new2,
    player1Change: change1,
    player2Change: change2,
    player1NewTier: getTierFromPoints(new1),
    player2NewTier: getTierFromPoints(new2),
  };
}

export function calculateQuestionPoints(
  isCorrect: boolean,
  timeMs: number,
  maxTimeMs: number,
): number {
  if (!isCorrect) return 0;
  const timeFraction = Math.max(0, 1 - timeMs / maxTimeMs);
  const speedBonus = Math.round(SPEED_BONUS_MAX * timeFraction);
  return 100 + speedBonus;
}
