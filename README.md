# G0776 – FRESNEL THEODOLITE
## Advanced Full-Stack 2D Optical Simulation Game

> *"Master the Light. Align the Beacons. Cross the Chasm."*

---

## Architecture Overview

- **Frontend (`frontend/`)**: React 18, Vite, Tailwind CSS, HTML5 Canvas 2D Optical Engine, Axios, React Router, Web Audio Maritime Soundscape.
- **Backend (`backend/`)**: Node.js, Express.js, Prisma ORM, MySQL 8.0, JWT + bcrypt authentication, server-side optical telemetry validation.
- **Database (`backend/prisma/schema.prisma`)**: 12 normalized MySQL tables (`users`, `levels`, `game_progress`, `game_sessions`, `achievements`, `user_achievements`, `player_settings`, `game_checkpoints`, `level_attempts`, `player_statistics`, `instrument_calibration`, `daily_challenges`).

---

## Setup & Running Locally

### 1. Backend & MySQL
```bash
cd backend
npm install
```
Create `backend/.env` (see `.env.example` at repo root):
```env
PORT=5000
NODE_ENV=development
DATABASE_URL="mysql://root:YOUR_PASSWORD@localhost:3306/fresnel_theodolite"
JWT_SECRET="your-strong-secret"
JWT_EXPIRES_IN="7d"
CLIENT_ORIGIN="http://localhost:5173"
```
Run Prisma migrations and seed the database:
```bash
npx prisma migrate dev --name init
node prisma/seed.js
npm run dev
```

### 2. Frontend
```bash
cd frontend
npm install
npm run dev
```
Open `http://localhost:5173` in your browser.

### 3. Default Seeded Accounts
- **Admin**: `admin@fresnel.io` / `Admin@1234`
- **Player**: `surveyor@fresnel.io` / `Player@1234`

### 4. Running Tests
```bash
cd backend && npm test
cd frontend && npm test
```
