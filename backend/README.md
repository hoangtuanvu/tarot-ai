# Healing Tarot — Backend API

FastAPI backend with PostgreSQL, AI-powered tarot readings, and OAuth authentication.

## Tech Stack

- **Framework**: FastAPI 0.136.0
- **Language**: Python 3.11+
- **Database**: PostgreSQL 15 with asyncpg
- **ORM**: SQLAlchemy 2.0 (async)
- **Migrations**: Alembic
- **AI/LLM**: OpenAI GPT-4 via LangChain
- **Auth**: JWT with Google + Apple OAuth
- **Caching**: Redis (optional)
- **Vector DB**: Qdrant (optional)

## Project Structure

```
backend/
├── app/
│   ├── api/              # API routes
│   │   └── v1/
│   │       ├── auth.py           # Authentication endpoints
│   │       ├── agent.py          # AI tarot reading
│   │       ├── cards.py          # Tarot card CRUD
│   │       ├── readings.py       # Reading history
│   │       ├── notifications.py  # Push tokens
│   │       ├── numerology.py     # Numerology calculator
│   │       ├── compatibility.py  # Compatibility readings
│   │       ├── journal.py        # Journal entries
│   │       ├── gratitude.py      # Gratitude practice
│   │       └── community.py      # Community posts
│   │
│   ├── core/             # Core functionality
│   │   ├── config.py     # Environment + settings
│   │   ├── security.py   # JWT, password hashing
│   │   ├── middleware.py # CORS, rate limiting
│   │   ├── logger.py     # Logging configuration
│   │   ├── cache.py      # Redis caching
│   │   └── exceptions.py # Custom exceptions
│   │
│   ├── db/               # Database
│   │   ├── base.py       # SQLAlchemy Base + engine
│   │   └── models.py     # All models (legacy, for reference)
│   │
│   ├── models/           # SQLAlchemy models (new structure)
│   │   ├── user.py
│   │   ├── card.py
│   │   ├── reading.py
│   │   ├── push_token.py
│   │   ├── journal.py
│   │   ├── gratitude.py
│   │   ├── community.py
│   │   └── ...
│   │
│   ├── schemas/          # Pydantic schemas
│   │   ├── user.py
│   │   ├── card.py
│   │   ├── reading.py
│   │   └── ...
│   │
│   ├── services/         # Business logic
│   │   ├── auth_service.py
│   │   ├── reading_service.py
│   │   ├── card_service.py
│   │   └── ...
│   │
│   ├── ai/               # AI/LLM integration
│   │   ├── provider.py   # LLM provider abstraction
│   │   ├── tarot_agent.py # Tarot reading agent
│   │   └── prompts.py    # System prompts
│   │
│   ├── utils/            # Utilities
│   │   └── ...
│   │
│   └── main.py           # FastAPI app + router registration
│
├── alembic/              # Database migrations
│   ├── env.py            # Alembic config
│   └── versions/         # Migration files
│       ├── 986ef584af57_initial_migration.py
│       ├── ...
│       └── c4f8a9b12e3d_add_push_notification_tokens.py (latest)
│
├── data/                 # Static data
│   └── external/         # External data files
│
├── ddl/                  # SQL scripts
│   ├── cards_inserts.sql
│   └── decks_insertion.sql
│
├── scripts/              # Utility scripts
│   └── convert_csv_to_ddl_for_cards.py
│
├── requirements.txt      # Python dependencies
├── alembic.ini          # Alembic configuration
├── Dockerfile           # Docker build
└── .env                 # Environment variables (not committed)
```

## Setup

### 1. Prerequisites

- Python 3.11+
- PostgreSQL 15+
- (Optional) Redis for caching
- (Optional) Qdrant for vector search

### 2. Install Dependencies

```bash
# Create virtual environment
python -m venv ../.venv
source ../.venv/bin/activate  # On macOS/Linux
# .venv\Scripts\activate      # On Windows

# Install dependencies
pip install -r requirements.txt
```

### 3. Environment Configuration

Create `.env`:

```bash
# Database
DATABASE_URL=postgresql+asyncpg://tarot:tarot@localhost:5432/tarot_db

# API Configuration
API_V1_STR=/api/v1/tarot-ai
PROJECT_NAME=Healing Tarot API
ALLOWED_ORIGINS=http://localhost:3000,http://localhost:8081

# Security
SECRET_KEY=your-secret-key-here-use-openssl-rand-hex-32
JWT_SECRET_KEY=your-jwt-secret-use-openssl-rand-hex-32
ALGORITHM=HS256
ACCESS_TOKEN_EXPIRE_MINUTES=10080  # 7 days

# AI Provider (OpenAI)
OPENAI_API_KEY=sk-...your-openai-api-key
OPENAI_MODEL=gpt-4o-mini

# OAuth
GOOGLE_CLIENT_ID=your-google-client-id.apps.googleusercontent.com
GOOGLE_CLIENT_SECRET=your-google-client-secret
APPLE_BUNDLE_ID=com.healinglinh.tarot

# Redis (Optional)
REDIS_HOST=localhost
REDIS_PORT=6379
REDIS_PASSWORD=

# Qdrant (Optional)
QDRANT_HOST=localhost
QDRANT_PORT=6333
QDRANT_API_KEY=
```

**Generate secrets:**
```bash
openssl rand -hex 32  # For SECRET_KEY
openssl rand -hex 32  # For JWT_SECRET_KEY
```

### 4. Database Setup

**Option A: Docker Compose (Recommended)**

```bash
# Start PostgreSQL via Docker Compose
cd ..
docker compose up -d db

# Database will be available at localhost:5432
```

**Option B: Local PostgreSQL**

```bash
# Create database and user
psql -U postgres
CREATE DATABASE tarot_db;
CREATE USER tarot WITH PASSWORD 'tarot';
GRANT ALL PRIVILEGES ON DATABASE tarot_db TO tarot;
\q
```

### 5. Run Migrations

```bash
# Apply all migrations
alembic upgrade head

# Verify
alembic current
# Expected: c4f8a9b12e3d (head)
```

### 6. Seed Data (Optional)

```bash
# Load tarot card data
psql -U tarot -d tarot_db -f ddl/cards_inserts.sql
psql -U tarot -d tarot_db -f ddl/decks_insertion.sql
```

### 7. Start Development Server

```bash
# With auto-reload
uvicorn app.main:app --reload --host 0.0.0.0 --port 6868

# Or use Docker Compose
cd ..
docker compose up -d backend
```

**API available at**: http://localhost:6868  
**Docs**: http://localhost:6868/docs  
**ReDoc**: http://localhost:6868/redoc

## Development

### Running Tests

```bash
# Run all tests
pytest

# With coverage
pytest --cov=app --cov-report=html

# Specific test file
pytest tests/test_auth.py
```

### Database Migrations

**Create new migration:**
```bash
# Auto-generate from model changes
alembic revision --autogenerate -m "add new feature"

# Review generated file in alembic/versions/
# Edit if needed (e.g., custom data transformations)

# Apply migration
alembic upgrade head
```

**Rollback migration:**
```bash
# Rollback one migration
alembic downgrade -1

# Rollback to specific revision
alembic downgrade <revision_id>
```

**Migration best practices:**
- Always review auto-generated migrations
- Test both `upgrade()` and `downgrade()`
- Include data migrations when schema changes require it
- Never edit applied migrations (create new ones instead)

### Code Style

**Formatting:**
```bash
# Format with Black
black app/

# Sort imports
isort app/

# Lint with flake8
flake8 app/
```

**Type checking:**
```bash
mypy app/
```

### Adding New Endpoints

1. **Create model** in `app/models/<feature>.py`
2. **Create schema** in `app/schemas/<feature>.py`
3. **Create service** in `app/services/<feature>_service.py`
4. **Create router** in `app/api/v1/<feature>.py`
5. **Register router** in `app/main.py`
6. **Create migration**: `alembic revision --autogenerate -m "add <feature>"`
7. **Test**: Create `tests/test_<feature>.py`

Example:

```python
# app/models/note.py
from sqlalchemy import Column, Integer, String, Text
from app.db.base import Base

class Note(Base):
    __tablename__ = "notes"
    id = Column(Integer, primary_key=True)
    title = Column(String(200), nullable=False)
    content = Column(Text)

# app/schemas/note.py
from pydantic import BaseModel

class NoteCreate(BaseModel):
    title: str
    content: str | None = None

class NoteResponse(BaseModel):
    id: int
    title: str
    content: str | None
    
    class Config:
        from_attributes = True

# app/api/v1/notes.py
from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession
from app.db.base import get_db
from app.schemas.note import NoteCreate, NoteResponse

router = APIRouter()

@router.post("/", response_model=NoteResponse)
async def create_note(
    note: NoteCreate,
    db: AsyncSession = Depends(get_db)
):
    # ... implementation
    pass

# app/main.py
from app.api.v1 import notes
app.include_router(notes.router, prefix=f"{settings.API_V1_STR}/notes", tags=["notes"])
```

## API Endpoints

### Authentication

- `POST /api/v1/tarot-ai/auth/signin-google` — Google OAuth login
- `POST /api/v1/tarot-ai/auth/signin-apple` — Apple Sign-In login
- `GET /api/v1/tarot-ai/auth/me` — Get current user

### Tarot Readings

- `POST /api/v1/tarot-ai/agent/query` — Create AI tarot reading
- `GET /api/v1/tarot-ai/readings/entries` — List user's readings
- `GET /api/v1/tarot-ai/readings/entries/{id}` — Get specific reading

### Cards

- `GET /api/v1/tarot-ai/cards/{deck_id}/cards` — List cards in deck

### Numerology

- `GET /api/v1/tarot-ai/numerology/profile` — Get numerology profile
- `POST /api/v1/tarot-ai/numerology/profile` — Create numerology profile
- `GET /api/v1/tarot-ai/numerology/reading/today` — Get daily numerology reading
- `POST /api/v1/tarot-ai/numerology/compatibility` — Calculate compatibility

### Notifications

- `POST /api/v1/tarot-ai/notifications/register` — Register push token
- `DELETE /api/v1/tarot-ai/notifications/unregister` — Remove push token

### Journal (Phase 2)

- `POST /api/v1/tarot-ai/journal/entries` — Create journal entry
- `GET /api/v1/tarot-ai/journal/entries` — List journal entries

### Gratitude (Phase 2)

- `POST /api/v1/tarot-ai/gratitude/entries` — Create gratitude entry
- `GET /api/v1/tarot-ai/gratitude/entries` — List gratitude entries

See http://localhost:6868/docs for full API documentation.

## Database Schema

### Core Tables

- **users**: User accounts (id, email, name, auth_provider, created_at)
- **cards**: Tarot card definitions (id, name, suit, upright_meaning, reversed_meaning)
- **readings**: Tarot reading records (id, user_id, question, reading_text, spread_type)
- **reading_cards**: Cards in each reading (reading_id, card_id, position, is_reversed)
- **push_notification_tokens**: Mobile push tokens (user_id, device_id, expo_push_token, platform)

### Auth & OAuth

- **users.auth_provider**: 'google', 'apple', or NULL (email/password)
- **users.password_hash**: Hashed password or OAuth provider identifier

### Phase 2 Tables

- **journal_entries**: User journal entries
- **gratitude_entries**: Gratitude log
- **community_posts**: Community sharing

## Configuration

### Environment Variables

See `.env` template above. Key settings:

- `DATABASE_URL`: PostgreSQL connection string (asyncpg format)
- `OPENAI_API_KEY`: OpenAI API key for AI readings
- `GOOGLE_CLIENT_ID`: Google OAuth client ID
- `SECRET_KEY`: Session encryption key
- `JWT_SECRET_KEY`: JWT signing key
- `ACCESS_TOKEN_EXPIRE_MINUTES`: JWT expiry (default: 10080 = 7 days)

### Settings Module

Settings are loaded from `app/core/config.py`:

```python
from app.core.config import settings

print(settings.DATABASE_URL)
print(settings.OPENAI_API_KEY)
print(settings.ALLOWED_ORIGINS)
```

## Security

### Authentication

- **JWT tokens**: 7-day expiry, HS256 signing
- **OAuth providers**: Google + Apple Sign-In
- **Password hashing**: bcrypt via passlib

### Authorization

All protected endpoints require valid JWT:

```python
from app.core.security import get_current_user

@router.get("/protected")
async def protected_route(user: User = Depends(get_current_user)):
    return {"message": f"Hello, {user.name}"}
```

### CORS

CORS is configured in `app/main.py`:

```python
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.ALLOWED_ORIGINS.split(","),
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
```

### Rate Limiting

Rate limiting is configured via SlowAPI middleware (optional).

## Troubleshooting

### Database Connection Errors

```bash
# Check PostgreSQL is running
docker compose ps db

# Test connection
psql -U tarot -d tarot_db -h localhost -p 5432

# Check DATABASE_URL format
# Should be: postgresql+asyncpg://user:pass@host:port/dbname
```

### Migration Conflicts

```bash
# Check current revision
alembic current

# Check history
alembic history

# If stuck, stamp to head (only if safe!)
alembic stamp head
```

### Import Errors

```bash
# Reinstall dependencies
pip install -r requirements.txt

# Check Python version
python --version  # Should be 3.11+
```

### OpenAI API Errors

```bash
# Check API key is set
echo $OPENAI_API_KEY

# Test API key
curl https://api.openai.com/v1/models \
  -H "Authorization: Bearer $OPENAI_API_KEY"
```

## Deployment

See [../DEPLOYMENT.md](../DEPLOYMENT.md) for production deployment guide.

**Quick reference:**

```bash
# Production build
docker compose -f docker-compose-prod.yml up -d --build backend

# Run migrations
docker compose -f docker-compose-prod.yml run --rm backend alembic upgrade head

# View logs
docker compose -f docker-compose-prod.yml logs -f backend
```

## Performance

### Database Optimization

- **Indexes**: Created automatically by Alembic based on foreign keys
- **Connection pooling**: SQLAlchemy async pool (default 5-20 connections)
- **Query optimization**: Use `.options(selectinload())` for eager loading

### Caching

Redis caching for frequently accessed data:

```python
from app.core.cache import cache_result

@cache_result(ttl=3600)  # Cache for 1 hour
async def get_all_cards():
    # ... expensive query
    pass
```

### Background Tasks

Use FastAPI background tasks for async operations:

```python
from fastapi import BackgroundTasks

@router.post("/reading")
async def create_reading(background_tasks: BackgroundTasks):
    background_tasks.add_task(send_notification, user_id)
    return {"status": "processing"}
```

## Monitoring

### Health Check

```bash
curl http://localhost:6868/docs
curl http://localhost:6868/api/v1/tarot-ai/decks/
```

### Logs

Logs are written to `backend/log/app/` and stdout.

```bash
# View logs
tail -f log/app/app.log

# Docker logs
docker compose logs -f backend
```

## Support

- **API Docs**: http://localhost:6868/docs
- **Issues**: Contact engineering team
- **Deployment**: See [../DEPLOYMENT.md](../DEPLOYMENT.md)

---

**Last Updated**: April 17, 2026
