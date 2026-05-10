import asyncio
import json
import re
import sys
from datetime import datetime
from pathlib import Path
from typing import Iterable

# Ensure backend package root is on sys.path when run as a script.
_BACKEND_ROOT = Path(__file__).resolve().parents[1]
if str(_BACKEND_ROOT) not in sys.path:
    sys.path.insert(0, str(_BACKEND_ROOT))

from sqlalchemy import select

from app.core.config import settings
from app.db.models import async_session
from app.models.article import Article
from app.models.user import User


ARTICLE_PATTERN = re.compile(
    r'\{\s*id:\s*"(?P<id>[^"]+)",\s*'
    r"title:\s*'(?P<title>(?:\\'|[^'])*)',\s*"
    r"description:\s*'(?P<description>(?:\\'|[^'])*)',\s*"
    r"image:\s*'(?P<image>[^']*)',\s*"
    r"tag:\s*'(?P<tag>[^']*)',\s*"
    r"category:\s*'(?P<category>[^']*)',\s*"
    r"readTime:\s*'(?P<read_time>[^']*)',\s*"
    r"color:\s*'(?P<color>[^']*)'\s*\}",
    re.MULTILINE,
)

SNAPSHOT_FILE = Path(__file__).resolve().with_name("articles_seed_snapshot.json")


def resolve_articles_source_file() -> Path:
    candidates = []

    source_from_env = None
    env_value = settings.ARTICLES_SOURCE_FILE
    if env_value:
        source_from_env = Path(env_value).expanduser()

    if source_from_env is not None:
        candidates.append(source_from_env)

    # Local repo execution: .../tarot-ai/backend/scripts/seed_articles.py -> repo root is parents[2].
    local_repo_root = Path(__file__).resolve().parents[2]
    candidates.append(
        local_repo_root / "frontend" / "src" / "components" / "ArticleDetailScreen.tsx"
    )
    candidates.append(
        local_repo_root / "frontend" / "src" / "components" / "ArticlesScreen.tsx"
    )
    candidates.append(Path.home() / "Downloads" / "ArticleDetailScreen.tsx")

    # Docker backend container usually mounts backend at /app and frontend at /workspace/frontend.
    candidates.append(Path("/workspace/frontend/src/components/ArticlesScreen.tsx"))

    # Backward-compatible fallback used in earlier container workaround.
    candidates.append(Path("/frontend/src/components/ArticlesScreen.tsx"))

    for candidate in candidates:
        if candidate.exists() and candidate.is_file():
            return candidate

    checked = "\n".join(f"- {path}" for path in candidates)
    raise FileNotFoundError(
        "Cannot locate ArticlesScreen.tsx for seeding. Checked:\n"
        f"{checked}\n"
        "Set ARTICLES_SOURCE_FILE to override source path."
    )


def extract_fallback_articles() -> list[dict]:
    try:
        source_file = resolve_articles_source_file()
    except FileNotFoundError:
        if SNAPSHOT_FILE.exists():
            snapshot_records = json.loads(SNAPSHOT_FILE.read_text(encoding="utf-8"))
            if not isinstance(snapshot_records, list) or not snapshot_records:
                raise RuntimeError(
                    "Snapshot file exists but does not contain valid article records"
                )
            return snapshot_records
        raise

    content = source_file.read_text(encoding="utf-8")

    records = _extract_from_article_detail(content)
    if not records:
        records = _extract_from_fallback_list(content)
    if not records:
        raise RuntimeError("No article records extracted from frontend source")

    for index in range(min(3, len(records))):
        records[index]["is_featured"] = True

    return records


def _extract_from_fallback_list(content: str) -> list[dict]:
    start = content.find("const fallbackArticles = [")
    if start < 0:
        return []

    end = content.find("];", start)
    if end < 0:
        return []

    block = content[start:end]
    matches = list(ARTICLE_PATTERN.finditer(block))
    if not matches:
        return []

    records = []
    for match in matches:
        read_time_str = match.group("read_time")
        read_time_match = re.search(r"(\d+)", read_time_str)
        read_time_minutes = int(read_time_match.group(1)) if read_time_match else 5

        title_vi = match.group("title").replace("\\'", "'")
        excerpt_vi = match.group("description").replace("\\'", "'")

        records.append(
            {
                "slug": match.group("id"),
                "category": match.group("category"),
                "cover_image_url": match.group("image"),
                "title_vi": title_vi,
                "title_en": title_vi,
                "excerpt_vi": excerpt_vi,
                "excerpt_en": excerpt_vi,
                "content_vi": f"## {title_vi}\n\n{excerpt_vi}\n\nNội dung chi tiết sẽ tiếp tục được cập nhật trong CMS.",
                "content_en": f"## {title_vi}\n\n{excerpt_vi}\n\nDetailed content will continue to be expanded in CMS.",
                "read_time_minutes": read_time_minutes,
                "is_featured": False,
                "is_published": True,
            }
        )

    return records


def _extract_from_article_detail(content: str) -> list[dict]:
    marker = "const articlesData ="
    marker_index = content.find(marker)
    if marker_index < 0:
        return []

    object_start = content.find("{", marker_index)
    if object_start < 0:
        return []

    object_end = _find_matching(content, object_start, "{", "}")
    if object_end < 0:
        return []

    articles_block = content[object_start : object_end + 1]
    entries = _extract_top_level_object_entries(articles_block)
    records: list[dict] = []

    for key, article_object in entries:
        slug = _field_str(article_object, "id") or key
        title_vi = _field_str(article_object, "title")
        excerpt_vi = _field_str(article_object, "description")
        category = _field_str(article_object, "category") or "general"
        cover_image_url = _field_str(article_object, "image") or None
        read_time_minutes = _read_time_minutes(_field_str(article_object, "readTime"))
        markdown_vi = _article_markdown(article_object, title_vi, excerpt_vi)

        if not slug or not title_vi or not excerpt_vi:
            continue

        records.append(
            {
                "slug": slug,
                "category": category,
                "cover_image_url": cover_image_url,
                "title_vi": title_vi,
                "title_en": title_vi,
                "excerpt_vi": excerpt_vi,
                "excerpt_en": excerpt_vi,
                "content_vi": markdown_vi,
                "content_en": markdown_vi,
                "read_time_minutes": read_time_minutes,
                "is_featured": False,
                "is_published": True,
            }
        )

    return records


def _find_matching(text: str, start: int, open_char: str, close_char: str) -> int:
    depth = 0
    in_string = False
    quote = ""
    escaped = False

    for idx in range(start, len(text)):
        ch = text[idx]

        if in_string:
            if escaped:
                escaped = False
            elif ch == "\\":
                escaped = True
            elif ch == quote:
                in_string = False
            continue

        if ch in ("'", '"'):
            in_string = True
            quote = ch
            continue

        if ch == open_char:
            depth += 1
            continue

        if ch == close_char:
            depth -= 1
            if depth == 0:
                return idx

    return -1


def _extract_top_level_object_entries(object_text: str) -> list[tuple[str, str]]:
    entries: list[tuple[str, str]] = []
    i = 1  # skip opening "{"
    length = len(object_text)

    while i < length - 1:
        while i < length - 1 and object_text[i] in " \t\r\n,":
            i += 1

        if i >= length - 1:
            break

        if object_text[i] not in ("'", '"'):
            i += 1
            continue

        quote = object_text[i]
        key_start = i + 1
        key_end = key_start
        escaped = False
        while key_end < length:
            ch = object_text[key_end]
            if escaped:
                escaped = False
            elif ch == "\\":
                escaped = True
            elif ch == quote:
                break
            key_end += 1

        key = _unescape_js_string(object_text[key_start:key_end])
        i = key_end + 1

        while i < length and object_text[i] in " \t\r\n":
            i += 1
        if i >= length or object_text[i] != ":":
            continue

        i += 1
        while i < length and object_text[i] in " \t\r\n":
            i += 1
        if i >= length or object_text[i] != "{":
            continue

        value_start = i
        value_end = _find_matching(object_text, value_start, "{", "}")
        if value_end < 0:
            break

        entries.append((key, object_text[value_start : value_end + 1]))
        i = value_end + 1

    return entries


def _field_str(text: str, field: str) -> str:
    pattern_single = rf"{re.escape(field)}\s*:\s*'((?:\\.|[^'])*)'"
    match = re.search(pattern_single, text, flags=re.DOTALL)
    if match:
        return _unescape_js_string(match.group(1)).strip()

    pattern_double = rf'{re.escape(field)}\s*:\s*"((?:\\.|[^"])*)"'
    match = re.search(pattern_double, text, flags=re.DOTALL)
    if match:
        return _unescape_js_string(match.group(1)).strip()

    return ""


def _field_int(text: str, field: str, default: int) -> int:
    match = re.search(rf"{re.escape(field)}\s*:\s*(\d+)", text)
    if not match:
        return default
    return int(match.group(1))


def _array_text(text: str, field: str) -> str:
    field_match = re.search(rf"{re.escape(field)}\s*:\s*\[", text)
    if not field_match:
        return ""

    start = text.find("[", field_match.start())
    if start < 0:
        return ""

    end = _find_matching(text, start, "[", "]")
    if end < 0:
        return ""
    return text[start : end + 1]


def _parse_string_array(array_text: str) -> list[str]:
    values: list[str] = []
    i = 0
    while i < len(array_text):
        if array_text[i] not in ("'", '"'):
            i += 1
            continue

        quote = array_text[i]
        i += 1
        start = i
        escaped = False
        while i < len(array_text):
            ch = array_text[i]
            if escaped:
                escaped = False
            elif ch == "\\":
                escaped = True
            elif ch == quote:
                break
            i += 1

        values.append(_unescape_js_string(array_text[start:i]))
        i += 1

    return values


def _split_top_level_objects(array_text: str) -> Iterable[str]:
    i = 0
    while i < len(array_text):
        if array_text[i] != "{":
            i += 1
            continue

        end = _find_matching(array_text, i, "{", "}")
        if end < 0:
            break

        yield array_text[i : end + 1]
        i = end + 1


def _split_top_level_arrays(array_text: str) -> Iterable[str]:
    i = 0
    while i < len(array_text):
        if array_text[i] != "[":
            i += 1
            continue

        end = _find_matching(array_text, i, "[", "]")
        if end < 0:
            break

        yield array_text[i : end + 1]
        i = end + 1


def _parse_rows_array(array_text: str) -> list[list[str]]:
    rows: list[list[str]] = []
    if not array_text:
        return rows

    depth = 0
    row_start = -1
    in_string = False
    quote = ""
    escaped = False

    for idx, ch in enumerate(array_text):
        if in_string:
            if escaped:
                escaped = False
            elif ch == "\\":
                escaped = True
            elif ch == quote:
                in_string = False
            continue

        if ch in ("'", '"'):
            in_string = True
            quote = ch
            continue

        if ch == "[":
            if depth == 1:
                row_start = idx
            depth += 1
            continue

        if ch == "]":
            depth -= 1
            if depth == 1 and row_start >= 0:
                rows.append(_parse_string_array(array_text[row_start : idx + 1]))
                row_start = -1

    return rows


def _article_markdown(article_object: str, title: str, excerpt: str) -> str:
    content_array = _array_text(article_object, "content")
    if not content_array:
        return f"## {title}\n\n{excerpt}"

    chunks: list[str] = []
    for block in _split_top_level_objects(content_array):
        block_type = _field_str(block, "type")
        if block_type == "heading":
            heading_text = _field_str(block, "text")
            if not heading_text:
                continue
            level = _field_int(block, "level", 2)
            level = max(1, min(level, 6))
            chunks.append(f"{'#' * level} {heading_text}")
            continue

        if block_type == "paragraph":
            paragraph = _field_str(block, "text")
            if paragraph:
                chunks.append(paragraph)
            continue

        if block_type == "list":
            items = _parse_string_array(_array_text(block, "items"))
            if items:
                chunks.append("\n".join(f"- {item}" for item in items))
            continue

        if block_type == "quote":
            quote_text = _field_str(block, "text")
            author = _field_str(block, "author")
            if quote_text:
                quote_lines = [
                    f"> {line}" if line.strip() else ">"
                    for line in quote_text.split("\n")
                ]
                if author:
                    quote_lines.extend([">", f"> - {author}"])
                chunks.append("\n".join(quote_lines))
            continue

        if block_type == "table":
            headers = _parse_string_array(_array_text(block, "headers"))
            rows = _parse_rows_array(_array_text(block, "rows"))
            if headers:
                header_line = "| " + " | ".join(headers) + " |"
                separator = "| " + " | ".join("---" for _ in headers) + " |"
                row_lines = ["| " + " | ".join(row) + " |" for row in rows]
                chunks.append("\n".join([header_line, separator, *row_lines]))
            continue

        if block_type == "cta":
            cta_text = _field_str(block, "text")
            if cta_text:
                chunks.append(f"**{cta_text}**")
            continue

    if not chunks:
        return f"## {title}\n\n{excerpt}"

    return "\n\n".join(chunk.strip() for chunk in chunks if chunk.strip())


def _read_time_minutes(read_time: str) -> int:
    match = re.search(r"(\d+)", read_time or "")
    if not match:
        return 5
    minutes = int(match.group(1))
    return max(1, min(minutes, 180))


def _unescape_js_string(value: str) -> str:
    value = value.replace("\\r\\n", "\n")
    value = value.replace("\\n", "\n")
    value = value.replace("\\t", "\t")
    value = value.replace("\\'", "'")
    value = value.replace('\\"', '"')
    value = value.replace("\\\\", "\\")
    return value


async def seed_articles() -> None:
    records = extract_fallback_articles()

    async with async_session() as session:
        admin_result = await session.execute(
            select(User).where(User.is_admin.is_(True)).limit(1)
        )
        admin_user = admin_result.scalar_one_or_none()
        admin_user_id = admin_user.id if admin_user else None

        inserted = 0
        updated = 0

        for record in records:
            result = await session.execute(
                select(Article).where(Article.slug == record["slug"])
            )
            existing = result.scalar_one_or_none()

            if existing:
                existing.category = record["category"]
                existing.cover_image_url = record["cover_image_url"]
                existing.title_vi = record["title_vi"]
                existing.title_en = record["title_en"]
                existing.excerpt_vi = record["excerpt_vi"]
                existing.excerpt_en = record["excerpt_en"]
                existing.content_vi = record["content_vi"]
                existing.content_en = record["content_en"]
                existing.read_time_minutes = record["read_time_minutes"]
                existing.is_featured = record["is_featured"]
                existing.is_published = record["is_published"]
                if existing.published_at is None and record["is_published"]:
                    existing.published_at = datetime.utcnow()
                existing.updated_by = admin_user_id
                existing.updated_at = datetime.utcnow()
                updated += 1
            else:
                article = Article(
                    slug=record["slug"],
                    category=record["category"],
                    cover_image_url=record["cover_image_url"],
                    title_vi=record["title_vi"],
                    title_en=record["title_en"],
                    excerpt_vi=record["excerpt_vi"],
                    excerpt_en=record["excerpt_en"],
                    content_vi=record["content_vi"],
                    content_en=record["content_en"],
                    read_time_minutes=record["read_time_minutes"],
                    is_featured=record["is_featured"],
                    is_published=record["is_published"],
                    published_at=datetime.utcnow() if record["is_published"] else None,
                    created_by=admin_user_id,
                    updated_by=admin_user_id,
                )
                session.add(article)
                inserted += 1

        await session.commit()

    print(
        f"Seed completed. inserted={inserted}, updated={updated}, total={len(records)}"
    )


if __name__ == "__main__":
    asyncio.run(seed_articles())
