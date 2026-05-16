import { Router, Response } from 'express';
import { z } from 'zod';
import { prisma } from '../config/prisma';
import { auth } from '../config/firebase';
import { requireAuth, AuthRequest } from '../middleware/auth';
import { validate } from '../middleware/validate';
import { getMajorCategory, getTierFromPoints, UC_EMAIL_DOMAINS } from '../types';

const router = Router();

const registerSchema = z.object({
  firebaseToken: z.string().min(1),
  displayName: z.string().min(2).max(50),
  campus: z.enum(['UCLA', 'UCSD', 'UCB', 'UCSB', 'UCI', 'UCD', 'UCSC', 'UCR', 'UCM']),
  major: z.string().min(2).max(100),
  graduationYear: z.number().int().min(2024).max(2030),
  photoUrl: z.string().url().optional(),
});

router.post('/register', validate(registerSchema), async (req, res: Response) => {
  try {
    const { firebaseToken, displayName, campus, major, graduationYear, photoUrl } = req.body;

    const decoded = await auth.verifyIdToken(firebaseToken);
    const email = decoded.email;

    if (!email) {
      res.status(400).json({ error: 'Email not found in token' });
      return;
    }

    const emailDomain = email.split('@')[1]?.toLowerCase();
    const validDomains = Object.values(UC_EMAIL_DOMAINS).flat();
    if (!validDomains.includes(emailDomain)) {
      res.status(403).json({
        error: 'Only UC student email addresses (.edu) are allowed',
        validDomains: validDomains.filter(d => d.endsWith('.edu')),
      });
      return;
    }

    const existingUser = await prisma.user.findUnique({
      where: { firebaseUid: decoded.uid },
    });

    if (existingUser) {
      res.status(409).json({ error: 'Account already registered' });
      return;
    }

    const existingEmail = await prisma.user.findUnique({ where: { email } });
    if (existingEmail) {
      res.status(409).json({ error: 'Email already in use' });
      return;
    }

    const majorCategory = getMajorCategory(major);

    const user = await prisma.user.create({
      data: {
        firebaseUid: decoded.uid,
        email,
        displayName,
        campus,
        major,
        majorCategory,
        graduationYear,
        photoUrl,
        rankPoints: 1000,
        rankTier: 'BRONZE',
        isVerified: decoded.email_verified || false,
      },
    });

    res.status(201).json({
      user: {
        id: user.id,
        email: user.email,
        displayName: user.displayName,
        campus: user.campus,
        major: user.major,
        rankTier: user.rankTier,
        rankPoints: user.rankPoints,
        isVerified: user.isVerified,
      },
    });
  } catch (err: any) {
    if (err.code === 'auth/id-token-expired') {
      res.status(401).json({ error: 'Token expired' });
      return;
    }
    console.error('[Auth] Register error:', err);
    res.status(500).json({ error: 'Registration failed' });
  }
});

router.get('/me', requireAuth, async (req: AuthRequest, res: Response) => {
  const user = await prisma.user.findUnique({
    where: { id: req.userId },
    select: {
      id: true, email: true, displayName: true, photoUrl: true,
      campus: true, major: true, majorCategory: true, graduationYear: true,
      rankPoints: true, rankTier: true, wins: true, losses: true,
      currentStreak: true, bestStreak: true, totalGamesPlayed: true,
      isVerified: true, lastPlayedAt: true, createdAt: true,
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

router.post('/verify-email', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const firebaseUser = await auth.getUser(req.firebaseUid!);
    if (firebaseUser.emailVerified) {
      await prisma.user.update({
        where: { id: req.userId },
        data: { isVerified: true },
      });
      res.json({ verified: true });
    } else {
      res.json({ verified: false, message: 'Email not yet verified in Firebase' });
    }
  } catch {
    res.status(500).json({ error: 'Verification check failed' });
  }
});

export default router;
