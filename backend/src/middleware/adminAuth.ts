import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { PrismaClient } from '@prisma/client';
import { config } from '../config';

const prisma = new PrismaClient();

export interface AdminRequest extends Request {
  adminId?: string;
  adminToken?: string;
}

export const adminAuthMiddleware = async (
  req: AdminRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ success: false, error: 'No admin token provided' });
    return;
  }

  const token = authHeader.split(' ')[1];

  try {
    // Verify JWT signature
    const decoded = jwt.verify(token, config.adminJwt.secret) as { adminId: string };

    // Verify session exists in DB (allows server-side invalidation)
    const session = await prisma.adminSession.findFirst({
      where: {
        token,
        expiresAt: { gt: new Date() },
      },
    });

    if (!session) {
      res.status(401).json({ success: false, error: 'Admin session expired or revoked' });
      return;
    }

    req.adminId = decoded.adminId;
    req.adminToken = token;
    next();
  } catch {
    res.status(401).json({ success: false, error: 'Invalid admin token' });
  }
};
