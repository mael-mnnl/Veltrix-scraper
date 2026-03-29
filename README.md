# Veltrix Records — TikTok Promoter Platform

Full-stack platform for managing TikTok promotion campaigns. Promoters submit their TikTok edits, the system scrapes video stats automatically, and calculates payments based on configurable rates (CPM or per-video).

## Stack

- **Frontend**: React 18 + Vite + Tailwind CSS + TypeScript
- **Backend**: Node.js + Express + TypeScript
- **Database**: PostgreSQL + Prisma ORM
- **Queue**: BullMQ + Redis
- **Scraping**: TikTok Scraper API via RapidAPI

## Quick Start

### 1. Start PostgreSQL + Redis

```bash
docker-compose up -d
```

### 2. Backend setup

```bash
cd backend
cp .env.example .env
# Edit .env — set your TIKAPI_KEY from RapidAPI

npm install
npx prisma migrate dev --name init
npm run db:seed
```

### 3. Run backend (2 terminals)

```bash
npm run dev        # API server on :4000
npm run worker     # Scraper worker
```

### 4. Frontend setup

```bash
cd frontend
npm install
npm run dev        # Dev server on :5173
```

### 5. Login

- Admin: `admin@veltrix.com` / `admin123`
- Promoter: `sarah@promo.com` / `promo123`

## TikTok API Setup

1. Subscribe to [TikTok Scraper](https://rapidapi.com/tikwm-tikwm-default/api/tiktok-scraper7) on RapidAPI
2. Copy your API key to `backend/.env` as `TIKAPI_KEY`

## License

Private — Veltrix Records
