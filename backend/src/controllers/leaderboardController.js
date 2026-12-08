const prisma = require('../config/prisma');

async function getLeaderboard(req, res, next) {
  try {
    const sort = req.query.sort || 'score';

    const players = await prisma.user.findMany({
      select: {
        id: true,
        username: true,
        statistics: true,
        progress: {
          where: { isCompleted: true },
          include: { level: { select: { levelNumber: true } } }
        },
        _count: {
          select: { achievements: true }
        }
      }
    });

    const rows = players.map((u) => {
      const highestLevel = u.progress.reduce((m, p) => Math.max(m, p.level.levelNumber), 0);
      const bestTime = u.progress.reduce((m, p) => {
        if (p.bestTime == null) return m;
        return m == null ? p.bestTime : Math.min(m, p.bestTime);
      }, null);

      return {
        userId: u.id,
        username: u.username,
        totalScore: u.statistics?.totalPoints || 0,
        highestLevelCompleted: highestLevel,
        averageAccuracy: u.statistics?.averageAccuracy || 0,
        totalAchievements: u._count.achievements,
        fastestTime: bestTime
      };
    });

    rows.sort((a, b) => {
      if (sort === 'accuracy') return b.averageAccuracy - a.averageAccuracy || b.totalScore - a.totalScore;
      if (sort === 'achievements') return b.totalAchievements - a.totalAchievements || b.totalScore - a.totalScore;
      if (sort === 'fastest') {
        if (a.fastestTime == null && b.fastestTime == null) return b.totalScore - a.totalScore;
        if (a.fastestTime == null) return 1;
        if (b.fastestTime == null) return -1;
        return a.fastestTime - b.fastestTime;
      }
      return b.totalScore - a.totalScore;
    });

    const ranked = rows.map((r, idx) => ({ rank: idx + 1, ...r }));
    res.json({ success: true, leaderboard: ranked });
  } catch (err) {
    next(err);
  }
}

async function getAllAchievements(req, res, next) {
  try {
    const achievements = await prisma.achievement.findMany({ orderBy: { id: 'asc' } });
    res.json({ success: true, achievements });
  } catch (err) {
    next(err);
  }
}

module.exports = { getLeaderboard, getAllAchievements };
