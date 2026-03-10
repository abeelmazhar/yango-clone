# Yango Clone (Ride-hailing + Delivery MVP)

Monorepo:
- `apps/api`: Express + SQLite + JWT + Socket.IO
- `apps/web`: Vite + React + Tailwind + TanStack Query

## Requirements
- Node.js 18+ (recommended 20+)

## Run (dev)
From the repo root:

```bash
npm install
npm run dev
```

Then open:
- Web: `http://localhost:5173`
- API: `http://localhost:4000/health`

## Configuration
Optional:
- API env template: `apps/api/env.example`
- Web env template: `apps/web/env.example`

## Core flows
- **User**: sign up → `/app` → request a ride or delivery → open job → track updates live
- **Driver**: sign up → `/driver` → accept open job → open job → send/simulate location + change status


