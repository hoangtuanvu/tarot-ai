"""Create community features

Revision ID: 0c346824ca3f
Revises: 7ff9a037f7a5
Create Date: 2025-11-13 23:20:04.732092

"""

from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

# revision identifiers, used by Alembic.
revision: str = "0c346824ca3f"
down_revision: Union[str, Sequence[str], None] = "7ff9a037f7a5"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # Create community_posts table
    op.create_table(
        "community_posts",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("user_id", sa.Integer(), nullable=True),
        sa.Column("post_type", sa.String(50), nullable=False),
        sa.Column("title", sa.String(255), nullable=True),
        sa.Column("content", sa.Text(), nullable=False),
        sa.Column("is_anonymous", sa.Boolean(), default=True),
        sa.Column("pseudonym", sa.String(100), nullable=True),
        sa.Column("category", sa.String(100), nullable=True),
        sa.Column("mood", sa.String(50), nullable=True),
        sa.Column("tags", postgresql.JSON(), nullable=True),
        sa.Column("reaction_count", sa.Integer(), default=0),
        sa.Column("comment_count", sa.Integer(), default=0),
        sa.Column("is_approved", sa.Boolean(), default=False),
        sa.Column("flagged_count", sa.Integer(), default=0),
        sa.Column("created_at", sa.DateTime(), default=sa.func.now()),
        sa.Column(
            "updated_at", sa.DateTime(), default=sa.func.now(), onupdate=sa.func.now()
        ),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index(
        op.f("ix_community_posts_user_id"), "community_posts", ["user_id"], unique=False
    )
    op.create_index(
        op.f("ix_community_posts_created_at"),
        "community_posts",
        ["created_at"],
        unique=False,
    )

    # Create community_reactions table
    op.create_table(
        "community_reactions",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("post_id", sa.Integer(), nullable=False),
        sa.Column("user_id", sa.Integer(), nullable=True),
        sa.Column("reaction_type", sa.String(50), nullable=False),
        sa.Column("is_anonymous", sa.Boolean(), default=True),
        sa.Column("created_at", sa.DateTime(), default=sa.func.now()),
        sa.PrimaryKeyConstraint("id"),
        sa.ForeignKeyConstraint(
            ["post_id"], ["community_posts.id"], ondelete="CASCADE"
        ),
    )
    op.create_index(
        op.f("ix_community_reactions_post_id"),
        "community_reactions",
        ["post_id"],
        unique=False,
    )
    op.create_index(
        op.f("ix_community_reactions_user_id"),
        "community_reactions",
        ["user_id"],
        unique=False,
    )

    # Create community_comments table
    op.create_table(
        "community_comments",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("post_id", sa.Integer(), nullable=False),
        sa.Column("user_id", sa.Integer(), nullable=True),
        sa.Column("content", sa.Text(), nullable=False),
        sa.Column("is_anonymous", sa.Boolean(), default=True),
        sa.Column("pseudonym", sa.String(100), nullable=True),
        sa.Column("is_approved", sa.Boolean(), default=False),
        sa.Column("created_at", sa.DateTime(), default=sa.func.now()),
        sa.Column(
            "updated_at", sa.DateTime(), default=sa.func.now(), onupdate=sa.func.now()
        ),
        sa.PrimaryKeyConstraint("id"),
        sa.ForeignKeyConstraint(
            ["post_id"], ["community_posts.id"], ondelete="CASCADE"
        ),
    )
    op.create_index(
        op.f("ix_community_comments_post_id"),
        "community_comments",
        ["post_id"],
        unique=False,
    )
    op.create_index(
        op.f("ix_community_comments_user_id"),
        "community_comments",
        ["user_id"],
        unique=False,
    )

    # Create community_challenges table
    op.create_table(
        "community_challenges",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("title", sa.String(255), nullable=False),
        sa.Column("description", sa.Text(), nullable=False),
        sa.Column("emoji", sa.String(10), nullable=True),
        sa.Column("challenge_type", sa.String(50), nullable=False),
        sa.Column("duration_days", sa.Integer(), default=30),
        sa.Column("start_date", sa.DateTime(), nullable=False),
        sa.Column("end_date", sa.DateTime(), nullable=False),
        sa.Column("daily_prompt", sa.Text(), nullable=True),
        sa.Column("rules", postgresql.JSON(), nullable=True),
        sa.Column("participant_count", sa.Integer(), default=0),
        sa.Column("created_at", sa.DateTime(), default=sa.func.now()),
        sa.Column(
            "updated_at", sa.DateTime(), default=sa.func.now(), onupdate=sa.func.now()
        ),
        sa.PrimaryKeyConstraint("id"),
    )

    # Create challenge_stats table
    op.create_table(
        "challenge_stats",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("challenge_id", sa.Integer(), nullable=False),
        sa.Column("user_id", sa.Integer(), nullable=True),
        sa.Column("days_completed", sa.Integer(), default=0),
        sa.Column("entries", postgresql.JSON(), nullable=True),
        sa.Column("is_completed", sa.Boolean(), default=False),
        sa.Column("joined_date", sa.DateTime(), default=sa.func.now()),
        sa.Column("completed_date", sa.DateTime(), nullable=True),
        sa.Column(
            "updated_at", sa.DateTime(), default=sa.func.now(), onupdate=sa.func.now()
        ),
        sa.PrimaryKeyConstraint("id"),
        sa.ForeignKeyConstraint(
            ["challenge_id"], ["community_challenges.id"], ondelete="CASCADE"
        ),
    )
    op.create_index(
        op.f("ix_challenge_stats_challenge_id"),
        "challenge_stats",
        ["challenge_id"],
        unique=False,
    )
    op.create_index(
        op.f("ix_challenge_stats_user_id"), "challenge_stats", ["user_id"], unique=False
    )


def downgrade() -> None:
    op.drop_index(op.f("ix_challenge_stats_user_id"), table_name="challenge_stats")
    op.drop_index(op.f("ix_challenge_stats_challenge_id"), table_name="challenge_stats")
    op.drop_table("challenge_stats")
    op.drop_table("community_challenges")
    op.drop_index(
        op.f("ix_community_comments_user_id"), table_name="community_comments"
    )
    op.drop_index(
        op.f("ix_community_comments_post_id"), table_name="community_comments"
    )
    op.drop_table("community_comments")
    op.drop_index(
        op.f("ix_community_reactions_user_id"), table_name="community_reactions"
    )
    op.drop_index(
        op.f("ix_community_reactions_post_id"), table_name="community_reactions"
    )
    op.drop_table("community_reactions")
    op.drop_index(op.f("ix_community_posts_created_at"), table_name="community_posts")
    op.drop_index(op.f("ix_community_posts_user_id"), table_name="community_posts")
    op.drop_table("community_posts")
