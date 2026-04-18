# Healing Tarot — Platform Repository

AI-powered tarot reading and spiritual wellness platform with web and mobile apps.

## Overview

Healing Tarot provides personalized tarot readings with AI interpretation, journaling, gratitude practices, and community features. Built with modern tech stacks optimized for performance and user experience.

### Platform Components

- **Backend API**: FastAPI (Python) with PostgreSQL, AI-powered readings
- **Web App**: React + Vite SPA with responsive design
- **Mobile App**: React Native + Expo (iOS, Phase 1 — Android coming soon)

## Quick Start

### Backend + Web Development

```bash
# Start backend and web frontend
docker compose up -d

# Apply database migrations (required on fresh/local DB)
docker compose exec backend alembic upgrade head

# Backend API: http://localhost:6868
# Web frontend: http://localhost:3000
```

See [Backend README](./backend/README.md) for detailed backend setup.

### Mobile Development

```bash
cd mobile
npm install
npm start

# Scan QR code with Expo Go app (iOS/Android)
# Or press 'i' for iOS simulator
```

See [Mobile README](./mobile/README.md) for mobile development guide.

## Tech Stack

### Backend
- **Framework**: FastAPI (Python 3.11+)
- **Database**: PostgreSQL 15 with asyncpg
- **ORM**: SQLAlchemy 2.0 + Alembic migrations
- **AI**: OpenAI GPT-4 via LangChain
- **Auth**: JWT with Google + Apple OAuth
- **Cache**: Redis (optional)
- **Vector DB**: Qdrant (for semantic search)

### Web Frontend
- **Framework**: React 18 + TypeScript
- **Build**: Vite
- **Routing**: React Router v6
- **State**: TanStack Query + Zustand
- **Styling**: TailwindCSS
- **i18n**: i18next (EN/VI)

### Mobile App
- **Framework**: React Native 0.74 + Expo 51
- **Routing**: Expo Router (file-based)
- **State**: Zustand + TanStack Query
- **Styling**: Nativewind (TailwindCSS)
- **i18n**: i18next (EN/VI)
- **Auth**: Google Sign-In + Apple Sign-In

## Project Structure

```
tarot-ai/
├── backend/               # FastAPI backend
│   ├── app/
│   │   ├── api/v1/       # REST endpoints
│   │   ├── models/       # SQLAlchemy models
│   │   ├── schemas/      # Pydantic schemas
│   │   ├── services/     # Business logic
│   │   ├── ai/           # AI/LLM integration
│   │   └── core/         # Config, auth, middleware
│   ├── alembic/          # Database migrations
│   ├── requirements.txt
│   └── Dockerfile
│
├── frontend/             # React web app
│   ├── src/
│   │   ├── components/   # Reusable UI components
│   │   ├── pages/        # Route pages
│   │   ├── services/     # API client
│   │   ├── store/        # State management
│   │   └── locales/      # i18n translations
│   ├── package.json
│   └── Dockerfile.Prod
│
├── mobile/               # React Native mobile app
│   ├── app/              # Expo Router screens
│   ├── components/       # Reusable components
│   ├── services/         # API + auth
│   ├── store/            # State management
│   ├── i18n/             # Translations
│   ├── package.json
│   └── eas.json          # EAS Build config
│
├── docker-compose.yml           # Local development
├── docker-compose-prod.yml      # Production deployment
├── DEPLOYMENT.md               # Deployment guide
└── README.md                   # This file
```

## Features

### Phase 1 (Current — MVP)

**Mobile App:**
- ✅ Google + Apple Sign-In authentication
- ✅ 5-tab navigation (Home, Journal, Tarot, Gratitude, Profile)
- ✅ Tarot reading flow (spread selection, question, AI interpretation)
- ✅ Journal and gratitude create/list flows
- ✅ Numerology profile and daily guidance flows
- ✅ Light/dark/auto theme
- ✅ EN/VI internationalization
- ✅ Push notification support

**Backend:**
- ✅ User authentication (Google/Apple OAuth)
- ✅ Tarot card database with meanings
- ✅ AI-powered reading interpretation
- ✅ Push notification token management
- ✅ Reading history

**Web App:**
- ✅ Full tarot reading experience
- ✅ Reading history
- ✅ Community features
- ✅ Numerology calculator
- ✅ Compatibility readings

### Phase 2 (Planned)

- [ ] Android mobile app
- [ ] Journal entries (mobile + web)
- [ ] Gratitude practice (mobile + web)
- [ ] Daily reflection prompts
- [ ] Reading sharing
- [ ] Offline mode with sync
- [ ] Advanced analytics

## Development

### Prerequisites

- **Node.js** 18+ (for web + mobile)
- **Python** 3.11+ (for backend)
- **Docker** + Docker Compose (for local development)
- **PostgreSQL** 15+ (via Docker or local install)

### Environment Setup

Each component has its own `.env` file:

**Backend** (`backend/.env`):
```bash
DATABASE_URL=postgresql+asyncpg://tarot:tarot@localhost:5432/tarot_db
OPENAI_API_KEY=sk-...
GOOGLE_CLIENT_ID=...
SECRET_KEY=...
```

**Frontend** (`frontend/.env`):
```bash
VITE_API_URL=http://localhost:6868
```

**Mobile** (`mobile/.env.local`):
```bash
EXPO_PUBLIC_API_URL=http://localhost:6868
EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID=...
```

See individual README files for complete environment variable lists.

### Database Migrations

```bash
cd backend
source ../.venv/bin/activate

# Create new migration
alembic revision --autogenerate -m "description"

# Apply migrations
alembic upgrade head

# Rollback
alembic downgrade -1
```

### Running Tests

```bash
# Backend
cd backend
pytest

# Frontend
cd frontend
npm test

# Mobile type check
cd mobile
npx tsc --noEmit
```

## Deployment

### Production Deployment

See [DEPLOYMENT.md](./DEPLOYMENT.md) for complete deployment guide.

**Quick reference:**

```bash
# Backend + Web
docker compose -f docker-compose-prod.yml up -d --build

# Mobile
cd mobile
eas build --profile production --platform ios
eas submit --platform ios --latest
```

### Environment-Specific Guides

- **Backend + Web**: [DEPLOYMENT.md](./DEPLOYMENT.md)
- **Mobile App**: [mobile/DEPLOYMENT.md](./mobile/DEPLOYMENT.md)

## i18n (Internationalization)

The platform supports **English (EN)** and **Vietnamese (VI)**.

### Adding Translations

**Backend**: Update `backend/app/ai/prompts.py` for AI prompts

**Web**: Add keys to:
- `frontend/src/locales/en/*.json`
- `frontend/src/locales/vi/*.json`

**Mobile**: Add keys to:
- `mobile/i18n/locales/en.ts`
- `mobile/i18n/locales/vi.ts`

Validate parity:
```bash
cd mobile
npm run i18n:check
```

## API Documentation

**Backend API**: http://localhost:6868/docs (Swagger UI)

All endpoints are documented with OpenAPI/Swagger. Key endpoints:

- `POST /api/v1/auth/signin-google` — Google OAuth login
- `POST /api/v1/auth/signin-apple` — Apple Sign-In login
- `POST /api/v1/agent/query` — AI tarot reading
- `GET /api/v1/readings` — User's reading history
- `POST /api/v1/notifications/register` — Register push token

## Contributing

### Code Style

- **Python**: Black formatter, isort, flake8
- **TypeScript**: ESLint + Prettier
- **Commits**: Conventional commits (`feat:`, `fix:`, `docs:`, etc.)

### Branching Strategy

- `main` — Production-ready code
- `feature/*` — New features
- `fix/*` — Bug fixes
- `chore/*` — Maintenance tasks

### Pull Request Process

1. Create feature branch: `git checkout -b feature/your-feature`
2. Make changes with tests
3. Validate: type check, lint, tests
4. Commit: `git commit -m "feat(scope): description"`
5. Push and create PR
6. Wait for CI checks + code review
7. Merge to `main`

## Database Schema

### Key Tables

- `users` — User accounts (email, auth provider, profile)
- `readings` — Tarot reading records
- `reading_cards` — Cards in each reading
- `cards` — Tarot card definitions
- `push_notification_tokens` — Mobile push tokens
- `journal_entries` — User journal (Phase 2)
- `gratitude_entries` — Gratitude log (Phase 2)
- `community_posts` — Community sharing (web only)

See `backend/alembic/versions/` for migration history.

## Troubleshooting

### Backend won't start

```bash
# Check logs
docker compose logs backend

# Common fixes:
docker compose down
docker compose up -d --build
```

### Frontend build errors

```bash
cd frontend
rm -rf node_modules package-lock.json
npm install
```

### Mobile bundler errors

```bash
cd mobile
npx expo start --clear
```

### Database migration issues

```bash
# Check current revision
docker compose exec backend alembic current

# Force to head (if safe)
docker compose exec backend alembic stamp head
docker compose exec backend alembic upgrade head
```

## License

Proprietary — All rights reserved

## Support

- **Email**: engineering@healingtarot.app
- **Docs**: [DEPLOYMENT.md](./DEPLOYMENT.md)
- **Issues**: Contact engineering team

---

**Project Status**: Phase 1 MVP Complete ✅  
**Last Updated**: April 17, 2026
