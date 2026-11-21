import { Request, Response, NextFunction } from 'express';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { prisma } from '../lib/prisma';
import { config } from '../config';
import { AdminRequest } from '../middleware/adminAuth';

const ADMIN_ID = 'admin'; // Singleton admin identity

const signAdminToken = (adminId: string): string =>
  jwt.sign({ adminId }, config.adminJwt.secret, {
    expiresIn: config.adminJwt.expiresIn as any,
  });

// POST /api/admin/setup
export const setupAdmin = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { setupKey, adminPassword } = req.body;

    if (!setupKey || !adminPassword) {
      res.status(400).json({ success: false, error: 'setupKey and adminPassword are required' });
      return;
    }

    const expectedKey = process.env.ADMIN_SETUP_KEY;
    if (!expectedKey || setupKey !== expectedKey) {
      res.status(403).json({ success: false, error: 'Invalid setup key' });
      return;
    }

    // Check if setup already done
    const existing = await prisma.adminConfig.findUnique({ where: { key: 'admin_initialized' } });
    if (existing && existing.value === 'true') {
      res.status(409).json({ success: false, error: 'Admin already configured. Use /login.' });
      return;
    }

    if (adminPassword.length < 12) {
      res
        .status(400)
        .json({ success: false, error: 'Admin password must be at least 12 characters' });
      return;
    }

    const passwordHash = await bcrypt.hash(adminPassword, 12);

    await prisma.adminConfig.upsert({
      where: { key: 'admin_password_hash' },
      update: { value: passwordHash },
      create: { key: 'admin_password_hash', value: passwordHash },
    });

    await prisma.adminConfig.upsert({
      where: { key: 'admin_initialized' },
      update: { value: 'true' },
      create: { key: 'admin_initialized', value: 'true' },
    });

    // Create initial website settings if none exist
    const settingsCount = await prisma.websiteSettings.count();
    if (settingsCount === 0) {
      await prisma.websiteSettings.create({ data: {} });
    }

    const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);
    const token = signAdminToken(ADMIN_ID);

    await prisma.adminSession.create({ data: { token, expiresAt } });

    res.status(201).json({
      success: true,
      data: { message: 'Admin configured successfully', token },
    });
  } catch (err) {
    next(err);
  }
};

// POST /api/admin/login
export const login = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { password } = req.body;

    if (!password) {
      res.status(400).json({ success: false, error: 'password is required' });
      return;
    }

    const initialized = await prisma.adminConfig.findUnique({
      where: { key: 'admin_initialized' },
    });
    if (!initialized || initialized.value !== 'true') {
      res
        .status(403)
        .json({ success: false, error: 'Admin not configured. Run /setup first.' });
      return;
    }

    const hashRecord = await prisma.adminConfig.findUnique({
      where: { key: 'admin_password_hash' },
    });
    if (!hashRecord) {
      res.status(500).json({ success: false, error: 'Admin configuration error' });
      return;
    }

    const match = await bcrypt.compare(password, hashRecord.value);
    if (!match) {
      res.status(401).json({ success: false, error: 'Invalid credentials' });
      return;
    }

    const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);
    const token = signAdminToken(ADMIN_ID);

    await prisma.adminSession.create({ data: { token, expiresAt } });

    res.json({ success: true, data: { token } });
  } catch (err) {
    next(err);
  }
};

// POST /api/admin/logout
export const logout = async (
  req: AdminRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    if (req.adminToken) {
      await prisma.adminSession.deleteMany({ where: { token: req.adminToken } });
    }
    res.json({ success: true, data: { message: 'Admin logged out successfully' } });
  } catch (err) {
    next(err);
  }
};

// GET /api/admin/profile
export const getProfile = async (
  _req: AdminRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const initialized = await prisma.adminConfig.findUnique({
      where: { key: 'admin_initialized' },
    });

    res.json({
      success: true,
      data: {
        adminId: ADMIN_ID,
        initialized: initialized?.value === 'true',
        role: 'SUPER_ADMIN',
      },
    });
  } catch (err) {
    next(err);
  }
};

// GET /api/admin/dashboard
export const getDashboard = async (
  _req: AdminRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const [
      totalUsers,
      activeUsers,
      suspendedUsers,
      totalAlerts,
      activeAlerts,
      activeClusters,
      totalIncidents,
      totalGeminiRequests,
      geminiRequestsToday,
      geminiLiveActive,
      tokenAgg,
      recentAlerts,
      recentUsers,
    ] = await Promise.all([
      prisma.user.count(),

      prisma.user.count({
        where: { status: 'ACTIVE' },
      }),

      prisma.user.count({
        where: { status: 'SUSPENDED' },
      }),

      prisma.emergencyAlert.count(),

      prisma.emergencyAlert.count({
        where: {
          status: { in: ['CREATED', 'SENDING', 'DELIVERED'] },
        },
      }),

      prisma.emergencyCluster.count({
        where: { status: 'ACTIVE' },
      }),

      prisma.incidentRecord.count(),

      prisma.geminiUsage.count(),

      prisma.geminiUsage.count({
        where: { createdAt: { gte: today } },
      }),

      prisma.geminiLiveSession.count({
        where: { status: 'ACTIVE' },
      }),

      prisma.geminiUsage.aggregate({
        _sum: {
          inputTokens: true,
          outputTokens: true,
        },
      }),

      prisma.emergencyAlert.findMany({
        take: 5,
        orderBy: { createdAt: 'desc' },
        include: {
          user: {
            select: {
              name: true,
              email: true,
            },
          },
        },
      }),

      prisma.user.findMany({
        take: 5,
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          name: true,
          email: true,
          createdAt: true,
          status: true,
        },
      }),
    ]);

    res.json({
      success: true,
      data: {
        counts: {
          totalUsers,
          activeUsers,
          suspendedUsers,
          activeAlerts,
          totalAlerts,
          activeClusters,
          totalIncidents,
          geminiLiveActive,
          geminiRequestsToday,
        },
        recentAlerts,
        recentUsers,
        geminiStats: {
          totalRequests: totalGeminiRequests,
          totalInputTokens: tokenAgg._sum.inputTokens ?? 0,
          totalOutputTokens: tokenAgg._sum.outputTokens ?? 0,
        },
      },
    });
  } catch (err) {
    next(err);
  }
};


// GET /api/admin/users
export const getUsers = async (
  req: AdminRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const page = Math.max(1, parseInt((req.query.page as string) || '1', 10));
    const limit = Math.min(100, Math.max(1, parseInt((req.query.limit as string) || '20', 10)));
    const search = (req.query.search as string) || '';
    const status = req.query.status as string | undefined;

    const where: Record<string, unknown> = {};
    if (search) {
      where.OR = [
        { name: { contains: search, } },
        { email: { contains: search, } },
      ];
    }
    if (status && ['ACTIVE', 'INACTIVE', 'SUSPENDED'].includes(status)) {
      where.status = status;
    }

    const [users, total] = await Promise.all([
      prisma.user.findMany({
        where,
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          email: true,
          name: true,
          phone: true,
          status: true,
          createdAt: true,
          lastActiveAt: true,
          _count: {
            select: {
              emergencyAlerts: true,
              incidentRecords: true,
              trustedContacts: true,
            },
          },
        },
      }),
      prisma.user.count({ where }),
    ]);

    res.json({
      success: true,
      data: {
        users,
        pagination: {
          page,
          limit,
          total,
          totalPages: Math.ceil(total / limit),
        },
      },
    });
  } catch (err) {
    next(err);
  }
};

// GET /api/admin/users/:id
export const getUserById = async (
  req: AdminRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const id = req.params.id as string;

    const user = await prisma.user.findUnique({
      where: { id },
      select: {
        id: true,
        email: true,
        name: true,
        phone: true,
        status: true,
        createdAt: true,
        updatedAt: true,
        lastActiveAt: true,
        trustedContacts: {
          select: { id: true, name: true, email: true, phone: true, createdAt: true },
        },
        _count: {
          select: {
            emergencyAlerts: true,
            incidentRecords: true,
            geminiUsage: true,
            liveSessions: true,
          },
        },
      },
    });

    if (!user) {
      res.status(404).json({ success: false, error: 'User not found' });
      return;
    }

    res.json({ success: true, data: { user } });
  } catch (err) {
    next(err);
  }
};

// PATCH /api/admin/users/:id/status
export const updateUserStatus = async (
  req: AdminRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const id = req.params.id as string;
    const { status } = req.body;

    if (!['ACTIVE', 'INACTIVE', 'SUSPENDED'].includes(status)) {
      res
        .status(400)
        .json({ success: false, error: 'status must be ACTIVE, INACTIVE, or SUSPENDED' });
      return;
    }

    const user = await prisma.user.findUnique({ where: { id } });
    if (!user) {
      res.status(404).json({ success: false, error: 'User not found' });
      return;
    }

    const updated = await prisma.user.update({
      where: { id },
      data: { status },
      select: { id: true, email: true, name: true, status: true },
    });

    res.json({ success: true, data: { user: updated } });
  } catch (err) {
    next(err);
  }
};

// GET /api/admin/emergency/alerts
export const getEmergencyAlerts = async (
  req: AdminRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const page = Math.max(1, parseInt((req.query.page as string) || '1', 10));
    const limit = Math.min(100, Math.max(1, parseInt((req.query.limit as string) || '20', 10)));
    const status = req.query.status as string | undefined;

    const where: Record<string, unknown> = {};
    if (status) where.status = status;

    const [alerts, total] = await Promise.all([
      prisma.emergencyAlert.findMany({
        where,
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          user: { select: { id: true, name: true, email: true } },
          _count: { select: { locations: true } },
        },
      }),
      prisma.emergencyAlert.count({ where }),
    ]);

    res.json({
      success: true,
      data: {
        alerts,
        pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
      },
    });
  } catch (err) {
    next(err);
  }
};

// GET /api/admin/emergency/clusters
export const getEmergencyClusters = async (
  _req: AdminRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const clusters = await prisma.emergencyCluster.findMany({
      where: { status: 'ACTIVE' },
      orderBy: { detectedAt: 'desc' },
      include: {
        _count: { select: { alerts: true } },
      },
    });

    res.json({ success: true, data: { clusters } });
  } catch (err) {
    next(err);
  }
};


// GET /api/admin/incidents/stats
export const getIncidentStats = async (
  _req: AdminRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const totalIncidents = await prisma.incidentRecord.count();

    // Aggregate incident counts by category
    const byCategory = await prisma.incidentRecord.groupBy({
      by: ['category'],
      _count: { _all: true },
      orderBy: { _count: { category: 'desc' } },
    });

    // Generate daily incident trends for the last 30 days
    const recentTrends: { date: string; count: number }[] = [];

    const trendQueries = [];

    for (let i = 29; i >= 0; i--) {
      const start = new Date();
      start.setDate(start.getDate() - i);
      start.setHours(0, 0, 0, 0);

      const end = new Date(start);
      end.setDate(end.getDate() + 1);

      trendQueries.push(
        prisma.incidentRecord.count({
          where: {
            createdAt: {
              gte: start,
              lt: end,
            },
          },
        }).then((count) => ({
          date: start.toISOString().split('T')[0],
          count,
        }))
      );
    }

    recentTrends.push(...(await Promise.all(trendQueries)));

    res.json({
      success: true,
      data: {
        totalIncidents,
        byCategory: byCategory.map((item) => ({
          category: item.category,
          count: item._count._all,
        })),
        recentTrends,
      },
    });
  } catch (err) {
    next(err);
  }
};


// GET /api/admin/gemini/stats
export const getGeminiStats = async (
  _req: AdminRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const totalRequests = await prisma.geminiUsage.count();

    const tokenAgg = await prisma.geminiUsage.aggregate({
      _sum: { inputTokens: true, outputTokens: true },
    });

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const todayRequests = await prisma.geminiUsage.count({
      where: { createdAt: { gte: today } },
    });

    const byFeature = await prisma.geminiUsage.groupBy({
      by: ['feature'],
      _count: { _all: true },
      _sum: { inputTokens: true, outputTokens: true },
    });

    const liveSessions = await prisma.geminiLiveSession.aggregate({
      _count: { _all: true },
      _avg: { durationSeconds: true },
    });

    res.json({
      success: true,
      data: {
        totalRequests,
        todayRequests,
        totalInputTokens: tokenAgg._sum.inputTokens ?? 0,
        totalOutputTokens: tokenAgg._sum.outputTokens ?? 0,
        byFeature: byFeature.map((f) => ({
          feature: f.feature,
          count: f._count._all,
          inputTokens: f._sum.inputTokens ?? 0,
          outputTokens: f._sum.outputTokens ?? 0,
        })),
        liveSessions: {
          total: liveSessions._count._all,
          avgDurationSeconds: liveSessions._avg.durationSeconds ?? 0,
        },
      },
    });
  } catch (err) {
    next(err);
  }
};


// GET /api/admin/analytics
export const getAnalytics = async (
  req: AdminRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const timeframe = String(req.query.timeframe || '30d');

    const daysMap: Record<string, number> = {
      '7d': 7,
      '30d': 30,
      '90d': 90,
    };

    const days = daysMap[timeframe];
    const startDate = days
      ? new Date(Date.now() - days * 24 * 60 * 60 * 1000)
      : undefined;

    const dateFilter = startDate
      ? { createdAt: { gte: startDate } }
      : {};

    const [
      totalUsers,
      activeUsers,
      suspendedUsers,
      totalEmergencies,
      resolvedEmergencies,
      hotspotsDetected,
      totalIncidents,
      incidentCategories,
      totalGeminiRequests,
      geminiTokens,
    ] = await Promise.all([
      prisma.user.count(),
      prisma.user.count({ where: { status: 'ACTIVE' } }),
      prisma.user.count({ where: { status: 'SUSPENDED' } }),

      prisma.emergencyAlert.count({ where: dateFilter }),
      prisma.emergencyAlert.count({
        where: {
          ...dateFilter,
          status: 'RESOLVED',
        },
      }),

      prisma.emergencyCluster.count({
        where: {
          status: 'ACTIVE',
          ...(startDate ? { detectedAt: { gte: startDate } } : {}),
        },
      }),

      prisma.incidentRecord.count({ where: dateFilter }),

      prisma.incidentRecord.groupBy({
        by: ['category'],
        where: dateFilter,
        _count: { _all: true },
        orderBy: { _count: { category: 'desc' } },
      }),

      prisma.geminiUsage.count({ where: dateFilter }),

      prisma.geminiUsage.aggregate({
        where: dateFilter,
        _sum: {
          inputTokens: true,
          outputTokens: true,
        },
      }),
    ]);

    res.json({
      success: true,
      data: {
        timeframe,
        userGrowth: {
          total: totalUsers,
          active: activeUsers,
          suspended: suspendedUsers,
        },
        emergencies: {
          total: totalEmergencies,
          resolved: resolvedEmergencies,
          hotspotsDetected,
        },
        incidents: {
          total: totalIncidents,
          categories: incidentCategories.map((item) => ({
            category: item.category,
            count: item._count._all,
          })),
        },
        gemini: {
          totalRequests: totalGeminiRequests,
          totalTokens:
            (geminiTokens._sum.inputTokens ?? 0) +
            (geminiTokens._sum.outputTokens ?? 0),
        },
      },
    });
  } catch (err) {
    next(err);
  }
};


// GET /api/admin/settings
export const getWebsiteSettings = async (
  _req: AdminRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    let settings = await prisma.websiteSettings.findFirst();
    if (!settings) {
      settings = await prisma.websiteSettings.create({ data: {} });
    }
    res.json({ success: true, data: { settings } });
  } catch (err) {
    next(err);
  }
};

// PUT /api/admin/settings
export const updateWebsiteSettings = async (
  req: AdminRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { name, tagline } = req.body;

    let settings = await prisma.websiteSettings.findFirst();
    if (!settings) {
      settings = await prisma.websiteSettings.create({ data: {} });
    }

    const updated = await prisma.websiteSettings.update({
      where: { id: settings.id },
      data: {
        ...(name !== undefined && { name }),
        ...(tagline !== undefined && { tagline }),
      },
    });

    res.json({ success: true, data: { settings: updated } });
  } catch (err) {
    next(err);
  }
};
