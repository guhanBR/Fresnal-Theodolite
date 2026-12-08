const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const prisma = require('../config/prisma');
const env = require('../config/env');
const { AppError } = require('../middleware/errorHandler');

function signToken(user) {
  return jwt.sign(
    {
      id: user.id,
      username: user.username,
      email: user.email,
      role: user.role
    },
    env.jwtSecret,
    { expiresIn: env.jwtExpiresIn }
  );
}

function sanitizeUser(user) {
  return {
    id: user.id,
    username: user.username,
    email: user.email,
    role: user.role,
    createdAt: user.createdAt
  };
}

async function register(req, res, next) {
  try {
    const { username, email, password, confirmPassword } = req.body;

    if (!username || !email || !password || !confirmPassword) {
      throw new AppError('All registration fields are required.', 400);
    }
    if (username.trim().length < 3 || username.trim().length > 50) {
      throw new AppError('Username must be between 3 and 50 characters.', 400);
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      throw new AppError('Please provide a valid email address.', 400);
    }
    if (password.length < 6) {
      throw new AppError('Password must be at least 6 characters long.', 400);
    }
    if (password !== confirmPassword) {
      throw new AppError('Passwords do not match.', 400);
    }

    const existing = await prisma.user.findFirst({
      where: {
        OR: [{ email: email.toLowerCase().trim() }, { username: username.trim() }]
      }
    });
    if (existing) {
      throw new AppError('Username or email is already registered.', 409);
    }

    const passwordHash = await bcrypt.hash(password, 10);

    const user = await prisma.$transaction(async (tx) => {
      const created = await tx.user.create({
        data: {
          username: username.trim(),
          email: email.toLowerCase().trim(),
          passwordHash,
          role: 'PLAYER'
        }
      });

      await tx.playerSettings.create({
        data: {
          userId: created.id,
          soundEnabled: true,
          musicEnabled: true,
          difficulty: 'medium',
          controlPreferences: { sensitivity: 1.0, showGhostBeam: true }
        }
      });

      await tx.playerStatistics.create({
        data: { userId: created.id }
      });

      const levels = await tx.level.findMany({ orderBy: { levelNumber: 'asc' } });
      if (levels.length > 0) {
        await tx.gameProgress.createMany({
          data: levels.map((lvl) => ({
            userId: created.id,
            levelId: lvl.id,
            isUnlocked: lvl.levelNumber === 1,
            isCompleted: false
          }))
        });
      }

      return created;
    });

    const token = signToken(user);
    res.status(201).json({
      success: true,
      token,
      user: sanitizeUser(user)
    });
  } catch (err) {
    next(err);
  }
}

async function login(req, res, next) {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      throw new AppError('Email and password are required.', 400);
    }

    const user = await prisma.user.findUnique({
      where: { email: email.toLowerCase().trim() }
    });

    if (!user) {
      throw new AppError('Invalid email or password.', 401);
    }

    const valid = await bcrypt.compare(password, user.passwordHash);
    if (!valid) {
      throw new AppError('Invalid email or password.', 401);
    }

    const token = signToken(user);
    res.json({
      success: true,
      token,
      user: sanitizeUser(user)
    });
  } catch (err) {
    next(err);
  }
}

async function logout(req, res) {
  res.json({
    success: true,
    message: 'Logged out successfully.'
  });
}

async function profile(req, res, next) {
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
    if (!user) {
      throw new AppError('User not found.', 404);
    }
    res.json({ success: true, user });
  } catch (err) {
    next(err);
  }
}

module.exports = { register, login, logout, profile };
