# Veltrix Records — TikTok Promoter Platform

Full-stack platform for managing TikTok edit promotions. Promoters submit their TikTok video links, the system automatically scrapes stats, and calculates payments based on configurable rates.

## Quick Start

### 1. Start databases
```bash
docker-compose up -d
```

### 2. Setup backend
```bash
cd backend
cp .env.example .env    # Edit .env — set your TIKAPI_KEY
npm install
npx prisma generate --schema=src/prisma/schema.prisma
npx prisma migrate dev --schema=src/prisma/schema.prisma --name init
npm run db:seed
```

### 3. Start backend + worker
```bash
npm run dev          # Terminal 1: API server
npm run worker       # Terminal 2: Scraper worker
```

### 4. Start frontend
```bash
cd frontend
npm install
npm run dev
```

### 5. Open http://localhost:5173
- Admin: admin@veltrix.com / admin123
- Promoter: sarah@promo.com / promo123

## Architecture
```
React + Vite + Tailwind  →  Express + TypeScript  →  PostgreSQL + Redis  →  BullMQ Workers
```

## License
Private — Veltrix Records
