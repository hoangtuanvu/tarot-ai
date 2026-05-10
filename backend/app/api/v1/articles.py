from datetime import datetime
from pathlib import Path
from typing import List, Optional
from uuid import uuid4

from fastapi import APIRouter, Depends, File, HTTPException, Query, Request, UploadFile
from sqlalchemy import distinct, func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.security import get_current_user_id
from app.db.models import get_db
from app.models.article import Article
from app.models.user import User
from app.schemas.article import (
    ArticleAdminResponse,
    ArticleCategoriesResponse,
    ArticleGenerateRequest,
    ArticleGenerateResponse,
    ArticleImageUploadResponse,
    ArticlePublicListResponse,
    ArticlePublicResponse,
    ArticleUpsertRequest,
    LanguageCode,
)

router = APIRouter()


async def _require_admin_user(
    request: Request,
    db: AsyncSession = Depends(get_db),
    user_id: Optional[int] = Depends(get_current_user_id),
) -> User:
    if not user_id:
        raise HTTPException(status_code=401, detail="Authentication required")

    result = await db.execute(select(User).where(User.id == user_id))
    user = result.scalar_one_or_none()
    if not user:
        raise HTTPException(status_code=401, detail="User not found")
    if not user.is_admin:
        raise HTTPException(status_code=403, detail="Admin permission required")

    return user


def _resolve_language_fields(
    article: Article, lang: LanguageCode
) -> ArticlePublicResponse:
    if lang == "en":
        title = article.title_en
        excerpt = article.excerpt_en
        content = article.content_en
    else:
        title = article.title_vi
        excerpt = article.excerpt_vi
        content = article.content_vi

    return ArticlePublicResponse(
        id=article.id,
        slug=article.slug,
        category=article.category,
        cover_image_url=article.cover_image_url,
        title=title,
        excerpt=excerpt,
        content=content,
        read_time_minutes=article.read_time_minutes,
        is_featured=article.is_featured,
        published_at=article.published_at,
        created_at=article.created_at,
        updated_at=article.updated_at,
    )


def _validate_publish_payload(payload: ArticleUpsertRequest):
    if not payload.is_published:
        return

    required_fields = {
        "title_vi": payload.title_vi,
        "title_en": payload.title_en,
        "excerpt_vi": payload.excerpt_vi,
        "excerpt_en": payload.excerpt_en,
        "content_vi": payload.content_vi,
        "content_en": payload.content_en,
    }

    missing = [key for key, value in required_fields.items() if not value.strip()]
    if missing:
        raise HTTPException(
            status_code=400,
            detail=f"Cannot publish. Missing required bilingual fields: {', '.join(missing)}",
        )


@router.get("/articles", response_model=ArticlePublicListResponse)
async def list_articles(
    lang: LanguageCode = Query("vi"),
    category: Optional[str] = Query(None),
    featured: Optional[bool] = Query(None),
    published_only: bool = Query(True),
    limit: int = Query(20, ge=1, le=100),
    offset: int = Query(0, ge=0),
    db: AsyncSession = Depends(get_db),
):
    query = select(Article)

    if published_only:
        query = query.where(Article.is_published.is_(True))

    if category:
        query = query.where(Article.category == category)

    if featured is not None:
        query = query.where(Article.is_featured.is_(featured))

    count_query = select(func.count()).select_from(query.subquery())
    total = (await db.execute(count_query)).scalar() or 0

    query = query.order_by(
        Article.published_at.desc().nullslast(), Article.updated_at.desc()
    )
    query = query.limit(limit).offset(offset)
    result = await db.execute(query)
    rows = result.scalars().all()

    return ArticlePublicListResponse(
        items=[_resolve_language_fields(article, lang) for article in rows],
        total=total,
        limit=limit,
        offset=offset,
    )


@router.get("/articles/categories", response_model=ArticleCategoriesResponse)
async def list_article_categories(
    db: AsyncSession = Depends(get_db),
):
    """Return distinct categories from published articles, sorted alphabetically."""
    result = await db.execute(
        select(distinct(Article.category))
        .where(Article.is_published.is_(True))
        .order_by(Article.category)
    )
    categories = [row[0] for row in result.fetchall() if row[0]]
    return ArticleCategoriesResponse(categories=categories)


@router.get("/articles/{slug}", response_model=ArticlePublicResponse)
async def get_article_by_slug(
    slug: str,
    lang: LanguageCode = Query("vi"),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(Article).where(Article.slug == slug, Article.is_published.is_(True))
    )
    article = result.scalar_one_or_none()
    if not article:
        raise HTTPException(status_code=404, detail="Article not found")
    return _resolve_language_fields(article, lang)


@router.get("/admin/articles", response_model=List[ArticleAdminResponse])
async def admin_list_articles(
    _: User = Depends(_require_admin_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(select(Article).order_by(Article.updated_at.desc()))
    return result.scalars().all()


@router.post("/admin/articles", response_model=ArticleAdminResponse)
async def admin_create_article(
    payload: ArticleUpsertRequest,
    current_user: User = Depends(_require_admin_user),
    db: AsyncSession = Depends(get_db),
):
    _validate_publish_payload(payload)

    existing = await db.execute(select(Article).where(Article.slug == payload.slug))
    if existing.scalar_one_or_none():
        raise HTTPException(status_code=409, detail="Slug already exists")

    article = Article(
        slug=payload.slug,
        category=payload.category,
        cover_image_url=payload.cover_image_url,
        title_vi=payload.title_vi,
        title_en=payload.title_en,
        excerpt_vi=payload.excerpt_vi,
        excerpt_en=payload.excerpt_en,
        content_vi=payload.content_vi,
        content_en=payload.content_en,
        read_time_minutes=payload.read_time_minutes,
        is_featured=payload.is_featured,
        is_published=payload.is_published,
        published_at=datetime.utcnow() if payload.is_published else None,
        created_by=current_user.id,
        updated_by=current_user.id,
    )

    db.add(article)
    await db.commit()
    await db.refresh(article)
    return article


@router.put("/admin/articles/{article_id}", response_model=ArticleAdminResponse)
async def admin_update_article(
    article_id: int,
    payload: ArticleUpsertRequest,
    current_user: User = Depends(_require_admin_user),
    db: AsyncSession = Depends(get_db),
):
    _validate_publish_payload(payload)

    result = await db.execute(select(Article).where(Article.id == article_id))
    article = result.scalar_one_or_none()
    if not article:
        raise HTTPException(status_code=404, detail="Article not found")

    slug_conflict = await db.execute(
        select(Article).where(Article.slug == payload.slug, Article.id != article_id)
    )
    if slug_conflict.scalar_one_or_none():
        raise HTTPException(status_code=409, detail="Slug already exists")

    article.slug = payload.slug
    article.category = payload.category
    article.cover_image_url = payload.cover_image_url
    article.title_vi = payload.title_vi
    article.title_en = payload.title_en
    article.excerpt_vi = payload.excerpt_vi
    article.excerpt_en = payload.excerpt_en
    article.content_vi = payload.content_vi
    article.content_en = payload.content_en
    article.read_time_minutes = payload.read_time_minutes
    article.is_featured = payload.is_featured
    article.is_published = payload.is_published

    if payload.is_published and article.published_at is None:
        article.published_at = datetime.utcnow()
    if not payload.is_published:
        article.published_at = None

    article.updated_by = current_user.id
    article.updated_at = datetime.utcnow()

    await db.commit()
    await db.refresh(article)
    return article


@router.delete("/admin/articles/{article_id}")
async def admin_delete_article(
    article_id: int,
    _: User = Depends(_require_admin_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(select(Article).where(Article.id == article_id))
    article = result.scalar_one_or_none()
    if not article:
        raise HTTPException(status_code=404, detail="Article not found")

    await db.delete(article)
    await db.commit()
    return {"message": "Deleted successfully"}


@router.post("/admin/articles/upload-image", response_model=ArticleImageUploadResponse)
async def admin_upload_article_image(
    file: UploadFile = File(...),
    _: User = Depends(_require_admin_user),
):
    allowed_exts = {".png", ".jpg", ".jpeg", ".webp", ".gif"}
    suffix = Path(file.filename or "").suffix.lower()
    if suffix not in allowed_exts:
        raise HTTPException(status_code=400, detail="Unsupported image type")

    uploads_dir = Path(__file__).resolve().parents[3] / "uploads" / "articles"
    uploads_dir.mkdir(parents=True, exist_ok=True)

    filename = f"{uuid4().hex}{suffix}"
    target = uploads_dir / filename

    content = await file.read()
    target.write_bytes(content)

    return ArticleImageUploadResponse(image_url=f"/uploads/articles/{filename}")


@router.post("/admin/articles/generate", response_model=ArticleGenerateResponse)
async def admin_generate_article(
    payload: ArticleGenerateRequest,
    db: AsyncSession = Depends(get_db),
    _: User = Depends(_require_admin_user),
):
    """Use AI to generate bilingual article content from a template and keywords."""
    from app.ai.article_generator import generate_article_content
    from app.core.config import settings
    from sqlalchemy import func

    result = await generate_article_content(
        template=payload.template,
        keywords=payload.keywords,
        category=payload.category,
        target_language=payload.target_language,
        tone=payload.tone,
        length=payload.length,
    )

    image_url: str | None = None

    # Try Unsplash search if an access key is configured — gives fresh, unique images.
    if settings.UNSPLASH_ACCESS_KEY:
        import urllib.parse
        import random
        import httpx as _httpx

        # Build a search query from the English keywords / title
        search_query = (result.get("title_en") or payload.keywords)[:100]
        try:
            async with _httpx.AsyncClient(timeout=8) as _client:
                _resp = await _client.get(
                    "https://api.unsplash.com/search/photos",
                    params={
                        "query": search_query,
                        "per_page": 8,
                        "orientation": "landscape",
                        "content_filter": "high",
                    },
                    headers={
                        "Authorization": f"Client-ID {settings.UNSPLASH_ACCESS_KEY}"
                    },
                )
                if _resp.status_code == 200:
                    _photos = _resp.json().get("results", [])
                    if _photos:
                        _photo = random.choice(_photos)
                        image_url = _photo.get("urls", {}).get("regular") or _photo.get(
                            "urls", {}
                        ).get("full")
        except Exception:
            pass  # Fall through to DB fallback

    # Fall back to a random existing published article image in the same category.
    if not image_url:
        image_url = (
            await db.execute(
                select(Article.cover_image_url)
                .where(
                    Article.is_published.is_(True),
                    Article.category == payload.category,
                    Article.cover_image_url.isnot(None),
                )
                .order_by(func.random())
                .limit(1)
            )
        ).scalar_one_or_none()

    if not image_url:
        image_url = (
            await db.execute(
                select(Article.cover_image_url)
                .where(
                    Article.is_published.is_(True),
                    Article.cover_image_url.isnot(None),
                )
                .order_by(func.random())
                .limit(1)
            )
        ).scalar_one_or_none()

    result["suggested_cover_image_url"] = image_url
    return ArticleGenerateResponse(**result)
