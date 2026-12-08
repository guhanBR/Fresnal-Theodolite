const prisma = require('../config/prisma');
const { AppError } = require('../middleware/errorHandler');

async function getLevels(req, res, next) {
  try {
    const levels = await prisma.level.findMany({
      orderBy: { levelNumber: 'asc' }
    });
    res.json({ success: true, levels });
  } catch (err) {
    next(err);
  }
}

async function getLevelById(req, res, next) {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id)) throw new AppError('Invalid level ID.', 400);

    const level = await prisma.level.findFirst({
      where: { OR: [{ id }, { levelNumber: id }] }
    });
    if (!level) throw new AppError('Level not found.', 404);

    res.json({ success: true, level });
  } catch (err) {
    next(err);
  }
}

async function getUnlockStatus(req, res, next) {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id)) throw new AppError('Invalid level ID.', 400);

    const level = await prisma.level.findFirst({
      where: { OR: [{ id }, { levelNumber: id }] }
    });
    if (!level) throw new AppError('Level not found.', 404);

    const progress = await prisma.gameProgress.findUnique({
      where: { userId_levelId: { userId: req.user.id, levelId: level.id } }
    });

    res.json({
      success: true,
      levelId: level.id,
      levelNumber: level.levelNumber,
      isActive: level.isActive,
      isUnlocked: progress ? progress.isUnlocked : level.levelNumber === 1,
      isCompleted: progress ? progress.isCompleted : false
    });
  } catch (err) {
    next(err);
  }
}

module.exports = { getLevels, getLevelById, getUnlockStatus };
