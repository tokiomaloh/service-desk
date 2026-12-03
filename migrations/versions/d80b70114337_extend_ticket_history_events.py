"""extend ticket history events

Revision ID: d80b70114337
Revises: 69a1c49311be
"""

from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = "d80b70114337"
down_revision: Union[str, None] = "69a1c49311be"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column(
        "ticket_history",
        sa.Column(
            "event_type",
            sa.String(),
            nullable=False,
            server_default="STATUS_CHANGED",
        ),
    )

    op.alter_column(
        "ticket_history",
        "event_type",
        server_default=None,
    )

    op.add_column(
        "ticket_history",
        sa.Column("old_assignee_id", sa.Integer(), nullable=True),
    )

    op.add_column(
        "ticket_history",
        sa.Column("new_assignee_id", sa.Integer(), nullable=True),
    )

    op.create_foreign_key(
        "fk_ticket_history_old_assignee_id_users",
        "ticket_history",
        "users",
        ["old_assignee_id"],
        ["id"],
    )

    op.create_foreign_key(
        "fk_ticket_history_new_assignee_id_users",
        "ticket_history",
        "users",
        ["new_assignee_id"],
        ["id"],
    )


def downgrade() -> None:
    op.drop_constraint(
        "fk_ticket_history_new_assignee_id_users",
        "ticket_history",
        type_="foreignkey",
    )

    op.drop_constraint(
        "fk_ticket_history_old_assignee_id_users",
        "ticket_history",
        type_="foreignkey",
    )

    op.drop_column("ticket_history", "new_assignee_id")
    op.drop_column("ticket_history", "old_assignee_id")
    op.drop_column("ticket_history", "event_type")
