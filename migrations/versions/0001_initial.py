"""初始表结构与基础数据（楼栋房间、注册开关）。"""
from alembic import op
import sqlalchemy as sa

revision = '0001'
down_revision = None
branch_labels = None
depends_on = None

ROOM_LAYOUT = [
    ('A', [*range(102, 117), *range(201, 217), *range(301, 325)]),
    ('B', [*range(101, 122), *range(201, 222), *range(301, 322)]),
    ('C', [*range(101, 122), *range(201, 222), *range(301, 322)]),
]


def upgrade():
    op.create_table(
        'config',
        sa.Column('id', sa.Integer(), primary_key=True, autoincrement=True),
        sa.Column('key', sa.String(30)),
        sa.Column('value', sa.Integer()),
    )
    op.create_table(
        'hotel',
        sa.Column('id', sa.Integer(), primary_key=True, autoincrement=True),
        sa.Column('block', sa.String(20)),
        sa.Column('room', sa.Integer()),
        sa.Column('check', sa.Boolean()),
        sa.Column('clean', sa.Boolean()),
        sa.Column('created_at', sa.DateTime(), server_default=sa.text('CURRENT_TIMESTAMP')),
        sa.Column('updated_at', sa.DateTime(), server_default=sa.text('CURRENT_TIMESTAMP')),
    )
    op.create_table(
        'notice',
        sa.Column('id', sa.Integer(), primary_key=True, autoincrement=True),
        sa.Column('title', sa.String(30)),
        sa.Column('content', sa.String(320)),
        sa.Column('time', sa.DateTime()),
        sa.Column('type', sa.Integer()),
    )
    op.create_table(
        'service',
        sa.Column('id', sa.Integer(), primary_key=True, autoincrement=True),
        sa.Column('content', sa.String(120)),
        sa.Column('type', sa.Integer()),
        sa.Column('hotel_id', sa.Integer(), sa.ForeignKey('hotel.id', name='fk_service_hotel')),
        sa.Column('finish', sa.Integer(), server_default=sa.text('0')),
        sa.Column('created_at', sa.DateTime(), server_default=sa.text('CURRENT_TIMESTAMP')),
        sa.Column('completed_at', sa.DateTime(), nullable=True),
    )
    op.create_index('ix_service_hotel_id', 'service', ['hotel_id'])
    op.create_table(
        'user',
        sa.Column('id', sa.Integer(), primary_key=True, autoincrement=True),
        sa.Column('name', sa.String(50)),
        sa.Column('id_card', sa.String(20)),
        sa.Column('phone', sa.String(20)),
        sa.Column('password', sa.String(256)),
        sa.Column('group_number', sa.Integer()),
        sa.Column('role', sa.Integer()),
        sa.Column('hotel_id', sa.Integer(), sa.ForeignKey('hotel.id', name='fk_user_hotel')),
        sa.Column('created_at', sa.DateTime(), server_default=sa.text('CURRENT_TIMESTAMP')),
    )
    op.create_unique_constraint('uq_user_id_card', 'user', ['id_card'])
    op.create_index('ix_user_hotel_id', 'user', ['hotel_id'])

    op.bulk_insert(sa.table('config', sa.column('id', sa.Integer), sa.column('key', sa.String),
                           sa.column('value', sa.Integer)),
                   [{'id': 1, 'key': 'ban', 'value': 0}])
    op.bulk_insert(sa.table('hotel', sa.column('id', sa.Integer), sa.column('block', sa.String),
                           sa.column('room', sa.Integer), sa.column('check', sa.Boolean),
                           sa.column('clean', sa.Boolean)),
                   [{'block': block, 'room': room, 'check': False, 'clean': True}
                    for block, rooms in ROOM_LAYOUT for room in rooms])


def downgrade():
    op.drop_table('user')
    op.drop_table('service')
    op.drop_table('notice')
    op.drop_table('hotel')
    op.drop_table('config')
