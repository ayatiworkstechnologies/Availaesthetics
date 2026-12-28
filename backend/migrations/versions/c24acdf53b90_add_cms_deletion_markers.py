"""Keep publication snapshots when retiring CMS articles and treatments."""

from alembic import op
import sqlalchemy as sa

revision = "c24acdf53b90"
down_revision = "b53e194c2d07"
branch_labels = None
depends_on = None


def upgrade():
    for table in ("blog_posts", "treatments"):
        op.add_column(table, sa.Column("deleted_at", sa.DateTime(), nullable=True))
        op.create_index(f"ix_{table}_deleted_at", table, ["deleted_at"])


def downgrade():
    for table in ("blog_posts", "treatments"):
        op.drop_index(f"ix_{table}_deleted_at", table_name=table)
        op.drop_column(table, "deleted_at")
