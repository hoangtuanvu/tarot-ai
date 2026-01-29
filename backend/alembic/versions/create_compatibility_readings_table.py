"""create compatibility readings table

Revision ID: c8d9f2e3a4b5
Revises: f32618f8da7d
Create Date: 2026-01-28 10:00:00.000000

"""
from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

# revision identifiers, used by Alembic.
revision = 'c8d9f2e3a4b5'
down_revision = 'a3bd199dd535'
branch_labels = None
depends_on = None


def upgrade() -> None:
    # Create compatibility_readings table
    op.create_table(
        'compatibility_readings',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('user_id', sa.Integer(), nullable=False),
        
        # Partner information
        sa.Column('relationship_type', sa.String(length=20), nullable=False),
        sa.Column('their_birth_date', sa.Date(), nullable=False),
        sa.Column('their_life_path_number', sa.Integer(), nullable=False),
        
        # Compatibility data
        sa.Column('compatibility_score', sa.Integer(), nullable=False),
        sa.Column('your_life_path_number', sa.Integer(), nullable=False),
        
        # AI-generated insights (4 sections)
        sa.Column('energy_explanation', sa.Text(), nullable=True),
        sa.Column('core_strength', sa.Text(), nullable=True),
        sa.Column('growth_area', sa.Text(), nullable=True),
        sa.Column('personal_message', sa.Text(), nullable=True),
        
        # Metadata
        sa.Column('created_at', sa.DateTime(), server_default=sa.text('now()'), nullable=False),
        sa.Column('updated_at', sa.DateTime(), server_default=sa.text('now()'), nullable=False),
        
        # Cache key for deduplication
        sa.Column('cache_key', sa.String(length=100), nullable=True),
        
        sa.PrimaryKeyConstraint('id')
    )
    
    # Create indexes
    op.create_index('idx_compatibility_user_id', 'compatibility_readings', ['user_id'])
    op.create_index('idx_compatibility_cache_key', 'compatibility_readings', ['cache_key'], unique=True)
    op.create_index('idx_compatibility_created_at', 'compatibility_readings', ['created_at'])


def downgrade() -> None:
    op.drop_index('idx_compatibility_created_at', table_name='compatibility_readings')
    op.drop_index('idx_compatibility_cache_key', table_name='compatibility_readings')
    op.drop_index('idx_compatibility_user_id', table_name='compatibility_readings')
    op.drop_table('compatibility_readings')
