const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcrypt');

const prisma = new PrismaClient();

async function main() {
  // 1. Seed Levels (1-2 playable now, 3-5 prepared for future architecture)
  const levelsData = [
    {
      levelNumber: 1,
      levelName: 'Beacon Fundamentals',
      description:
        'Master the coastal beacon-prism theodolite. Align the transit scope across a single chasm with ghost beam prediction and construct a straight laser viaduct.',
      difficulty: 'Beginner',
      isActive: true
    },
    {
      levelNumber: 2,
      levelName: 'Advanced Fog Navigation',
      description:
        'Navigate multi-node beacon-prism assemblies through moving sea-fog refraction bands and a rotating lighthouse spotlight before the countdown expires.',
      difficulty: 'Medium-Hard',
      isActive: true
    },
    {
      levelNumber: 3,
      levelName: 'Multi-Prism Alignment',
      description:
        'Chain three reflective prism nodes across twin coastal cliffs with strict angular tolerance. (Upcoming expansion)',
      difficulty: 'Hard',
      isActive: false
    },
    {
      levelNumber: 4,
      levelName: 'Storm and Refraction Challenge',
      description:
        'Operate under heavy coastal squalls, wind-induced instrument drift, and dense refraction bands. (Upcoming expansion)',
      difficulty: 'Expert',
      isActive: false
    },
    {
      levelNumber: 5,
      levelName: 'Master Coastal Survey Mission',
      description:
        'Full archipelago lighthouse network calibration and multi-viaduct optical survey. (Upcoming expansion)',
      difficulty: 'Master',
      isActive: false
    }
  ];

  for (const lvl of levelsData) {
    await prisma.level.upsert({
      where: { levelNumber: lvl.levelNumber },
      update: lvl,
      create: lvl
    });
  }

  // 2. Seed Achievements
  const achievementsData = [
    {
      achievementName: 'First Beacon Connected',
      description: 'Successfully construct your first laser viaduct across a coastal chasm.',
      points: 100
    },
    {
      achievementName: 'Perfect Alignment',
      description: 'Complete a mission with 97% or higher optical alignment accuracy.',
      points: 150
    },
    {
      achievementName: 'Fog Navigator',
      description: 'Complete Level 2 (Advanced Fog Navigation) through active sea-fog bands.',
      points: 200
    },
    {
      achievementName: 'Precision Master',
      description: 'Achieve an average accuracy of 95% or higher across completed missions.',
      points: 200
    },
    {
      achievementName: 'Fastest Surveyor',
      description: 'Complete any active mission in under 45 seconds.',
      points: 150
    },
    {
      achievementName: 'No Mistake Mission',
      description: 'Finish a level with zero mistakes and full calibration.',
      points: 200
    },
    {
      achievementName: 'Lighthouse Champion',
      description: 'Complete all currently active coastal lighthouse levels.',
      points: 300
    }
  ];

  for (const ach of achievementsData) {
    await prisma.achievement.upsert({
      where: { achievementName: ach.achievementName },
      update: ach,
      create: ach
    });
  }

  // 3. Seed Admin & Demo Player
  const adminHash = await bcrypt.hash('Admin@1234', 10);
  const playerHash = await bcrypt.hash('Player@1234', 10);

  const admin = await prisma.user.upsert({
    where: { email: 'admin@fresnel.io' },
    update: {},
    create: {
      username: 'ChiefSurveyorAdmin',
      email: 'admin@fresnel.io',
      passwordHash: adminHash,
      role: 'ADMIN'
    }
  });

  const player = await prisma.user.upsert({
    where: { email: 'surveyor@fresnel.io' },
    update: {},
    create: {
      username: 'CoastalSurveyor',
      email: 'surveyor@fresnel.io',
      passwordHash: playerHash,
      role: 'PLAYER'
    }
  });

  const allLevels = await prisma.level.findMany({ orderBy: { levelNumber: 'asc' } });

  for (const user of [admin, player]) {
    await prisma.playerSettings.upsert({
      where: { userId: user.id },
      update: {},
      create: {
        userId: user.id,
        soundEnabled: true,
        musicEnabled: true,
        difficulty: 'medium',
        controlPreferences: { sensitivity: 1.0, showGhostBeam: true }
      }
    });

    await prisma.playerStatistics.upsert({
      where: { userId: user.id },
      update: {},
      create: { userId: user.id }
    });

    for (const lvl of allLevels) {
      await prisma.gameProgress.upsert({
        where: { userId_levelId: { userId: user.id, levelId: lvl.id } },
        update: {},
        create: {
          userId: user.id,
          levelId: lvl.id,
          isUnlocked: lvl.levelNumber === 1,
          isCompleted: false
        }
      });
    }
  }

  // 4. Seed Daily Challenge
  const existingChallenge = await prisma.dailyChallenge.findFirst({
    where: { challengeName: 'Zero-Drift Sighting' }
  });
  if (!existingChallenge) {
    await prisma.dailyChallenge.create({
      data: {
        challengeName: 'Zero-Drift Sighting',
        description: 'Complete Level 1 or Level 2 with 95%+ alignment accuracy and zero mistakes.',
        challengeDate: new Date(),
        rewardPoints: 250,
        isActive: true
      }
    });
  }

  console.log('Seed completed: 5 levels, 7 achievements, admin & demo player, daily challenge.');
}

main()
  .catch((e) => {
    console.error('Seed error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
