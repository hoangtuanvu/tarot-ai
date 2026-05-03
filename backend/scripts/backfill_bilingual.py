#!/usr/bin/env python3
"""
backfill_bilingual.py
=====================
Backfill empty English fields in the `articles` table for articles that were
written only in Vietnamese before the bilingual schema was in place.

Usage
-----
  # Dry-run (prints what would be updated, makes NO DB changes)
  python scripts/backfill_bilingual.py --dry-run

  # Live run using OpenAI or Anthropic (set API key in env first)
  OPENAI_API_KEY=sk-... python scripts/backfill_bilingual.py

  # Live run with a specific article id
  python scripts/backfill_bilingual.py --id 42

Environment variables
---------------------
  DATABASE_URL        — async SQLAlchemy URL (required)
                        e.g. postgresql+asyncpg://user:pass@localhost/db
  OPENAI_API_KEY      — OpenAI key  (optional; used if set)
  ANTHROPIC_API_KEY   — Anthropic key (optional; used if set)
  BATCH_SIZE          — how many articles to process per batch (default: 5)
  SLEEP_BETWEEN       — seconds to sleep between batches (default: 2)

What it does
------------
1. Finds all published articles where `title_en` is blank / '[Mock]'.
2. For each such article, calls the AI to translate `title_vi`, `excerpt_vi`,
   `content_vi` into English and fills the `_en` columns.
3. Saves to the database (unless --dry-run).
"""

import argparse
import asyncio
import json
import os
import re
import sys
import time
from pathlib import Path

# Add the backend package root to sys.path so we can import app modules.
ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))

import httpx
from sqlalchemy import select, update
from sqlalchemy.ext.asyncio import AsyncSession, create_async_engine
from sqlalchemy.orm import sessionmaker

from app.core.config import settings
from app.models.article import Article


# ---------------------------------------------------------------------------
# LLM translation helper (same pattern as article_generator.py)
# ---------------------------------------------------------------------------


async def _translate_to_english(
    title_vi: str, excerpt_vi: str, content_vi: str
) -> dict:
    prompt = f"""You are a professional bilingual translator specialising in mindfulness and healing content.
Translate the following Vietnamese article into natural, warm English.

TITLE (Vietnamese): {title_vi}
EXCERPT (Vietnamese): {excerpt_vi}
CONTENT (Vietnamese, Markdown):
{content_vi}

OUTPUT (strict JSON, no markdown fences):
{{
  "title_en": "...",
  "excerpt_en": "...",
  "content_en": "..."
}}

Rules:
- Keep Markdown formatting (## headings, bullets, etc.)
- Do NOT wrap output in markdown code fences.
- Excerpt must stay under 200 characters.
- Tone: warm, compassionate, natural English — not a literal word-for-word translation.
"""

    api_key = settings.OPENAI_API_KEY or settings.ANTHROPIC_API_KEY or ""

    if api_key.startswith("sk-ant-"):
        async with httpx.AsyncClient(timeout=60) as client:
            resp = await client.post(
                "https://api.anthropic.com/v1/messages",
                headers={
                    "x-api-key": api_key,
                    "anthropic-version": "2023-06-01",
                    "content-type": "application/json",
                },
                json={
                    "model": "claude-3-5-haiku-20241022",
                    "max_tokens": 3000,
                    "messages": [{"role": "user", "content": prompt}],
                },
            )
            resp.raise_for_status()
            raw = resp.json()["content"][0]["text"]
    elif api_key.startswith("sk-"):
        async with httpx.AsyncClient(timeout=60) as client:
            resp = await client.post(
                "https://api.openai.com/v1/chat/completions",
                headers={"Authorization": f"Bearer {api_key}"},
                json={
                    "model": "gpt-4o-mini",
                    "max_tokens": 3000,
                    "messages": [{"role": "user", "content": prompt}],
                },
            )
            resp.raise_for_status()
            raw = resp.json()["choices"][0]["message"]["content"]
    else:
        print("  [WARN] No LLM API key found — returning placeholder translation.")
        return {
            "title_en": f"[EN] {title_vi[:100]}",
            "excerpt_en": f"[EN] {excerpt_vi[:180]}",
            "content_en": f"[EN placeholder]\n\n{content_vi[:500]}",
        }

    try:
        data = json.loads(raw)
    except json.JSONDecodeError:
        match = re.search(r"\{[\s\S]+\}", raw)
        if match:
            data = json.loads(match.group(0))
        else:
            raise ValueError(f"LLM did not return valid JSON: {raw[:300]}")

    return data


# ---------------------------------------------------------------------------
# Main backfill logic
# ---------------------------------------------------------------------------


def _needs_backfill(article: Article) -> bool:
    """Return True if English fields are missing or are mock placeholders."""
    empty_or_mock = lambda s: (
        not s or s.strip().startswith("[Mock]") or s.strip().startswith("[EN]")
    )
    return empty_or_mock(article.title_en) or empty_or_mock(article.content_en)


async def backfill(
    dry_run: bool = False,
    target_id: int | None = None,
    batch_size: int = 5,
    sleep_between: float = 2.0,
):
    database_url = settings.DATABASE_URL
    if not database_url:
        print("ERROR: DATABASE_URL is not configured.")
        sys.exit(1)

    engine = create_async_engine(database_url, echo=False)
    async_session = sessionmaker(engine, class_=AsyncSession, expire_on_commit=False)  # type: ignore[call-overload]

    async with async_session() as session:
        query = select(Article)
        if target_id is not None:
            query = query.where(Article.id == target_id)
        else:
            query = query.where(Article.is_published.is_(True))

        result = await session.execute(query)
        all_articles = result.scalars().all()
        to_process = [a for a in all_articles if _needs_backfill(a)]

        print(f"Found {len(all_articles)} articles, {len(to_process)} need backfill.")
        if dry_run:
            print("DRY-RUN mode — no changes will be written.\n")

        updated = 0
        errors = 0
        for i, article in enumerate(to_process):
            print(f"[{i + 1}/{len(to_process)}] id={article.id} slug={article.slug}")
            if dry_run:
                print(f"  → Would translate: {article.title_vi[:60]!r}")
                continue

            try:
                translation = await _translate_to_english(
                    article.title_vi,
                    article.excerpt_vi,
                    article.content_vi,
                )
                await session.execute(
                    update(Article)
                    .where(Article.id == article.id)
                    .values(
                        title_en=translation["title_en"],
                        excerpt_en=translation["excerpt_en"],
                        content_en=translation["content_en"],
                    )
                )
                await session.commit()
                print(f"  ✓ Updated: {translation['title_en'][:60]!r}")
                updated += 1
            except Exception as exc:
                print(f"  ✗ Error: {exc}")
                await session.rollback()
                errors += 1

            # Respect rate limits between batches
            if (i + 1) % batch_size == 0 and i + 1 < len(to_process):
                print(f"  [sleeping {sleep_between}s between batches]")
                await asyncio.sleep(sleep_between)

    await engine.dispose()
    print(f"\nDone. Updated: {updated}, Errors: {errors}")


# ---------------------------------------------------------------------------
# CLI entry point
# ---------------------------------------------------------------------------

if __name__ == "__main__":
    parser = argparse.ArgumentParser(
        description="Backfill English fields for existing articles."
    )
    parser.add_argument(
        "--dry-run", action="store_true", help="Preview changes without writing to DB"
    )
    parser.add_argument(
        "--id", type=int, default=None, help="Process only this article ID"
    )
    parser.add_argument(
        "--batch-size", type=int, default=int(os.getenv("BATCH_SIZE", "5"))
    )
    parser.add_argument(
        "--sleep", type=float, default=float(os.getenv("SLEEP_BETWEEN", "2"))
    )
    args = parser.parse_args()

    asyncio.run(
        backfill(
            dry_run=args.dry_run,
            target_id=args.id,
            batch_size=args.batch_size,
            sleep_between=args.sleep,
        )
    )
