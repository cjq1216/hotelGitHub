"""Alembic 程序化入口：应用启动时自动升级到最新版本（Flyway migrate-on-start 等价）。"""
from pathlib import Path

from alembic import command
from alembic.config import Config
from sqlalchemy import create_engine, pool, text

LOCK_NAME = 'hotel_db_migrate'
ROOT = Path(__file__).resolve().parent.parent


def alembic_config():
    config = Config(str(ROOT / 'alembic.ini'))
    config.set_main_option('script_location', str(ROOT / 'migrations'))
    return config


def upgrade_to_head(database_uri):
    """在 MySQL 咨询锁保护下执行迁移，避免多进程同时升级；其余方言直接执行。

    必须用 engine.begin()：Alembic 对 alembic_version 的写入要随块提交，
    MySQL DDL 本身隐式提交，若只 connect 会在退出时回滚版本标记导致重跑。
    """
    config = alembic_config()
    engine = create_engine(database_uri, poolclass=pool.NullPool)
    try:
        with engine.begin() as connection:
            if connection.dialect.name == 'mysql':
                if connection.execute(text(f'SELECT GET_LOCK("{LOCK_NAME}", 60)')).scalar() != 1:
                    raise RuntimeError('等待数据库迁移锁超时，请检查是否有其他实例正在迁移')
                try:
                    config.attributes['connection'] = connection
                    command.upgrade(config, 'head')
                finally:
                    connection.execute(text(f'SELECT RELEASE_LOCK("{LOCK_NAME}")'))
            else:
                config.attributes['connection'] = connection
                command.upgrade(config, 'head')
    finally:
        engine.dispose()
