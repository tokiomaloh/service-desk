from logging.config import fileConfig
from sqlalchemy import engine_from_config
from sqlalchemy import pool
from alembic import context

# 1. СНАЧАЛА добавляем путь к папке backend, чтобы Python нашел пакет app
import sys
import os
sys.path.append(os.path.abspath(os.path.join(os.path.dirname(__file__), '..', 'backend')))

# 2. ТОЛЬКО ПОТОМ импортируем наши модели
from app.database import Base
from app.models.user import User
from app.models.ticket import Ticket
from app.models.role import Role
from app.models.status import Status
from app.models.priority import Priority
from app.models.category import Category
from app.models.comment import Comment
from app.models.ticket_history import TicketHistory
from app.models.notification import Notification

# 3. Настраиваем метаданные
target_metadata = Base.metadata

# Получаем доступ к конфигу
config = context.config

# Настраиваем логирование
if config.config_file_name is not None:
    fileConfig(config.config_file_name)

def run_migrations_offline() -> None:
    """Run migrations in 'offline' mode."""
    url = config.get_main_option("sqlalchemy.url")
    context.configure(
        url=url,
        target_metadata=target_metadata,
        literal_binds=True,
        dialect_opts={"paramstyle": "named"},
    )

    with context.begin_transaction():
        context.run_migrations()


def run_migrations_online() -> None:
    """Run migrations in 'online' mode."""
    connectable = engine_from_config(
        config.get_section(config.config_ini_section, {}),
        prefix="sqlalchemy.",
        poolclass=pool.NullPool,
    )

    with connectable.connect() as connection:
        context.configure(
            connection=connection, target_metadata=target_metadata
        )

        with context.begin_transaction():
            context.run_migrations()


if context.is_offline_mode():
    run_migrations_offline()
else:
    run_migrations_online()