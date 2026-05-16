import { Request, Response, NextFunction } from 'express';
import { auth } from '../config/firebase';
import { prisma } from '../config/prisma';

export interface AuthRequest extends Request {
  userId?: string;
  firebaseUid?: string;
  userEmail?: string;
}

export async function requireAuth(req: AuthRequest, res: Response, next: NextFunction) {
  const token = req.headers.authorization?.split('Bearer ')[1];
  if (!token) {
    res.status(401).json({ error: 'No authentication token provided' });
    return;
  }

  try {
    const decoded = await auth.verifyIdToken(token);
    req.firebaseUid = decoded.uid;
    req.userEmail = decoded.email;

    const user = await prisma.user.findUnique({
      where: { firebaseUid: decoded.uid },
      select: { id: true, isActive: true, isVerified: true },
    });

    if (!user) {
      res.status(404).json({ error: 'User profile not found. Please complete registration.' });
      return;
    }
    if (!user.isActive) {
      res.status(403).json({ error: 'Account suspended' });
      return;
    }

    req.userId = user.id;
    next();
  } catch {
    res.status(401).json({ error: 'Invalid or expired token' });
  }
}

export async function requireVerified(req: AuthRequest, res: Response, next: NextFunction) {
  const user = await prisma.user.findUnique({
    where: { id: req.userId },
    select: { isVerified: true },
  });
  if (!user?.isVerified) {
    res.status(403).json({ error: 'Email verification required' });
    return;
  }
  next();
}
