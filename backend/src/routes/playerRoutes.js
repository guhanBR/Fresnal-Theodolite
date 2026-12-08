const express = require('express');
const {
  getDashboard,
  getProfile,
  getProgress,
  updateSettings,
  getPlayerAchievements
} = require('../controllers/playerController');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();
router.use(authenticateToken);

router.get('/dashboard', getDashboard);
router.get('/profile', getProfile);
router.get('/progress', getProgress);
router.put('/settings', updateSettings);
router.get('/achievements', getPlayerAchievements);

module.exports = router;
