"""Add treatment category master."""
from alembic import op
import sqlalchemy as sa

revision = "28c41e7ab921"
down_revision = "776a2f641b70"
branch_labels = None
depends_on = None


def upgrade():
    op.create_table(
        "treatment_categories",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("name", sa.String(150), nullable=False),
        sa.Column("name_key", sa.String(450), nullable=False),
        sa.Column("slug", sa.String(150), nullable=False, unique=True),
        sa.Column("parent_id", sa.Integer(), sa.ForeignKey("treatment_categories.id")),
        sa.Column("parent_key", sa.Integer(), nullable=False),
        sa.Column("description", sa.String(2000)),
        sa.Column("display_order", sa.Integer(), nullable=False),
        sa.Column("is_active", sa.Boolean(), nullable=False),
        sa.Column("created_by", sa.Integer(), sa.ForeignKey("admin_users.id"), nullable=False),
        sa.Column("updated_by", sa.Integer(), sa.ForeignKey("admin_users.id"), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
    )
    op.create_index("uq_treatment_category_sibling_name", "treatment_categories",
                    ["parent_key", "name_key"], unique=True)


def downgrade():
    op.drop_table("treatment_categories")
