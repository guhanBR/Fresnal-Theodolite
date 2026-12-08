const express = require('express');
const {
  getAdminDashboard,
  getUsers,
  getGameSessions,
  getStatistics,
  createLevel,
  updateLevel,
  deleteLevel
} = require('../controllers/adminController');
const { authenticateToken, requireAdmin } = require('../middleware/auth');

const router = express.Router();
router.use(authenticateToken, requireAdmin);

router.get('/dashboard', getAdminDashboard);
router.get('/users', getUsers);
router.get('/game-sessions', getGameSessions);
router.get('/statistics', getStatistics);
router.post('/levels', createLevel);
router.put('/levels/:id', updateLevel);
router.delete('/levels/:id', deleteLevel);

module.exports = router;
