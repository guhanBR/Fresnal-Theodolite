const express = require('express');
const {
  startGame,
  submitGame,
  getHistory,
  getResultById,
  saveCheckpoint,
  getCheckpoint
} = require('../controllers/gameController');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();
router.use(authenticateToken);

router.post('/start', startGame);
router.post('/submit', submitGame);
router.get('/history', getHistory);
router.get('/results/:id', getResultById);
router.post('/checkpoint', saveCheckpoint);
router.get('/checkpoint/:levelId', getCheckpoint);

module.exports = router;
