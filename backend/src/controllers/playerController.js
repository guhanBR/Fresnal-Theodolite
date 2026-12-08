const prisma = require('../config/prisma');
const { AppError } = require('../middleware/errorHandler');

async function getDashboard(req, res, next) {
  try {
    const userId = req.user.id;

    const [user, statistics, progress, recentSessions, achievements, dailyChallenges] = await Promise.all([
      prisma.user.findUnique({
        where: { id: userId },
        select: { id: true, username: true, email: true, role: true, createdAt: true }
      }),
      prisma.playerStatistics.findUnique({ where: { userId } }),
      prisma.gameProgress.findMany({
        where: { userId },
        include: { level: true },
        orderBy: { level: { levelNumber: 'asc' } }
      }),
      prisma.gameSession.findMany({
        where: { userId },
        include: { level: { select: { levelNumber: true, levelName: true } } },
        orderBy: { playedAt: 'desc' },
        take: 8
      }),
      prisma.userAchievement.findMany({
        where: { userId },
        include: { achievement: true },
        orderBy: { unlockedAt: 'desc' }
      }),
      prisma.dailyChallenge.findMany({
        where: { isActive: true },
        orderBy: { challengeDate: 'desc' },
        take: 3
      })
    ]);

    if (!user) throw new AppError('Player not found.', 404);

    const highestScore = progress.reduce((max, p) => Math.max(max, p.highestScore), 0);
    const activeLevels = progress.filter((p) => p.level.isActive);
    const completedActive = activeLevels.filter((p) => p.isCompleted).length;
    const unlockedCount = progress.filter((p) => p.isUnlocked).length;

    res.json({
      success: true,
      dashboard: {
        user,
        statistics: statistics || {
          totalPlaytime: 0,
          totalAttempts: 0,
          totalCompletedLevels: 0,
          averageAccuracy: 0,
          totalPoints: 0
        },
        highestScore,
        unlockedLevels: unlockedCount,
        completedLevels: completedActive,
        totalActiveLevels: activeLevels.length,
        progress,
        recentSessions,
        achievements: achievements.map((ua) => ({
          id: ua.achievement.id,
          name: ua.achievement.achievementName,
          description: ua.achievement.description,
          points: ua.achievement.points,
          unlockedAt: ua.unlockedAt
        })),
        dailyChallenges
      }
    });
  } catch (err) {
    next(err);
  }
}

async function getProfile(req, res, next) {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user.id },
      select: {
        id: true,
        username: true,
        email: true,
        role: true,
        createdAt: true,
        settings: true,
        statistics: true
      }
    });
    if (!user) throw new AppError('Player not found.', 404);
    res.json({ success: true, profile: user });
  } catch (err) {
    next(err);
  }
}

async function getProgress(req, res, next) {
  try {
    const progress = await prisma.gameProgress.findMany({
      where: { userId: req.user.id },
      include: { level: true },
      orderBy: { level: { levelNumber: 'asc' } }
    });
    res.json({ success: true, progress });
  } catch (err) {
    next(err);
  }
}

async function updateSettings(req, res, next) {
  try {
    const { soundEnabled, musicEnabled, difficulty, controlPreferences } = req.body;
    const updated = await prisma.playerSettings.upsert({
      where: { userId: req.user.id },
      update: {
        soundEnabled: typeof soundEnabled === 'boolean' ? soundEnabled : undefined,
        musicEnabled: typeof musicEnabled === 'boolean' ? musicEnabled : undefined,
        difficulty: difficulty || undefined,
        controlPreferences: controlPreferences !== undefined ? controlPreferences : undefined
      },
      create: {
        userId: req.user.id,
        soundEnabled: soundEnabled ?? true,
        musicEnabled: musicEnabled ?? true,
        difficulty: difficulty || 'medium',
        controlPreferences: controlPreferences || { sensitivity: 1.0, showGhostBeam: true }
      }
    });
    res.json({ success: true, settings: updated });
  } catch (err) {
    next(err);
  }
}

async function getPlayerAchievements(req, res, next) {
  try {
    const [all, unlocked] = await Promise.all([
      prisma.achievement.findMany({ orderBy: { id: 'asc' } }),
      prisma.userAchievement.findMany({
        where: { userId: req.user.id },
        select: { achievementId: true, unlockedAt: true }
      })
    ]);

    const unlockedMap = new Map(unlocked.map((u) => [u.achievementId, u.unlockedAt]));
    const list = all.map((a) => ({
      ...a,
      unlocked: unlockedMap.has(a.id),
      unlockedAt: unlockedMap.get(a.id) || null
    }));

    res.json({ success: true, achievements: list });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  getDashboard,
  getProfile,
  getProgress,
  updateSettings,
  getPlayerAchievements
};
