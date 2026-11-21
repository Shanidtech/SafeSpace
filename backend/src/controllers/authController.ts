import { Request, Response, NextFunction } from 'express';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import crypto from 'crypto';
import { prisma } from '../lib/prisma';
import { config } from '../config';
import { AuthRequest } from '../middleware/auth';

const signAccessToken = (userId: string, email: string): string =>
  jwt.sign({ userId, email }, config.jwt.secret, {
    expiresIn: config.jwt.expiresIn as string,
  });

const signRefreshToken = (userId: string, email: string): string =>
  jwt.sign({ userId, email }, config.jwt.refreshSecret, {
    expiresIn: config.jwt.refreshExpiresIn as string,
  });

// POST /api/auth/register
export const register = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { email, password, name } = req.body;

    if (!email || !password || !name) {
      res.status(400).json({ success: false, error: 'email, password, and name are required' });
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      res.status(400).json({ success: false, error: 'Invalid email format' });
      return;
    }

    if (password.length < 8) {
      res.status(400).json({ success: false, error: 'Password must be at least 8 characters' });
      return;
    }

    if (typeof name !== 'string' || name.trim().length < 2) {
      res.status(400).json({ success: false, error: 'Name must be at least 2 characters' });
      return;
    }

    const existing = await prisma.user.findUnique({ where: { email: email.toLowerCase() } });
    if (existing) {
      res.status(409).json({ success: false, error: 'An account with this email already exists' });
      return;
    }

    const passwordHash = await bcrypt.hash(password, 12);

    const user = await prisma.user.create({
      data: {
        email: email.toLowerCase(),
        passwordHash,
        name: name.trim(),
      },
      select: {
        id: true,
        email: true,
        name: true,
        status: true,
        createdAt: true,
      },
    });

    const accessToken = signAccessToken(user.id, user.email);
    const refreshToken = signRefreshToken(user.id, user.email);

    // Store refresh token hash in AdminConfig concept — we store it as a user-specific key in a simple KV approach
    // For now we store a hashed refresh token in a dedicated table if needed; skip for MVP (stateless refresh)

    res.status(201).json({
      success: true,
      data: {
        user,
        accessToken,
        refreshToken,
      },
    });
  } catch (err) {
    next(err);
  }
};

// POST /api/auth/login
export const login = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      res.status(400).json({ success: false, error: 'email and password are required' });
      return;
    }

    const user = await prisma.user.findUnique({
      where: { email: email.toLowerCase() },
    });

    if (!user) {
      res.status(401).json({ success: false, error: 'Invalid credentials' });
      return;
    }

    if (user.status === 'SUSPENDED') {
      res.status(403).json({ success: false, error: 'Your account has been suspended' });
      return;
    }

    if (user.status === 'INACTIVE') {
      res.status(403).json({ success: false, error: 'Your account is inactive' });
      return;
    }

    const passwordMatch = await bcrypt.compare(password, user.passwordHash);
    if (!passwordMatch) {
      res.status(401).json({ success: false, error: 'Invalid credentials' });
      return;
    }

    // Update last active
    await prisma.user.update({
      where: { id: user.id },
      data: { lastActiveAt: new Date() },
    });

    const accessToken = signAccessToken(user.id, user.email);
    const refreshToken = signRefreshToken(user.id, user.email);

    res.json({
      success: true,
      data: {
        user: {
          id: user.id,
          email: user.email,
          name: user.name,
          phone: user.phone,
          status: user.status,
          createdAt: user.createdAt,
          lastActiveAt: user.lastActiveAt,
        },
        accessToken,
        refreshToken,
      },
    });
  } catch (err) {
    next(err);
  }
};

// POST /api/auth/logout
export const logout = async (
  _req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    // Stateless JWT — client discards the token.
    // If we had a token blacklist or refresh token store we'd invalidate here.
    res.json({ success: true, data: { message: 'Logged out successfully' } });
  } catch (err) {
    next(err);
  }
};

// POST /api/auth/refresh
export const refreshToken = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { refreshToken: token } = req.body;

    if (!token) {
      res.status(400).json({ success: false, error: 'refreshToken is required' });
      return;
    }

    let decoded: { userId: string; email: string };
    try {
      decoded = jwt.verify(token, config.jwt.refreshSecret) as { userId: string; email: string };
    } catch {
      res.status(401).json({ success: false, error: 'Invalid or expired refresh token' });
      return;
    }

    const user = await prisma.user.findUnique({ where: { id: decoded.userId } });
    if (!user || user.status !== 'ACTIVE') {
      res.status(401).json({ success: false, error: 'User not found or inactive' });
      return;
    }

    const newAccessToken = signAccessToken(user.id, user.email);
    const newRefreshToken = signRefreshToken(user.id, user.email);

    res.json({
      success: true,
      data: {
        accessToken: newAccessToken,
        refreshToken: newRefreshToken,
      },
    });
  } catch (err) {
    next(err);
  }
};

// POST /api/auth/forgot-password
export const forgotPassword = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { email } = req.body;

    if (!email) {
      res.status(400).json({ success: false, error: 'email is required' });
      return;
    }

    const user = await prisma.user.findUnique({ where: { email: email.toLowerCase() } });

    // Always return success to prevent user enumeration
    if (!user) {
      res.json({
        success: true,
        data: { message: 'If that email is registered, a password reset link will be sent.' },
      });
      return;
    }

    // Generate reset token and store in AdminConfig table (repurposed as generic KV)
    const resetToken = crypto.randomBytes(32).toString('hex');
    const resetExpiry = new Date(Date.now() + 60 * 60 * 1000); // 1 hour

    await prisma.adminConfig.upsert({
      where: { key: `password_reset_${user.id}` },
      update: { value: JSON.stringify({ token: resetToken, expiry: resetExpiry.toISOString() }) },
      create: {
        key: `password_reset_${user.id}`,
        value: JSON.stringify({ token: resetToken, expiry: resetExpiry.toISOString() }),
      },
    });

    // In production: send email with resetToken
    // For now: return success message
    res.json({
      success: true,
      data: {
        message: 'If that email is registered, a password reset link will be sent.',
        // Only expose in development for testing
        ...(config.env !== 'production' && { resetToken }),
      },
    });
  } catch (err) {
    next(err);
  }
};

// POST /api/auth/reset-password
export const resetPassword = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { email, token, newPassword } = req.body;

    if (!email || !token || !newPassword) {
      res.status(400).json({ success: false, error: 'email, token, and newPassword are required' });
      return;
    }

    if (newPassword.length < 8) {
      res.status(400).json({ success: false, error: 'Password must be at least 8 characters' });
      return;
    }

    const user = await prisma.user.findUnique({ where: { email: email.toLowerCase() } });
    if (!user) {
      res.status(400).json({ success: false, error: 'Invalid or expired reset token' });
      return;
    }

    const record = await prisma.adminConfig.findUnique({
      where: { key: `password_reset_${user.id}` },
    });

    if (!record) {
      res.status(400).json({ success: false, error: 'Invalid or expired reset token' });
      return;
    }

    const { token: storedToken, expiry } = JSON.parse(record.value) as {
      token: string;
      expiry: string;
    };

    if (storedToken !== token || new Date(expiry) < new Date()) {
      res.status(400).json({ success: false, error: 'Invalid or expired reset token' });
      return;
    }

    const passwordHash = await bcrypt.hash(newPassword, 12);
    await prisma.user.update({ where: { id: user.id }, data: { passwordHash } });

    // Delete the used reset token
    await prisma.adminConfig.delete({ where: { key: `password_reset_${user.id}` } });

    res.json({ success: true, data: { message: 'Password reset successfully' } });
  } catch (err) {
    next(err);
  }
};
