# Article CMS Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Deliver database-backed bilingual articles with admin CRUD and shared consumption by web + mobile.

**Architecture:** FastAPI + SQLAlchemy model and Alembic migration for article storage; JWT + `is_admin` guard for admin APIs; web and mobile consume language-resolved public article endpoints.

**Tech Stack:** FastAPI, SQLAlchemy, Alembic, React (Vite), React Native (Expo), Axios.

---

### Task 1: Backend schema and models

**Files:**
- Modify: `backend/app/models/user.py`
- Create: `backend/app/models/article.py`
- Create: `backend/alembic/versions/<new>_add_articles_and_is_admin.py`
- Modify: `backend/alembic/env.py`

- [ ] Add `is_admin` to user model and migration.
- [ ] Add `Article` SQLAlchemy model with bilingual fields and publish metadata.
- [ ] Register new model import in Alembic env.

### Task 2: Backend schemas and API router

**Files:**
- Create: `backend/app/schemas/article.py`
- Create: `backend/app/api/v1/articles.py`
- Modify: `backend/app/main.py`

- [ ] Add pydantic schemas for create/update/list/detail.
- [ ] Implement public list/detail endpoints with `lang` resolution.
- [ ] Implement admin CRUD + upload endpoint with admin guard.
- [ ] Register router in app startup.

### Task 3: Frontend API client and article screens

**Files:**
- Modify: `frontend/src/services/api.ts`
- Modify: `frontend/src/components/ArticlesScreen.tsx`
- Modify: `frontend/src/components/ArticleDetailScreen.tsx`

- [ ] Add article API methods.
- [ ] Replace static list with API data + loading/error states.
- [ ] Replace static detail with API detail by slug.

### Task 4: Web admin screen

**Files:**
- Create: `frontend/src/components/AdminArticlesScreen.tsx`
- Modify: `frontend/src/App.tsx`

- [ ] Build simple admin CRUD UI with EN/VI fields.
- [ ] Add image upload and publish toggle.
- [ ] Gate by user admin status from backend-authenticated profile flow.

### Task 5: Mobile article API adoption

**Files:**
- Modify: `mobile/services/api.ts`
- Modify: `mobile/components/HealingArticlesStrip.tsx`
- Modify: `mobile/app/articles/[id].tsx`

- [ ] Add article list/detail API methods.
- [ ] Fetch featured items in strip.
- [ ] Fetch detail by slug + locale.

### Task 6: Verification

**Files:**
- Modify as needed from failures

- [ ] Run backend checks/tests available in repo.
- [ ] Run frontend build/test.
- [ ] Run mobile tests for article-related behavior.
- [ ] Confirm no unauthorized admin write access.
