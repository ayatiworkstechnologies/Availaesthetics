"""Add global treatment master and publication snapshots."""
from alembic import op
import sqlalchemy as sa

revision = "a329bd841a06"
down_revision = "28c41e7ab921"
branch_labels = None
depends_on = None


def upgrade():
    op.create_table(
        "treatments",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("slug", sa.String(150), nullable=False, unique=True),
        sa.Column("subcategory_id", sa.Integer(), sa.ForeignKey("treatment_categories.id"), nullable=False),
        sa.Column("published_subcategory_id", sa.Integer(), sa.ForeignKey("treatment_categories.id")),
        sa.Column("status", sa.String(20), nullable=False),
        sa.Column("version", sa.Integer(), nullable=False),
        sa.Column("published_version", sa.Integer()),
        sa.Column("draft_content", sa.JSON(), nullable=False),
        sa.Column("published_content", sa.JSON(none_as_null=True)),
        sa.Column("created_by", sa.Integer(), sa.ForeignKey("admin_users.id"), nullable=False),
        sa.Column("updated_by", sa.Integer(), sa.ForeignKey("admin_users.id"), nullable=False),
        sa.Column("published_by", sa.Integer(), sa.ForeignKey("admin_users.id")),
        sa.Column("created_at", sa.DateTime(), server_default=sa.func.now(), nullable=False),
        sa.Column("updated_at", sa.DateTime(), server_default=sa.func.now(), nullable=False),
        sa.Column("published_at", sa.DateTime()),
    )
    for field in ("subcategory_id", "published_subcategory_id", "status"):
        op.create_index(f"ix_treatments_{field}", "treatments", [field])


def downgrade():
    op.drop_table("treatments")
