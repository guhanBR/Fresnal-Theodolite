const express = require('express');
const { getLevels, getLevelById, getUnlockStatus } = require('../controllers/levelController');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

router.get('/', getLevels);
router.get('/:id', getLevelById);
router.get('/:id/unlock-status', authenticateToken, getUnlockStatus);

module.exports = router;
