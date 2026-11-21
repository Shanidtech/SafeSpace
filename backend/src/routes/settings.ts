import { Router, Request, Response } from 'express';
import { prisma } from '../lib/prisma';

const router = Router();

// GET /api/settings — Public brand settings
router.get('/', async (_req: Request, res: Response) => {
  try {
    const settings = await prisma.websiteSettings.findFirst({
      orderBy: { updatedAt: 'desc' },
    });

    res.json({
      success: true,
      data: settings || {
        name: 'SafeSpace 2026',
        tagline: 'Your Safety. Your Privacy. Your Freedom.',
        logoPath: null,
      },
    });
  } catch (err: any) {
    res.status(500).json({
      success: false,
      error: err.message || 'Failed to retrieve website settings',
    });
  }
});

export default router;
