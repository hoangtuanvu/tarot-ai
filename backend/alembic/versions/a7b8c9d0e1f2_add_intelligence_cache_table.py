"""Add intelligence_cache table for LLM result caching.

Revision ID: a7b8c9d0e1f2
Revises: d7e9f2a14b08
Create Date: 2026-05-14

Purpose: Cache weekly synthesis and patterns LLM results per (user_id, week/day)
so repeated loads return instantly from DB instead of re-calling OpenAI.
"""

from alembic import op
import sqlalchemy as sa

revision = "a7b8c9d0e1f2"
down_revision = "d7e9f2a14b08"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_table(
        "intelligence_cache",
        sa.Column("id", sa.Integer(), autoincrement=True, nullable=False),
        sa.Column("user_id", sa.Integer(), nullable=False),
        sa.Column("cache_type", sa.String(32), nullable=False),
        sa.Column("cache_key", sa.String(32), nullable=False),
        sa.Column("payload", sa.Text(), nullable=False),
        sa.Column("computed_at", sa.DateTime(), nullable=False),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("user_id", "cache_type", "cache_key", name="uq_intelligence_cache"),
    )
    op.create_index(
        "ix_intelligence_cache_lookup",
        "intelligence_cache",
        ["user_id", "cache_type", "cache_key"],
    )


def downgrade() -> None:
    op.drop_index("ix_intelligence_cache_lookup", table_name="intelligence_cache")
    op.drop_table("intelligence_cache")
