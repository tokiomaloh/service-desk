"""Create reference data, comments, history and notifications.

Revision ID: 69a1c49311be
Revises: 2a3480ad8457
"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa

revision: str = "69a1c49311be"
down_revision: Union[str, None] = "2a3480ad8457"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        "categories",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("name", sa.String(100), nullable=False, unique=True),
        sa.Column("description", sa.String(500), nullable=True),
        sa.Column("is_active", sa.Boolean(), nullable=False, server_default=sa.true()),
    )
    op.create_index("ix_categories_id", "categories", ["id"])

    op.create_table(
        "priorities",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("name", sa.String(30), nullable=False, unique=True),
    )
    op.create_index("ix_priorities_id", "priorities", ["id"])

    op.create_table(
        "roles",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("name", sa.String(30), nullable=False, unique=True),
        sa.Column("permissions", sa.String(), nullable=True),
    )
    op.create_index("ix_roles_id", "roles", ["id"])

    op.create_table(
        "statuses",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("name", sa.String(30), nullable=False, unique=True),
    )
    op.create_index("ix_statuses_id", "statuses", ["id"])

    # IDs are deliberately stable: existing application authorization uses these values.
    op.execute("""
        INSERT INTO roles (id, name) VALUES
        (1, 'ADMIN'), (2, 'AGENT'), (3, 'REQUESTER')
    """)
    op.execute("""
        INSERT INTO statuses (id, name) VALUES
        (1, 'NEW'), (2, 'IN_PROGRESS'), (3, 'PENDING'),
        (4, 'RESOLVED'), (5, 'CLOSED'), (6, 'CANCELLED')
    """)
    op.execute("""
        INSERT INTO priorities (id, name) VALUES
        (1, 'LOW'), (2, 'MEDIUM'), (3, 'HIGH'), (4, 'CRITICAL')
    """)
    op.execute("""
        INSERT INTO categories (id, name, description) VALUES
        (1, 'SOFTWARE', 'Программное обеспечение'),
        (2, 'HARDWARE', 'Оборудование'),
        (3, 'NETWORK', 'Сеть и подключение')
    """)

    op.create_table(
        "notifications",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("user_id", sa.Integer(), nullable=False),
        sa.Column("message", sa.String(1000), nullable=False),
        sa.Column("is_read", sa.Boolean(), nullable=False, server_default=sa.false()),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.ForeignKeyConstraint(["user_id"], ["users.id"], name="fk_notifications_user_id_users"),
    )
    op.create_index("ix_notifications_id", "notifications", ["id"])

    op.create_table(
        "comments",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("ticket_id", sa.Integer(), nullable=False),
        sa.Column("user_id", sa.Integer(), nullable=False),
        sa.Column("text", sa.String(5000), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.ForeignKeyConstraint(["ticket_id"], ["tickets.id"], name="fk_comments_ticket_id_tickets"),
        sa.ForeignKeyConstraint(["user_id"], ["users.id"], name="fk_comments_user_id_users"),
    )
    op.create_index("ix_comments_id", "comments", ["id"])

    op.create_table(
        "ticket_history",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("ticket_id", sa.Integer(), nullable=False),
        sa.Column("user_id", sa.Integer(), nullable=False),
        sa.Column("old_status", sa.String(30), nullable=True),
        sa.Column("new_status", sa.String(30), nullable=False),
        sa.Column("changed_at", sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.ForeignKeyConstraint(["ticket_id"], ["tickets.id"], name="fk_ticket_history_ticket_id_tickets"),
        sa.ForeignKeyConstraint(["user_id"], ["users.id"], name="fk_ticket_history_user_id_users"),
    )
    op.create_index("ix_ticket_history_id", "ticket_history", ["id"])

    op.add_column("tickets", sa.Column("assignee_id", sa.Integer(), nullable=True))
    op.add_column("tickets", sa.Column("category_id", sa.Integer(), nullable=True))
    op.add_column("tickets", sa.Column("priority_id", sa.Integer(), nullable=True))
    op.add_column("tickets", sa.Column("updated_at", sa.DateTime(timezone=True), nullable=True))

    op.create_foreign_key("fk_tickets_priority_id_priorities", "tickets", "priorities", ["priority_id"], ["id"])
    op.create_foreign_key("fk_tickets_category_id_categories", "tickets", "categories", ["category_id"], ["id"])
    op.create_foreign_key("fk_tickets_status_id_statuses", "tickets", "statuses", ["status_id"], ["id"])
    op.create_foreign_key("fk_tickets_assignee_id_users", "tickets", "users", ["assignee_id"], ["id"])
    op.create_foreign_key("fk_users_role_id_roles", "users", "roles", ["role_id"], ["id"])


def downgrade() -> None:
    op.drop_constraint("fk_users_role_id_roles", "users", type_="foreignkey")
    op.drop_constraint("fk_tickets_assignee_id_users", "tickets", type_="foreignkey")
    op.drop_constraint("fk_tickets_status_id_statuses", "tickets", type_="foreignkey")
    op.drop_constraint("fk_tickets_category_id_categories", "tickets", type_="foreignkey")
    op.drop_constraint("fk_tickets_priority_id_priorities", "tickets", type_="foreignkey")

    op.drop_column("tickets", "updated_at")
    op.drop_column("tickets", "priority_id")
    op.drop_column("tickets", "category_id")
    op.drop_column("tickets", "assignee_id")

    op.drop_index("ix_ticket_history_id", table_name="ticket_history")
    op.drop_table("ticket_history")
    op.drop_index("ix_comments_id", table_name="comments")
    op.drop_table("comments")
    op.drop_index("ix_notifications_id", table_name="notifications")
    op.drop_table("notifications")

    op.drop_index("ix_statuses_id", table_name="statuses")
    op.drop_table("statuses")
    op.drop_index("ix_roles_id", table_name="roles")
    op.drop_table("roles")
    op.drop_index("ix_priorities_id", table_name="priorities")
    op.drop_table("priorities")
    op.drop_index("ix_categories_id", table_name="categories")
    op.drop_table("categories")
