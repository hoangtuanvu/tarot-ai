"""add email auth columns to users

Revision ID: f9a2c1b3d4e5
Revises: e1a2b3c4d5e6
Create Date: 2026-04-30 00:00:00.000000

"""

from alembic import op
import sqlalchemy as sa


revision = "f9a2c1b3d4e5"
down_revision = "e1a2b3c4d5e6"
branch_labels = None
depends_on = None


def upgrade() -> None:
    # Allow OAuth users to have no password.
    op.alter_column("users", "password_hash", existing_type=sa.String(), nullable=True)

    # Backfill auth_provider for existing rows based on the legacy sentinel
    # values written to password_hash by signin-google / signin-apple.
    op.add_column(
        "users",
        sa.Column(
            "auth_provider",
            sa.String(length=32),
            nullable=False,
            server_default="local",
        ),
    )
    op.add_column(
        "users",
        sa.Column(
            "email_verified",
            sa.Boolean(),
            nullable=False,
            server_default=sa.false(),
        ),
    )
    op.add_column(
        "users",
        sa.Column("email_verification_code", sa.String(length=16), nullable=True),
    )
    op.add_column(
        "users",
        sa.Column("email_verification_expires", sa.DateTime(), nullable=True),
    )

    # Existing OAuth users keep working: they already have password_hash set
    # to "google_oauth" or "apple_oauth"; mark them verified and tag the
    # provider so they can never be locked out by the new email-verified gate.
    op.execute(
        """
        UPDATE users
        SET auth_provider = 'google',
            email_verified = TRUE,
            password_hash = NULL
        WHERE password_hash = 'google_oauth'
        """
    )
    op.execute(
        """
        UPDATE users
        SET auth_provider = 'apple',
            email_verified = TRUE,
            password_hash = NULL
        WHERE password_hash = 'apple_oauth'
        """
    )

    # Drop server defaults now that backfill is complete; the application
    # is the source of truth for new rows.
    op.alter_column("users", "auth_provider", server_default=None)
    op.alter_column("users", "email_verified", server_default=None)


def downgrade() -> None:
    op.drop_column("users", "email_verification_expires")
    op.drop_column("users", "email_verification_code")
    op.drop_column("users", "email_verified")
    op.drop_column("users", "auth_provider")
    op.alter_column("users", "password_hash", existing_type=sa.String(), nullable=False)
