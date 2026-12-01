# coding=utf-8
from flask_sqlalchemy import SQLAlchemy
from flask_login import UserMixin
from werkzeug.security import generate_password_hash, check_password_hash
from datetime import datetime
from zoneinfo import ZoneInfo

db = SQLAlchemy()

SHANGHAI = ZoneInfo('Asia/Shanghai')


def local_now():
    """返回数据库 DATETIME 使用的上海本地时间。"""
    return datetime.now(SHANGHAI).replace(tzinfo=None)


class User(db.Model, UserMixin):

    __tablename__ = 'user'
    __table_args__ = (db.Index('uq_user_hotel_id', 'hotel_id', unique=True),)
    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(50))
    id_card = db.Column(db.String(20), unique=True)
    phone = db.Column(db.String(20))
    password = db.Column(db.String(256))
    group_number = db.Column(db.Integer)
    role = db.Column(db.Integer, default=0)
    hotel_id = db.Column(db.Integer, db.ForeignKey('hotel.id'))
    hotel = db.relationship('Hotel', backref=db.backref('user', lazy='dynamic'))
    checkin_at = db.Column(db.DateTime, nullable=True)
    created_at = db.Column(db.DateTime, default=local_now)

    def __str__(self):
        return '用户<id:%s, 姓名:%s>' % (self.id, self.name)

    def __init__(self, name=None, id_card=None, password=None, group_number=None, phone=None, role=0):
        self.name = name
        self.id_card = id_card
        self.set_password(password)
        self.group_number = group_number
        self.phone = phone
        self.role = role

    def set_password(self, password):
        if password:
            self.password = generate_password_hash(password)
        else:
            self.password = None

    def check_password(self, password):
        if not self.password:
            return False
        return check_password_hash(self.password, password)

class Hotel(db.Model):

    __tablename__ = 'hotel'
    __table_args__ = (db.Index('ix_hotel_availability', 'check', 'clean', 'id'),)
    id = db.Column(db.Integer, primary_key=True)
    block = db.Column(db.String(20))
    room = db.Column(db.Integer)
    check = db.Column(db.Boolean)
    clean = db.Column(db.Boolean)
    created_at = db.Column(db.DateTime, default=local_now)
    updated_at = db.Column(db.DateTime, default=local_now, onupdate=local_now)

    def __str__(self):
        return '房间<%s-%s>' % (self.block, self.room)

    def __init__(self, block=None, room=None, check=False, clean=True):
        self.block = block
        self.room = room
        self.check = check
        self.clean = clean

class Service(db.Model):

    __tablename__ = 'service'
    id = db.Column(db.Integer, primary_key=True)
    content = db.Column(db.String(120))
    type = db.Column(db.Integer)
    hotel_id = db.Column(db.Integer, db.ForeignKey('hotel.id'))
    hotel = db.relationship('Hotel', backref=db.backref('service', lazy='dynamic'))
    requester_id = db.Column(db.Integer, db.ForeignKey('user.id', ondelete='SET NULL'), index=True)
    requester = db.relationship('User')
    finish = db.Column(db.Integer, default=0)
    created_at = db.Column(db.DateTime, default=local_now)
    completed_at = db.Column(db.DateTime, nullable=True)

    def __str__(self):
        return '服务<%s-%s:%s>' % (self.hotel.block, self.hotel.room, self.content)

    def __init__(self, content=None, type=0, hotel=None, requester=None):
        self.content = content
        self.type = type
        self.hotel = hotel
        self.requester = requester

class Notice(db.Model):

    __tablename__ = 'notice'
    id = db.Column(db.Integer, primary_key=True)
    title = db.Column(db.String(30))
    content = db.Column(db.String(320))
    time = db.Column(db.DateTime, default=local_now)
    type = db.Column(db.Integer)

    def __str__(self):
        return '公告<%s>' % (self.title)

    def __init__(self, title=None, content=None, type=None):
        self.title = title
        self.content = content
        self.type = type

class Config(db.Model):

    __tablename__ = 'config'
    id = db.Column(db.Integer, primary_key=True)
    key = db.Column(db.String(30))
    value = db.Column(db.Integer)

    def __str__(self):
        return '%s:%s' % (self.key, self.value)

    def __init__(self, key=None, value=None):
        self.key = key
        self.value = value
