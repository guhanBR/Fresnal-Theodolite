const prisma = require('../config/prisma');
const { AppError } = require('../middleware/errorHandler');
const { validateMissionSubmission } = require('../services/missionValidator');

async function startGame(req, res, next) {
  try {
    const userId = req.user.id;
    const levelNumber = Number(req.body.levelNumber || req.body.levelId);
    if (!Number.isInteger(levelNumber)) {
      throw new AppError('Valid levelNumber is required.', 400);
    }

    const level = await prisma.level.findFirst({
      where: { OR: [{ levelNumber }, { id: levelNumber }] }
    });
    if (!level) throw new AppError('Level not found.', 404);
    if (!level.isActive) throw new AppError('This level is currently disabled or upcoming.', 403);

    const progress = await prisma.gameProgress.findUnique({
      where: { userId_levelId: { userId, levelId: level.id } }
    });

    if (level.levelNumber > 1 && (!progress || !progress.isUnlocked)) {
      throw new AppError('Level is locked. Complete the previous level first.', 403);
    }

    const session = await prisma.gameSession.create({
      data: {
        userId,
        levelId: level.id,
        status: 'IN_PROGRESS'
      }
    });

    res.status(201).json({
      success: true,
      session,
      level
    });
  } catch (err) {
    next(err);
  }
}

async function submitGame(req, res, next) {
  try {
    const userId = req.user.id;
    const { sessionId, levelNumber, telemetry, calibration } = req.body;

    if (!sessionId || !levelNumber) {
      throw new AppError('sessionId and levelNumber are required.', 400);
    }

    const session = await prisma.gameSession.findUnique({
      where: { id: Number(sessionId) },
      include: { level: true }
    });

    if (!session || session.userId !== userId) {
      throw new AppError('Game session not found.', 404);
    }

    // Authoritative backend validation (never trust frontend score/status)
    const result = validateMissionSubmission(session.level.levelNumber, telemetry);

    const txOutput = await prisma.$transaction(async (tx) => {
      // 1. Update GameSession
      const updatedSession = await tx.gameSession.update({
        where: { id: session.id },
        data: {
          score: result.score,
          accuracy: result.accuracy,
          completionTime: result.completionTime,
          mistakes: result.mistakes,
          status: result.status
        }
      });

      // 2. Record LevelAttempt
      const attemptCount = await tx.levelAttempt.count({
        where: { userId, levelId: session.levelId }
      });

      await tx.levelAttempt.create({
        data: {
          userId,
          levelId: session.levelId,
          attemptNumber: attemptCount + 1,
          score: result.score,
          accuracy: result.accuracy,
          completionStatus: result.status
        }
      });

      // 3. Record InstrumentCalibration if provided
      if (calibration) {
        await tx.instrumentCalibration.create({
          data: {
            userId,
            levelId: session.levelId,
            horizontalOffset: Number(calibration.horizontalOffset || 0),
            verticalOffset: Number(calibration.verticalOffset || 0),
            calibrationAccuracy: result.calibrationAccuracy
          }
        });
      }

      // 4. Update GameProgress & Unlock next level if completed
      let nextLevelUnlocked = false;
      if (result.status === 'COMPLETED') {
        const existingProg = await tx.gameProgress.findUnique({
          where: { userId_levelId: { userId, levelId: session.levelId } }
        });

        await tx.gameProgress.upsert({
          where: { userId_levelId: { userId, levelId: session.levelId } },
          update: {
            isUnlocked: true,
            isCompleted: true,
            highestScore: Math.max(existingProg?.highestScore || 0, result.score),
            bestTime:
              existingProg?.bestTime != null
                ? Math.min(existingProg.bestTime, result.completionTime)
                : result.completionTime,
            completionDate: existingProg?.completionDate || new Date()
          },
          create: {
            userId,
            levelId: session.levelId,
            isUnlocked: true,
            isCompleted: true,
            highestScore: result.score,
            bestTime: result.completionTime,
            completionDate: new Date()
          }
        });

        const nextLevel = await tx.level.findUnique({
          where: { levelNumber: session.level.levelNumber + 1 }
        });
        if (nextLevel) {
          await tx.gameProgress.upsert({
            where: { userId_levelId: { userId, levelId: nextLevel.id } },
            update: { isUnlocked: true },
            create: { userId, levelId: nextLevel.id, isUnlocked: true, isCompleted: false }
          });
          nextLevelUnlocked = true;
        }
      }

      // 5. Recalculate PlayerStatistics
      const allCompletedSessions = await tx.gameSession.findMany({
        where: { userId, status: { in: ['COMPLETED', 'FAILED'] } }
      });
      const completedProg = await tx.gameProgress.findMany({
        where: { userId, isCompleted: true }
      });

      const totalAttempts = allCompletedSessions.length;
      const totalPlaytime = allCompletedSessions.reduce((s, x) => s + x.completionTime, 0);
      const averageAccuracy =
        totalAttempts > 0
          ? Number((allCompletedSessions.reduce((s, x) => s + x.accuracy, 0) / totalAttempts).toFixed(2))
          : 0;
      const basePoints = completedProg.reduce((s, p) => s + p.highestScore, 0);

      // 6. Check & Unlock Achievements
      const newlyUnlocked = [];
      if (result.status === 'COMPLETED') {
        const allAchievements = await tx.achievement.findMany();
        const owned = await tx.userAchievement.findMany({
          where: { userId },
          select: { achievementId: true }
        });
        const ownedSet = new Set(owned.map((o) => o.achievementId));

        const activeLevels = await tx.level.findMany({ where: { isActive: true } });
        const completedIds = new Set(completedProg.map((p) => p.levelId));
        const allActiveDone = activeLevels.every((l) => completedIds.has(l.id));

        const qualifyMap = {
          'First Beacon Connected': completedProg.length >= 1,
          'Perfect Alignment': result.accuracy >= 97,
          'Fog Navigator': session.level.levelNumber === 2,
          'Precision Master': averageAccuracy >= 95 && completedProg.length >= 1,
          'Fastest Surveyor': result.completionTime <= 45,
          'No Mistake Mission': result.mistakes === 0,
          'Lighthouse Champion': allActiveDone
        };

        for (const ach of allAchievements) {
          if (!ownedSet.has(ach.id) && qualifyMap[ach.achievementName]) {
            await tx.userAchievement.create({
              data: { userId, achievementId: ach.id }
            });
            newlyUnlocked.push(ach);
          }
        }
      }

      const achPoints = await tx.userAchievement.findMany({
        where: { userId },
        include: { achievement: { select: { points: true } } }
      });
      const totalAchPoints = achPoints.reduce((s, ua) => s + ua.achievement.points, 0);

      await tx.playerStatistics.upsert({
        where: { userId },
        update: {
          totalPlaytime,
          totalAttempts,
          totalCompletedLevels: completedProg.length,
          averageAccuracy,
          totalPoints: basePoints + totalAchPoints
        },
        create: {
          userId,
          totalPlaytime,
          totalAttempts,
          totalCompletedLevels: completedProg.length,
          averageAccuracy,
          totalPoints: basePoints + totalAchPoints
        }
      });

      return {
        session: updatedSession,
        stars: result.stars,
        nextLevelUnlocked,
        newlyUnlocked
      };
    });

    res.json({
      success: true,
      result: txOutput
    });
  } catch (err) {
    next(err);
  }
}

async function getHistory(req, res, next) {
  try {
    const sessions = await prisma.gameSession.findMany({
      where: { userId: req.user.id },
      include: { level: { select: { levelNumber: true, levelName: true, difficulty: true } } },
      orderBy: { playedAt: 'desc' },
      take: 30
    });
    res.json({ success: true, history: sessions });
  } catch (err) {
    next(err);
  }
}

async function getResultById(req, res, next) {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id)) throw new AppError('Invalid session ID.', 400);

    const session = await prisma.gameSession.findUnique({
      where: { id },
      include: { level: true }
    });
    if (!session || (session.userId !== req.user.id && req.user.role !== 'ADMIN')) {
      throw new AppError('Result not found.', 404);
    }
    res.json({ success: true, result: session });
  } catch (err) {
    next(err);
  }
}

async function saveCheckpoint(req, res, next) {
  try {
    const userId = req.user.id;
    const { levelId, checkpointData } = req.body;
    if (!levelId || !checkpointData) {
      throw new AppError('levelId and checkpointData are required.', 400);
    }

    const level = await prisma.level.findFirst({
      where: { OR: [{ id: Number(levelId) }, { levelNumber: Number(levelId) }] }
    });
    if (!level) throw new AppError('Level not found.', 404);

    const saved = await prisma.gameCheckpoint.upsert({
      where: { userId_levelId: { userId, levelId: level.id } },
      update: { checkpointData },
      create: { userId, levelId: level.id, checkpointData }
    });

    res.json({ success: true, checkpoint: saved });
  } catch (err) {
    next(err);
  }
}

async function getCheckpoint(req, res, next) {
  try {
    const levelId = Number(req.params.levelId);
    const level = await prisma.level.findFirst({
      where: { OR: [{ id: levelId }, { levelNumber: levelId }] }
    });
    if (!level) throw new AppError('Level not found.', 404);

    const checkpoint = await prisma.gameCheckpoint.findUnique({
      where: { userId_levelId: { userId: req.user.id, levelId: level.id } }
    });
    res.json({ success: true, checkpoint });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  startGame,
  submitGame,
  getHistory,
  getResultById,
  saveCheckpoint,
  getCheckpoint
};
