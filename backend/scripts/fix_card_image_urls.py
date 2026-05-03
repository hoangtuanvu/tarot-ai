"""Fix card image_url values in the DB to match actual filenames on disk.

Actual files follow the pattern:
  - Major Arcana : 330px-RWS_Tarot_NN_Name.jpg
  - Minor Arcana : 330px-{Suit}{NN}.jpg
    where Suit in {Cups, Swords, Pents, Wands} and NN is 01-14

Run from repo root with:
    DATABASE_URL=postgresql+asyncpg://tarot:tarot@localhost:5432/tarot_db \
    python -m backend.scripts.fix_card_image_urls
or simply:
    cd backend && DATABASE_URL=... python scripts/fix_card_image_urls.py
"""

import asyncio
import sys
from pathlib import Path

# Ensure backend package root is on sys.path when run as a script.
_BACKEND_ROOT = Path(__file__).resolve().parents[1]
if str(_BACKEND_ROOT) not in sys.path:
    sys.path.insert(0, str(_BACKEND_ROOT))

from app.core.config import settings

# ---------------------------------------------------------------------------
# Code → correct filename mapping
# ---------------------------------------------------------------------------

PREFIX = "images/cards/rws/"

MAJOR_ARCANA: dict[str, str] = {
    "M-00": "330px-RWS_Tarot_00_Fool.jpg",
    "M-01": "330px-RWS_Tarot_01_Magician.jpg",
    "M-02": "330px-RWS_Tarot_02_High_Priestess.jpg",
    "M-03": "330px-RWS_Tarot_03_Empress.jpg",
    "M-04": "330px-RWS_Tarot_04_Emperor.jpg",
    "M-05": "330px-RWS_Tarot_05_Hierophant.jpg",
    "M-06": "330px-RWS_Tarot_06_Lovers.jpg",
    "M-07": "330px-RWS_Tarot_07_Chariot.jpg",
    "M-08": "330px-RWS_Tarot_08_Strength.jpg",
    "M-09": "330px-RWS_Tarot_09_Hermit.jpg",
    "M-10": "330px-RWS_Tarot_10_Wheel_of_Fortune.jpg",
    "M-11": "330px-RWS_Tarot_11_Justice.jpg",
    "M-12": "330px-RWS_Tarot_12_Hanged_Man.jpg",
    "M-13": "330px-RWS_Tarot_13_Death.jpg",
    "M-14": "330px-RWS_Tarot_14_Temperance.jpg",
    "M-15": "330px-RWS_Tarot_15_Devil.jpg",
    "M-16": "330px-RWS_Tarot_16_Tower.jpg",
    "M-17": "330px-RWS_Tarot_17_Star.jpg",
    "M-18": "330px-RWS_Tarot_18_Moon.jpg",
    "M-19": "330px-RWS_Tarot_19_Sun.jpg",
    "M-20": "330px-RWS_Tarot_20_Judgement.jpg",
    "M-21": "330px-RWS_Tarot_21_World.jpg",
}

SUIT_MAP = {"C": "Cups", "S": "Swords", "P": "Pents", "W": "Wands"}

RANK_MAP = {
    "Ace": "01",
    "02": "02",
    "03": "03",
    "04": "04",
    "05": "05",
    "06": "06",
    "07": "07",
    "08": "08",
    "09": "09",
    "10": "10",
    "Page": "11",
    "Knight": "12",
    "Queen": "13",
    "King": "14",
}


def code_to_image_url(code: str) -> str | None:
    if code in MAJOR_ARCANA:
        return f"{PREFIX}{MAJOR_ARCANA[code]}"
    parts = code.split("-", 1)
    if len(parts) != 2:
        return None
    suit_char, rank = parts
    suit = SUIT_MAP.get(suit_char)
    rank_num = RANK_MAP.get(rank)
    if not suit or not rank_num:
        return None
    return f"{PREFIX}330px-{suit}{rank_num}.jpg"


# ---------------------------------------------------------------------------
# Verify all 78 expected cards have a mapping
# ---------------------------------------------------------------------------


def _build_all_expected_codes() -> list[str]:
    codes = list(MAJOR_ARCANA.keys())
    for suit in ("C", "S", "P", "W"):
        for rank in (
            "Ace",
            "02",
            "03",
            "04",
            "05",
            "06",
            "07",
            "08",
            "09",
            "10",
            "Page",
            "Knight",
            "Queen",
            "King",
        ):
            codes.append(f"{suit}-{rank}")
    return codes  # 22 major + 56 minor = 78


# ---------------------------------------------------------------------------
# DB update
# ---------------------------------------------------------------------------


async def run() -> None:
    database_url = settings.DATABASE_URL

    from sqlalchemy.ext.asyncio import create_async_engine, AsyncSession
    from sqlalchemy.orm import sessionmaker
    from sqlalchemy import text

    engine = create_async_engine(database_url, echo=False)
    async_session = sessionmaker(engine, class_=AsyncSession, expire_on_commit=False)

    async with async_session() as session:
        result = await session.execute(
            text("SELECT id, code, image_url FROM cards ORDER BY id")
        )
        rows = result.fetchall()

        updated = 0
        skipped = 0
        errors = []

        for row in rows:
            card_id, code, current_url = row.id, row.code, row.image_url
            correct_url = code_to_image_url(code)
            if correct_url is None:
                errors.append(f"  No mapping for code={code!r} (id={card_id})")
                continue
            if current_url == correct_url:
                skipped += 1
                continue
            await session.execute(
                text("UPDATE cards SET image_url = :url WHERE id = :id"),
                {"url": correct_url, "id": card_id},
            )
            print(f"  [{card_id}] {code:12s}  {current_url}  →  {correct_url}")
            updated += 1

        await session.commit()

    await engine.dispose()

    print(f"\nDone: {updated} updated, {skipped} already correct.")
    if errors:
        print("ERRORS (no mapping found):")
        for e in errors:
            print(e)
        sys.exit(1)


if __name__ == "__main__":
    asyncio.run(run())
