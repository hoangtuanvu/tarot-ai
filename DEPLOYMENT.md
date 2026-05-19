# HealinhLinh — Deployment Guide

Complete deployment guide for the HealinhLinh platform (backend + frontend + mobile).

## Architecture Overview

```
┌─────────────────┐
│   Mobile App    │ (iOS, React Native + Expo)
│  (Phase 1 MVP)  │
└────────┬────────┘
         │
         │ HTTPS/REST
         ▼
┌─────────────────┐     ┌──────────────┐
│   Web App       │────▶│   Backend    │
│   (React SPA)   │     │   (FastAPI)  │
└─────────────────┘     └──────┬───────┘
                               │
                               ▼
                        ┌──────────────┐
                        │  PostgreSQL  │
                        │   Database   │
                        └──────────────┘
```

**Components:**
- **Backend**: FastAPI (Python) with PostgreSQL, deployed via Docker Compose
- **Web Frontend**: React + Vite SPA, served via Nginx
- **Mobile App**: React Native + Expo, distributed via App Store
- **Infrastructure**: Docker + Docker Compose for backend/frontend, EAS for mobile

## Prerequisites

### For Backend/Web Deployment

- **Server**: Linux VPS with Docker + Docker Compose
  - Minimum: 2GB RAM, 2 CPU cores, 20GB disk
  - Recommended: 4GB RAM, 2+ CPU cores, 40GB disk
- **Domain**: Custom domain with DNS control
- **SSL**: Let's Encrypt or custom certificate
- **Secrets**: Environment variables for production

### For Mobile Deployment

- **Apple Developer Account**: $99/year enrollment
- **Expo Account**: Free account at expo.dev
- **Development**: Node.js 18+, Xcode (optional, can use EAS cloud build)

## Backend Deployment

### 1. Server Setup

```bash
# Install Docker + Docker Compose
curl -fsSL https://get.docker.com -o get-docker.sh
sh get-docker.sh
sudo usermod -aG docker $USER

# Install Docker Compose (if not included)
sudo apt-get update
sudo apt-get install docker-compose-plugin
```

### 2. Clone Repository

```bash
git clone https://github.com/your-org/tarot-ai.git
cd tarot-ai

# Verify tarot card assets are present (backend serves /images from this folder)
ls frontend/images/cards/rws | head
```

### 3. Configure Environment

Create `backend/.env.prod`:

```bash
# Database
DATABASE_URL=postgresql+asyncpg://tarot:YOUR_DB_PASSWORD@db:5432/tarot_db
POSTGRES_USER=tarot
POSTGRES_PASSWORD=YOUR_DB_PASSWORD
POSTGRES_DB=tarot_db

# API Configuration
API_V1_STR=/api/v1/tarot-ai
PROJECT_NAME=HealinhLinh API
ALLOWED_ORIGINS=https://healingtarot.app,https://www.healingtarot.app

# Security
SECRET_KEY=YOUR_SECRET_KEY_HERE_GENERATE_WITH_openssl_rand_hex_32
JWT_SECRET_KEY=YOUR_JWT_SECRET_GENERATE_WITH_openssl_rand_hex_32
ALGORITHM=HS256
ACCESS_TOKEN_EXPIRE_MINUTES=10080

# AI Provider (OpenAI)
OPENAI_API_KEY=sk-...your-openai-key
OPENAI_MODEL=gpt-4o-mini

# OAuth
GOOGLE_CLIENT_ID=your-google-client-id.apps.googleusercontent.com
GOOGLE_CLIENT_SECRET=your-google-client-secret
APPLE_BUNDLE_ID=com.healinglinh.tarot

# Redis (Optional - for caching)
REDIS_HOST=redis
REDIS_PORT=6379

# Qdrant Vector DB (Optional - for semantic search)
QDRANT_HOST=qdrant
QDRANT_PORT=6333
```

**Generate secure secrets:**
```bash
openssl rand -hex 32  # For SECRET_KEY
openssl rand -hex 32  # For JWT_SECRET_KEY
```

### 4. Database Migration

```bash
# Start only database first
docker compose -f docker-compose-prod.yml up -d db

# Wait for db health check
docker compose -f docker-compose-prod.yml ps

# Run migrations
docker compose -f docker-compose-prod.yml run --rm backend alembic upgrade head

# Verify migration
docker compose -f docker-compose-prod.yml run --rm backend alembic current
```

**Expected output:**
```
c4f8a9b12e3d (head)  # Latest migration: push notification tokens
```

### 5. Build & Deploy

```bash
# Build and start all services
docker compose -f docker-compose-prod.yml up -d --build

# Check logs
docker compose -f docker-compose-prod.yml logs -f backend
docker compose -f docker-compose-prod.yml logs -f frontend

# Verify health
curl http://localhost:6868/docs
curl http://localhost:6868/api/v1/tarot-ai/decks/
curl http://localhost:3000
```

### 5.1 Seed Tarot Data (Required for Tarot Reads)

```bash
# Seed deck + card rows after migrations
docker compose -f docker-compose-prod.yml exec -T db psql -U tarot -d tarot_db < backend/ddl/decks_insertion.sql
docker compose -f docker-compose-prod.yml exec -T db psql -U tarot -d tarot_db < backend/ddl/cards_inserts.sql

# Verify data exists
curl http://localhost:6868/api/v1/tarot-ai/decks/
```

### 6. SSL Setup (Let's Encrypt)

```bash
# Install certbot
sudo apt-get install certbot python3-certbot-nginx

# Obtain certificate
sudo certbot --nginx -d healingtarot.app -d www.healingtarot.app

# Auto-renewal is configured by default
sudo certbot renew --dry-run
```

Update `nginx.conf` to use SSL certificate:

```nginx
server {
    listen 443 ssl http2;
    server_name healingtarot.app www.healingtarot.app;

    ssl_certificate /etc/letsencrypt/live/healingtarot.app/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/healingtarot.app/privkey.pem;

    # ... rest of config
}
```

### 7. Verify Deployment

```bash
# Backend availability check
curl https://api.healingtarot.app/docs

# Frontend
curl https://healingtarot.app

# Test API endpoint
curl https://api.healingtarot.app/api/v1/tarot-ai/decks/ | jq
```

## Mobile App Deployment

See [mobile/DEPLOYMENT.md](./mobile/DEPLOYMENT.md) for complete mobile deployment guide.

**Quick Reference:**

```bash
cd mobile

# Install dependencies
npm install

# Build for production
eas build --profile production --platform ios

# Submit to App Store
eas submit --platform ios --latest
```

## Database Migrations

### Creating New Migrations

```bash
# Auto-generate migration from model changes
cd backend
source ../.venv/bin/activate
alembic revision --autogenerate -m "description of change"

# Review generated migration in backend/alembic/versions/
# Test upgrade
alembic upgrade head

# Test downgrade
alembic downgrade -1
alembic upgrade head
```

### Applying Migrations in Production

```bash
# Stop backend (optional, but recommended for schema changes)
docker compose -f docker-compose-prod.yml stop backend

# Backup database first!
docker exec tarot_db pg_dump -U tarot tarot_db > backup_$(date +%Y%m%d_%H%M%S).sql

# Run migration
docker compose -f docker-compose-prod.yml run --rm backend alembic upgrade head

# Restart backend
docker compose -f docker-compose-prod.yml up -d backend
```

### Migration Rollback

```bash
# Rollback one migration
docker compose -f docker-compose-prod.yml run --rm backend alembic downgrade -1

# Rollback to specific revision
docker compose -f docker-compose-prod.yml run --rm backend alembic downgrade <revision_id>

# Restore from backup (last resort)
cat backup_20260417_120000.sql | docker exec -i tarot_db psql -U tarot tarot_db
```

## Monitoring & Maintenance

### Health Checks

```bash
# Backend
curl https://api.healingtarot.app/docs
curl https://api.healingtarot.app/api/v1/tarot-ai/decks/

# Database
docker exec tarot_db psql -U tarot -c "SELECT version();"

# Disk usage
docker system df
```

### Logs

```bash
# View backend logs
docker compose logs -f backend

# View last 100 lines
docker compose logs --tail=100 backend

# View all service logs
docker compose logs -f

# Export logs
docker compose logs --no-color > logs_$(date +%Y%m%d).log
```

### Backups

**Database Backup (Automated):**

Create daily backup script `/opt/scripts/backup-db.sh`:

```bash
#!/bin/bash
BACKUP_DIR=/opt/backups/tarot
DATE=$(date +%Y%m%d_%H%M%S)
FILENAME="tarot_db_$DATE.sql"

mkdir -p $BACKUP_DIR
docker exec tarot_db pg_dump -U tarot tarot_db > $BACKUP_DIR/$FILENAME
gzip $BACKUP_DIR/$FILENAME

# Keep only last 7 days
find $BACKUP_DIR -name "*.sql.gz" -mtime +7 -delete

echo "Backup completed: $FILENAME.gz"
```

Add to crontab:
```bash
crontab -e
# Add:
0 2 * * * /opt/scripts/backup-db.sh >> /var/log/tarot-backup.log 2>&1
```

### Updates

```bash
# Pull latest code
git pull origin main

# Rebuild and restart
docker compose -f docker-compose-prod.yml up -d --build

# Run migrations if needed
docker compose -f docker-compose-prod.yml run --rm backend alembic upgrade head
```

## Troubleshooting

### Backend Not Starting

```bash
# Check logs
docker compose logs backend

# Common issues:
# 1. Database not ready → Wait for health check
docker compose ps

# 2. Environment variables missing → Check .env.prod
docker compose config

# 3. Port conflict → Check port 6868 is free
sudo netstat -tulpn | grep 6868
```

### Database Connection Issues

```bash
# Test database connectivity
docker compose exec backend python -c "
from app.db.base import engine
import asyncio
async def test():
    async with engine.begin() as conn:
        result = await conn.execute('SELECT 1')
        print('DB OK:', result.scalar())
asyncio.run(test())
"
```

### Migration Conflicts

```bash
# Check current revision
docker compose run --rm backend alembic current

# Show history
docker compose run --rm backend alembic history

# If stuck, force to head (DANGEROUS - only use if you know what you're doing)
docker compose run --rm backend alembic stamp head
```

### Email / SMTP: `[Errno 101] Network unreachable`

**Symptom:** `Failed to send OTP email … [Errno 101] Network unreachable` in backend logs.

**Root cause:** Docker's bridge network loses its outbound NAT (MASQUERADE) iptables rule,
usually because UFW was enabled or reloaded *after* Docker was started.

#### Step 1 — Diagnose connectivity from inside the container

```bash
# Can the backend container reach the internet at all?
docker exec tarot_backend ping -c 3 8.8.8.8

# Can it resolve + connect to Gmail SMTP?
docker exec tarot_backend python3 -c \
  "import smtplib; s = smtplib.SMTP('smtp.gmail.com', 587, timeout=10); print('OK'); s.quit()"
```

#### Step 2 — Fix UFW + Docker conflict (most common cause on Ubuntu/Debian VPS)

```bash
# 1. Allow forwarding in UFW
sudo sed -i 's/DEFAULT_FORWARD_POLICY="DROP"/DEFAULT_FORWARD_POLICY="ACCEPT"/' /etc/default/ufw

# 2. Allow traffic originating from Docker bridge subnets
sudo ufw allow from 172.16.0.0/12 to any
sudo ufw reload

# 3. Ensure IP forwarding is on in the kernel
sudo sysctl -w net.ipv4.ip_forward=1
echo "net.ipv4.ip_forward=1" | sudo tee -a /etc/sysctl.conf

# 4. Restart Docker so it regenerates its iptables MASQUERADE rules
sudo systemctl restart docker

# 5. Bring containers back up
cd /path/to/tarot-ai
docker compose -f docker-compose-prod.yml up -d
```

#### Step 3 — Verify SMTP connectivity and test email

```bash
docker exec tarot_backend python3 -c "
import smtplib, os
from app.core.config import settings
with smtplib.SMTP(settings.SMTP_HOST, settings.SMTP_PORT, timeout=15) as s:
    s.starttls()
    s.login(settings.SMTP_USER, settings.SMTP_PASSWORD)
    print('SMTP login OK')
"
```

#### Alternative: switch to port 465 (implicit SSL)

If port 587 (STARTTLS) remains blocked by the hosting provider's firewall, switch to
port 465 with implicit SSL by updating `backend/.env.prod`:

```env
SMTP_PORT=465
SMTP_USE_SSL=True
SMTP_USE_TLS=False   # Not used when SMTP_USE_SSL=True
```

Then restart: `docker compose -f docker-compose-prod.yml restart backend`

---

### Mobile App Review Rejection

See [mobile/DEPLOYMENT.md#troubleshooting](./mobile/DEPLOYMENT.md#troubleshooting) for mobile-specific issues.

## Security Checklist

- [ ] All secrets in `.env.prod` (never in code)
- [ ] SSL/TLS enabled with valid certificate
- [ ] Firewall configured (only 80, 443, 22 open)
- [ ] SSH key-based authentication only
- [ ] Database backups automated and tested
- [ ] CORS origins restricted to production domains
- [ ] Rate limiting enabled on API
- [ ] Error messages don't expose stack traces in production
- [ ] Docker images use non-root users
- [ ] Dependencies regularly updated (`npm audit`, `pip-audit`)

## Performance Optimization

### Backend

- **Redis caching**: Enable for frequently accessed data
- **Database indexes**: Add indexes for common queries
- **Connection pooling**: Already configured in SQLAlchemy
- **Async processing**: Use background tasks for long operations

### Frontend

- **CDN**: Serve static assets from CDN
- **Image optimization**: Use WebP format, lazy loading
- **Code splitting**: Vite already handles this
- **Caching**: Configure nginx cache headers

### Mobile

- **OTA updates**: Use EAS Update for JS-only changes (no app store review)
- **Image optimization**: Use Expo Image for automatic optimization
- **Bundle size**: Monitor with `npx expo export --platform ios --dev false`

## CI/CD (Optional)

### GitHub Actions Example

Create `.github/workflows/deploy.yml`:

```yaml
name: Deploy
on:
  push:
    branches: [main]

jobs:
  deploy-backend:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - name: Deploy to server
        uses: appleboy/ssh-action@master
        with:
          host: ${{ secrets.SERVER_HOST }}
          username: ${{ secrets.SERVER_USER }}
          key: ${{ secrets.SSH_PRIVATE_KEY }}
          script: |
            cd /opt/tarot-ai
            git pull
            docker compose -f docker-compose-prod.yml up -d --build
            docker compose -f docker-compose-prod.yml run --rm backend alembic upgrade head

  deploy-mobile:
    runs-on: ubuntu-latest
    if: contains(github.event.head_commit.modified, 'mobile/')
    steps:
      - uses: actions/checkout@v3
      - uses: actions/setup-node@v3
      - name: Install dependencies
        run: cd mobile && npm ci
      - name: EAS Build
        uses: expo/expo-github-action@v8
        with:
          expo-version: latest
          eas-version: latest
          token: ${{ secrets.EXPO_TOKEN }}
      - run: cd mobile && eas build --platform ios --profile production --auto-submit
```

## Support

- **Backend Issues**: Check logs, verify environment variables, test database connection
- **Mobile Issues**: See [mobile/DEPLOYMENT.md](./mobile/DEPLOYMENT.md)
- **Emergency**: Rollback to previous deploy: `git checkout <commit> && docker compose up -d --build`

## Deployment Checklist

### Pre-Deployment

- [ ] Code reviewed and merged to `main`
- [ ] All tests passing locally
- [ ] Database migrations tested
- [ ] Environment variables configured
- [ ] SSL certificates valid
- [ ] Backup created

### Deployment

- [ ] Pull latest code
- [ ] Build Docker images
- [ ] Run database migrations
- [ ] Restart services
- [ ] Verify health checks

### Post-Deployment

- [ ] Test API endpoints
- [ ] Test web app login flow
- [ ] Test mobile app (if updated)
- [ ] Monitor logs for errors
- [ ] Check response times
- [ ] Verify push notifications (mobile)

---

**Last Updated**: April 17, 2026  
**Maintained By**: Engineering Team
