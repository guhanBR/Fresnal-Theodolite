const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const env = require('./config/env');
const { errorHandler } = require('./middleware/errorHandler');

const authRoutes = require('./routes/authRoutes');
const playerRoutes = require('./routes/playerRoutes');
const levelRoutes = require('./routes/levelRoutes');
const gameRoutes = require('./routes/gameRoutes');
const adminRoutes = require('./routes/adminRoutes');
const { getLeaderboard, getAllAchievements } = require('./controllers/leaderboardController');

const app = express();

app.use(helmet());
app.use(
  cors({
    origin: env.clientOrigin,
    credentials: true
  })
);
app.use(express.json({ limit: '1mb' }));

app.get('/api/health', (req, res) => {
  res.json({ success: true, service: 'G0776 Fresnel Theodolite API', status: 'OK' });
});

app.use('/api/auth', authRoutes);
app.use('/api/player', playerRoutes);
app.use('/api/levels', levelRoutes);
app.use('/api/game', gameRoutes);
app.use('/api/admin', adminRoutes);
app.get('/api/leaderboard', getLeaderboard);
app.get('/api/achievements', getAllAchievements);

app.use((req, res) => {
  res.status(404).json({ success: false, error: 'Endpoint not found.' });
});

app.use(errorHandler);

module.exports = app;
