"""入住时间、服务请求人、单房单人约束与房态索引。"""
from alembic import op
import sqlalchemy as sa

revision = '0002'
down_revision = '0001'
branch_labels = None
depends_on = None


def upgrade():
    op.add_column('user', sa.Column('checkin_at', sa.DateTime(), nullable=True))
    op.create_unique_constraint('uq_user_hotel_id', 'user', ['hotel_id'])
    op.add_column('service', sa.Column('requester_id', sa.Integer(), nullable=True))
    op.create_foreign_key('fk_service_requester', 'service', 'user', ['requester_id'], ['id'],
                          ondelete='SET NULL')
    op.create_index('ix_hotel_availability', 'hotel', ['check', 'clean', 'id'])


def downgrade():
    op.drop_index('ix_hotel_availability', table_name='hotel')
    op.drop_constraint('fk_service_requester', 'service', type_='foreignkey')
    op.drop_column('service', 'requester_id')
    op.drop_constraint('uq_user_hotel_id', 'user', type_='unique')
    op.drop_column('user', 'checkin_at')
