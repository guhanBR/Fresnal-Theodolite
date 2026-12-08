const prisma = require('../config/prisma');
const { AppError } = require('../middleware/errorHandler');

async function getAdminDashboard(req, res, next) {
  try {
    const [totalUsers, totalPlayers, totalSessions, completedSessions, activeLevels, recentSessions] =
      await Promise.all([
        prisma.user.count(),
        prisma.user.count({ where: { role: 'PLAYER' } }),
        prisma.gameSession.count(),
        prisma.gameSession.count({ where: { status: 'COMPLETED' } }),
        prisma.level.count({ where: { isActive: true } }),
        prisma.gameSession.findMany({
          include: {
            user: { select: { username: true, email: true } },
            level: { select: { levelNumber: true, levelName: true } }
          },
          orderBy: { playedAt: 'desc' },
          take: 15
        })
      ]);

    const activePlayerIds = await prisma.gameSession.findMany({
      distinct: ['userId'],
      select: { userId: true }
    });

    res.json({
      success: true,
      adminDashboard: {
        totalUsers,
        totalPlayers,
        activePlayers: activePlayerIds.length,
        totalSessions,
        completedLevelsCount: completedSessions,
        activeLevels,
        recentSessions
      }
    });
  } catch (err) {
    next(err);
  }
}

async function getUsers(req, res, next) {
  try {
    const users = await prisma.user.findMany({
      select: {
        id: true,
        username: true,
        email: true,
        role: true,
        createdAt: true,
        statistics: true,
        _count: { select: { sessions: true, achievements: true } }
      },
      orderBy: { createdAt: 'desc' }
    });
    res.json({ success: true, users });
  } catch (err) {
    next(err);
  }
}

async function getGameSessions(req, res, next) {
  try {
    const sessions = await prisma.gameSession.findMany({
      include: {
        user: { select: { id: true, username: true, email: true } },
        level: { select: { levelNumber: true, levelName: true } }
      },
      orderBy: { playedAt: 'desc' },
      take: 100
    });
    res.json({ success: true, sessions });
  } catch (err) {
    next(err);
  }
}

async function getStatistics(req, res, next) {
  try {
    const [avgStats, levelStats] = await Promise.all([
      prisma.playerStatistics.aggregate({
        _avg: { averageAccuracy: true, totalPoints: true, totalPlaytime: true },
        _sum: { totalAttempts: true, totalCompletedLevels: true }
      }),
      prisma.level.findMany({
        include: {
          _count: { select: { sessions: true } }
        },
        orderBy: { levelNumber: 'asc' }
      })
    ]);
    res.json({ success: true, statistics: { aggregate: avgStats, levels: levelStats } });
  } catch (err) {
    next(err);
  }
}

async function createLevel(req, res, next) {
  try {
    const { levelNumber, levelName, description, difficulty, isActive } = req.body;
    if (!levelNumber || !levelName || !description || !difficulty) {
      throw new AppError('levelNumber, levelName, description, and difficulty are required.', 400);
    }
    const created = await prisma.level.create({
      data: {
        levelNumber: Number(levelNumber),
        levelName,
        description,
        difficulty,
        isActive: isActive !== undefined ? Boolean(isActive) : true
      }
    });
    res.status(201).json({ success: true, level: created });
  } catch (err) {
    next(err);
  }
}

async function updateLevel(req, res, next) {
  try {
    const id = Number(req.params.id);
    const { levelName, description, difficulty, isActive } = req.body;
    const updated = await prisma.level.update({
      where: { id },
      data: {
        levelName: levelName !== undefined ? levelName : undefined,
        description: description !== undefined ? description : undefined,
        difficulty: difficulty !== undefined ? difficulty : undefined,
        isActive: isActive !== undefined ? Boolean(isActive) : undefined
      }
    });
    res.json({ success: true, level: updated });
  } catch (err) {
    next(err);
  }
}

async function deleteLevel(req, res, next) {
  try {
    const id = Number(req.params.id);
    await prisma.level.delete({ where: { id } });
    res.json({ success: true, message: 'Level deleted.' });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  getAdminDashboard,
  getUsers,
  getGameSessions,
  getStatistics,
  createLevel,
  updateLevel,
  deleteLevel
};
