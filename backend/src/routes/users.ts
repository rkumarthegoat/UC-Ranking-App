import { Router, Response } from 'express';
import { z } from 'zod';
import { prisma } from '../config/prisma';
import { requireAuth, AuthRequest } from '../middleware/auth';
import { validate } from '../middleware/validate';
import { getMajorCategory } from '../types';

const router = Router();

const updateProfileSchema = z.object({
  displayName: z.string().min(2).max(50).optional(),
  photoUrl: z.string().url().optional().nullable(),
  major: z.string().min(2).max(100).optional(),
  graduationYear: z.number().int().min(2024).max(2030).optional(),
});

router.patch('/profile', requireAuth, validate(updateProfileSchema), async (req: AuthRequest, res: Response) => {
  const { displayName, photoUrl, major, graduationYear } = req.body;

  const updateData: any = {};
  if (displayName) updateData.displayName = displayName;
  if (photoUrl !== undefined) updateData.photoUrl = photoUrl;
  if (major) {
    updateData.major = major;
    updateData.majorCategory = getMajorCategory(major);
  }
  if (graduationYear) updateData.graduationYear = graduationYear;

  const user = await prisma.user.update({
    where: { id: req.userId },
    data: updateData,
    select: {
      id: true, displayName: true, photoUrl: true, major: true,
      majorCategory: true, graduationYear: true,
    },
  });

  res.json({ user });
});

router.get('/:userId', requireAuth, async (req: AuthRequest, res: Response) => {
  const user = await prisma.user.findUnique({
    where: { id: req.params.userId },
    select: {
      id: true, displayName: true, photoUrl: true,
      campus: true, major: true, majorCategory: true, graduationYear: true,
      rankPoints: true, rankTier: true, wins: true, losses: true,
      currentStreak: true, bestStreak: true, totalGamesPlayed: true,
      createdAt: true,
    },
  });

  if (!user) {
    res.status(404).json({ error: 'User not found' });
    return;
  }

  const winRate = user.totalGamesPlayed > 0
    ? Math.round((user.wins / user.totalGamesPlayed) * 100)
    : 0;

  res.json({ user: { ...user, winRate } });
});

router.get('/:userId/history', requireAuth, async (req: AuthRequest, res: Response) => {
  const page = parseInt(req.query.page as string || '1', 10);
  const limit = 10;
  const skip = (page - 1) * limit;

  const games = await prisma.game.findMany({
    where: {
      OR: [{ player1Id: req.params.userId }, { player2Id: req.params.userId }],
      status: 'COMPLETED',
    },
    include: {
      player1: { select: { id: true, displayName: true, campus: true, rankTier: true, photoUrl: true } },
      player2: { select: { id: true, displayName: true, campus: true, rankTier: true, photoUrl: true } },
    },
    orderBy: { completedAt: 'desc' },
    skip,
    take: limit,
  });

  res.json({ games, page, hasMore: games.length === limit });
});

router.get('/:userId/achievements', requireAuth, async (req: AuthRequest, res: Response) => {
  const achievements = await prisma.userAchievement.findMany({
    where: { userId: req.params.userId },
    include: { achievement: true },
    orderBy: { earnedAt: 'desc' },
  });

  res.json({ achievements });
});

export default router;
