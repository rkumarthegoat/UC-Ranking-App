import { Router, Response } from 'express';
import { prisma } from '../config/prisma';
import { requireAuth, AuthRequest } from '../middleware/auth';

const router = Router();

router.get('/:gameId', requireAuth, async (req: AuthRequest, res: Response) => {
  const game = await prisma.game.findUnique({
    where: { id: req.params.gameId },
    include: {
      player1: { select: { id: true, displayName: true, campus: true, rankTier: true, photoUrl: true } },
      player2: { select: { id: true, displayName: true, campus: true, rankTier: true, photoUrl: true } },
      questions: {
        include: { question: true },
        orderBy: { orderIndex: 'asc' },
      },
      answers: {
        where: { userId: req.userId },
      },
    },
  });

  if (!game) {
    res.status(404).json({ error: 'Game not found' });
    return;
  }

  const isPlayer = game.player1Id === req.userId || game.player2Id === req.userId;
  if (!isPlayer) {
    res.status(403).json({ error: 'Access denied' });
    return;
  }

  res.json({ game });
});

router.get('/:gameId/review', requireAuth, async (req: AuthRequest, res: Response) => {
  const game = await prisma.game.findUnique({
    where: { id: req.params.gameId, status: 'COMPLETED' },
    include: {
      player1: { select: { id: true, displayName: true, campus: true, photoUrl: true } },
      player2: { select: { id: true, displayName: true, campus: true, photoUrl: true } },
      questions: {
        include: { question: true },
        orderBy: { orderIndex: 'asc' },
      },
      answers: true,
    },
  });

  if (!game) {
    res.status(404).json({ error: 'Game not found or not completed' });
    return;
  }

  const isPlayer = game.player1Id === req.userId || game.player2Id === req.userId;
  if (!isPlayer) {
    res.status(403).json({ error: 'Access denied' });
    return;
  }

  res.json({ game });
});

export default router;
