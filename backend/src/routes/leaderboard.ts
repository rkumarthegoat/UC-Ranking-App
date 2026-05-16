import { Router, Response } from 'express';
import { prisma } from '../config/prisma';
import { requireAuth, AuthRequest } from '../middleware/auth';

const router = Router();

router.get('/global', requireAuth, async (req: AuthRequest, res: Response) => {
  const limit = Math.min(parseInt(req.query.limit as string || '50', 10), 100);
  const offset = parseInt(req.query.offset as string || '0', 10);

  const users = await prisma.user.findMany({
    where: { isActive: true, totalGamesPlayed: { gte: 1 } },
    select: {
      id: true, displayName: true, photoUrl: true,
      campus: true, major: true, rankTier: true, rankPoints: true,
      wins: true, losses: true, totalGamesPlayed: true, currentStreak: true,
    },
    orderBy: { rankPoints: 'desc' },
    take: limit,
    skip: offset,
  });

  const myRank = await prisma.user.count({
    where: { rankPoints: { gt: (await prisma.user.findUnique({ where: { id: req.userId }, select: { rankPoints: true } }))?.rankPoints || 0 } },
  });

  res.json({ users, myRank: myRank + 1 });
});

router.get('/campus/:campus', requireAuth, async (req: AuthRequest, res: Response) => {
  const campus = req.params.campus.toUpperCase();

  const users = await prisma.user.findMany({
    where: { campus: campus as any, isActive: true, totalGamesPlayed: { gte: 1 } },
    select: {
      id: true, displayName: true, photoUrl: true,
      major: true, rankTier: true, rankPoints: true,
      wins: true, totalGamesPlayed: true,
    },
    orderBy: { rankPoints: 'desc' },
    take: 50,
  });

  res.json({ campus, users });
});

router.get('/major/:major', requireAuth, async (req: AuthRequest, res: Response) => {
  const major = decodeURIComponent(req.params.major);

  const users = await prisma.user.findMany({
    where: { majorCategory: major, isActive: true, totalGamesPlayed: { gte: 1 } },
    select: {
      id: true, displayName: true, photoUrl: true,
      campus: true, major: true, rankTier: true, rankPoints: true,
      wins: true, totalGamesPlayed: true,
    },
    orderBy: { rankPoints: 'desc' },
    take: 50,
  });

  res.json({ majorCategory: major, users });
});

router.get('/campus-standings', requireAuth, async (req: AuthRequest, res: Response) => {
  const standings = await prisma.user.groupBy({
    by: ['campus'],
    where: { isActive: true },
    _avg: { rankPoints: true },
    _count: { id: true },
    _sum: { wins: true },
  });

  const result = standings
    .map(s => ({
      campus: s.campus,
      averageRankPoints: Math.round(s._avg.rankPoints || 0),
      totalStudents: s._count.id,
      totalWins: s._sum.wins || 0,
    }))
    .sort((a, b) => b.averageRankPoints - a.averageRankPoints);

  res.json({ campuses: result });
});

export default router;
