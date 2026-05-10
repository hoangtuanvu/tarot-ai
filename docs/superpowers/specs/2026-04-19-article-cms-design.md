# Article CMS Design (Backend-first, Web Admin, Mobile/Web Consumers)

## Goal
Build a shared article CMS where content is stored in backend database, consumed by both web and mobile, and managed by admin users from the website.

## Scope
- Add admin flag on users (`is_admin`)
- Add database-backed articles with EN/VI bilingual fields
- Add public read APIs for web/mobile
- Add admin CRUD APIs + image upload
- Replace static article sources in web/mobile with backend APIs
- Add a simple web admin page to create/edit/delete/publish articles

## Non-Goals (Phase 1)
- Rich WYSIWYG editor
- Multi-role ACL beyond `is_admin`
- Article revision history/version diff
- Third language support

## Data Model
Single-table approach for speed.

`articles`
- `id` (PK)
- `slug` (unique)
- `category` (string)
- `cover_image_url` (nullable)
- `title_vi`, `title_en` (required)
- `excerpt_vi`, `excerpt_en` (required)
- `content_vi`, `content_en` (required; markdown/plain text)
- `read_time_minutes` (nullable)
- `is_featured` (bool, default false)
- `is_published` (bool, default false)
- `published_at` (nullable)
- `created_by`, `updated_by` (FK users.id, nullable)
- `created_at`, `updated_at`

`users`
- add `is_admin` (bool, default false)

## API Design
### Public
- `GET /api/v1/tarot-ai/articles?lang=vi|en&category=&featured=&published_only=true&limit=&offset=`
- `GET /api/v1/tarot-ai/articles/{slug}?lang=vi|en`

Response fields are language-resolved (`title`, `excerpt`, `content`) plus shared metadata.

### Admin (JWT + `is_admin=true`)
- `POST /api/v1/tarot-ai/admin/articles`
- `PUT /api/v1/tarot-ai/admin/articles/{article_id}`
- `DELETE /api/v1/tarot-ai/admin/articles/{article_id}`
- `POST /api/v1/tarot-ai/admin/articles/upload-image` (multipart)

Validation rule:
- For publish (`is_published=true`), both EN/VI title/excerpt/content must be non-empty.

## Auth & Authorization
- Reuse existing JWT (`sub` user id)
- Add helper dependency: get current user object and enforce admin
- Keep existing auth flows unchanged

## Web Integration
- `ArticlesScreen`: fetch list from backend
- `ArticleDetailScreen`: fetch by slug from backend
- Add `AdminArticlesScreen` for article CRUD + image upload + publish toggle
- Route entry in web app for admin screen

## Mobile Integration
- `HealingArticlesStrip`: fetch featured/latest articles from backend
- `app/articles/[id].tsx`: fetch by slug with app language
- Use existing Accept-Language + explicit `lang` param compatibility

## Backward Compatibility
- Existing static article fallback can remain for empty states where needed, but runtime source-of-truth becomes backend.

## Risks
- Existing DB may need manual assignment of first admin user
- Upload storage is local filesystem in Phase 1 (sufficient for current deployment)
- Hardcoded web markdown structure must gracefully switch to backend string content

## Success Criteria
- Admin can create/publish EN/VI article from web
- Web and mobile both display same article content from backend
- Non-admin cannot access admin APIs
- API list/detail works with `lang=vi` and `lang=en`
