import argparse
import csv
import json
from pathlib import Path
from typing import Optional

DEFAULT_CSV = (
    "/home/brian/Projects/Akila/tarot-ai/backend/data/external/rws_cards_full.csv"
)
DEFAULT_DECK_ID = 1


def to_sql_literal(value: Optional[str]) -> str:
    if value is None:
        return "NULL"
    s = str(value)
    if s == "":
        return "NULL"
    # escape single quotes for SQL
    s = s.replace("'", "''")
    return f"'{s}'"


def to_sql_json(value: Optional[str]) -> str:
    if not value:
        return "NULL"
    try:
        parsed = json.loads(value)
    except json.JSONDecodeError:
        # Fallback: treat as plain string if malformed
        parsed = []
    # Dump compact JSON to insert into JSON column (works for Postgres, SQLite)
    json_str = json.dumps(parsed, separators=(",", ":"))
    # Quote as SQL string
    return to_sql_literal(json_str)


def build_insert_stmt(deck_id: int, row: dict) -> str:
    code = to_sql_literal(row.get("code"))
    name = to_sql_literal(row.get("name"))
    keywords = to_sql_json(row.get("keywords"))
    meaning_short = to_sql_literal(row.get("meaning_short"))
    meaning_long = to_sql_literal(row.get("meaning_long"))
    image_url = to_sql_literal(row.get("image_url"))

    cols = "(deck_id, code, name, keywords, meaning_short, meaning_long, image_url)"
    vals = f"({deck_id}, {code}, {name}, {keywords}, {meaning_short}, {meaning_long}, {image_url})"
    return f"INSERT INTO cards {cols} VALUES {vals};"


def generate_sql(csv_path: Path, deck_id: int) -> str:
    lines = []
    lines.append("-- Generated INSERTs for cards")
    lines.append("BEGIN;")
    with csv_path.open("r", encoding="utf-8") as f:
        reader = csv.DictReader(f)
        for i, row in enumerate(reader, start=1):
            stmt = build_insert_stmt(deck_id, row)
            lines.append(stmt)
    lines.append("COMMIT;")
    return "\n".join(lines) + "\n"


def main():
    ap = argparse.ArgumentParser(description="Generate SQL INSERTs for cards from CSV")
    ap.add_argument(
        "--csv", type=Path, default=Path(DEFAULT_CSV), help="Path to rws_cards_full.csv"
    )
    ap.add_argument(
        "--deck-id",
        type=int,
        default=DEFAULT_DECK_ID,
        help="deck_id to assign to all rows",
    )
    ap.add_argument(
        "--out", type=Path, default=Path("cards_inserts.sql"), help="Output .sql file"
    )
    args = ap.parse_args()

    sql = generate_sql(args.csv, args.deck_id)
    args.out.write_text(sql, encoding="utf-8")
    print(f"Wrote {args.out} with INSERT statements for deck_id={args.deck_id}")


if __name__ == "__main__":
    main()
