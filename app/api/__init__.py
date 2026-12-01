import csv
import io
from datetime import datetime, time, timedelta
from functools import wraps

from flask import Blueprint, abort, jsonify, request, session
from flask_login import current_user, login_required, login_user, logout_user
from flask_wtf.csrf import generate_csrf
from sqlalchemy import case, func, select, update
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import joinedload

from app.api import inputs
from app.api.inputs import InputError
from app.api.model import Config, Hotel, Notice, Service, User, db, local_now
from app.extensions import auth_limit

api = Blueprint('api', __name__)
ROLES = (0, 1, 2, 10)
NOTICE_TYPES = {0: '所有登录用户', 1: '工作人员和管理员', 2: '仅管理员'}
SERVICE_TYPES = {1: '清洁', 2: '医疗'}
SERVICE_STATES = {0: '待处理', 1: '已完成', 2: '已取消'}
CSV_HEADER = ['姓名', '身份证号', '手机号', '团号', '初始密码']


def roles_required(*roles):
    def decorate(view):
        @login_required
        @wraps(view)
        def allowed(*args, **kwargs):
            if current_user.role not in roles:
                abort(403)
            return view(*args, **kwargs)
        return allowed
    return decorate


admin_only = roles_required(10)
guest_only = roles_required(0)
cleaner_only = roles_required(1, 10)
medic_only = roles_required(2, 10)


def payload():
    data = request.get_json()
    if not isinstance(data, dict):
        raise InputError('请提供有效的表单数据')
    return data


def ok(message, **data):
    return jsonify(error=False, msg=message, **data)


def conflict(message):
    # 回滚也释放此前取得的行锁，避免写入部分完成的状态。
    db.session.rollback()
    return jsonify(error=True, msg=message), 409


def commit_account_change():
    try:
        db.session.commit()
    except IntegrityError as exc:
        db.session.rollback()
        code = getattr(exc.orig, 'sqlite_errorcode', None) or exc.orig.args[0]
        if code not in (1062, 1555, 2067):
            raise
        raise InputError('身份证号或账号已存在，请刷新后重试') from exc


def date_text(value, pattern='%Y-%m-%d %H:%M'):
    return value.strftime(pattern) if value else None


def room_info(room):
    return {'block': room.block, 'room': room.room} if room else None


def user_info(user):
    return {
        'id': user.id, 'name': user.name, 'id_card': user.id_card, 'phone': user.phone,
        'role': user.role, 'group_number': user.group_number, 'hotel': room_info(user.hotel),
        'checkin_time': date_text(user.checkin_at), 'created_at': date_text(user.created_at),
    }


def locked(model, identity):
    row = db.session.get(model, identity, populate_existing=True, with_for_update=True)
    if row is None:
        abort(404)
    return row


def create_guest(data, *, group=None, require_phone=True):
    return User(
        name=inputs.text(data.get('name'), '姓名', 50), id_card=inputs.id_card(data.get('id_card')),
        phone=inputs.phone(data.get('phone'), optional=not require_phone),
        group_number=group, password=inputs.password(data.get('password')), role=0,
    )


def checkin(user, room_id=None):
    if user.hotel_id is not None:
        return conflict('该住客已入住，不能重复办理')
    available = select(Hotel).filter_by(check=False, clean=True)
    if room_id is not None:
        available = available.where(Hotel.id == room_id)
    room = db.session.scalar(available.order_by(Hotel.id).limit(1).with_for_update())
    if room is None:
        return conflict('所选房间不可入住，请刷新房态' if room_id is not None else '暂无可入住房间')
    room.check = True
    user.hotel = room
    user.checkin_at = local_now()
    commit_account_change()
    return ok(f'入住成功：{room.block}栋{room.room}号', hotel=room_info(room), user=user_info(user))


def checkout(user):
    room = locked(Hotel, user.hotel_id)
    db.session.execute(update(Service).where(Service.hotel_id == room.id, Service.finish == 0)
                       .values(finish=2, completed_at=local_now()))
    room.check = False
    room.clean = False
    user.hotel = None
    user.checkin_at = None


def page(query):
    number = inputs.integer(request.args.get('page', '1'), '页码')
    size = inputs.integer(request.args.get('per_page', '50'), '每页条数', maximum=100)
    result = db.paginate(query, page=number, per_page=size, error_out=False)
    return result.items, {'page': number, 'per_page': size, 'pages': result.pages, 'total': result.total}


@api.get('/csrf')
def csrf_token():
    return jsonify(csrf_token=generate_csrf())


@api.post('/regist')
@auth_limit
def register():
    if current_user.is_authenticated:
        return conflict('请先退出当前账号再注册')
    ban = Config.query.filter_by(key='ban').first()
    if ban and ban.value:
        return jsonify(error=True, msg='当前未开放自助注册'), 403
    data = payload()
    user = create_guest(data)
    if data.get('password') != data.get('confirm_password'):
        raise InputError('两次输入的密码不一致')
    db.session.add(user)
    commit_account_change()
    login_user(user)
    return ok('注册成功', user=user_info(user))


@api.post('/login')
@auth_limit
def login():
    data = payload()
    account = inputs.text(data.get('id_card'), '身份证号或账号', 20)
    password = data.get('password')
    if not isinstance(password, str) or not 1 <= len(password) <= 256:
        raise InputError('请输入有效的密码')
    user = User.query.filter_by(id_card=account).first()
    if user is None or not user.check_password(password):
        return jsonify(error=True, msg='登录失败，请检查身份证号或账号和密码'), 401
    login_user(user)
    return ok('登录成功', user=user_info(user))


@api.post('/logout')
@login_required
def logout():
    logout_user()
    session.pop('csrf_token', None)
    return ok('已退出登录')


@api.post('/check_in')
@guest_only
def self_checkin():
    return checkin(locked(User, current_user.id))


@api.post('/check_out')
@guest_only
def self_checkout():
    user = locked(User, current_user.id)
    if user.hotel_id is None:
        return conflict('您还没有入住')
    checkout(user)
    db.session.commit()
    return ok('退房成功')


@api.post('/service')
@guest_only
def request_service():
    data = payload()
    content = inputs.text(data.get('content'), '服务内容', 120)
    service_type = inputs.choice(data.get('type'), '服务类型', SERVICE_TYPES)
    user = locked(User, current_user.id)
    if user.hotel_id is None:
        return conflict('请先办理入住再提交服务请求')
    room = locked(Hotel, user.hotel_id)
    db.session.add(Service(content=content, type=service_type, hotel=room, requester=user))
    db.session.commit()
    return ok('服务请求已提交')


def change_service(service_id, finish, expected_type=None):
    room_id = db.session.scalar(select(Service.hotel_id).where(Service.id == service_id))
    if room_id is None:
        abort(404)
    locked(Hotel, room_id)
    service = locked(Service, service_id)
    if current_user.role == 0 and service.requester_id != current_user.id:
        abort(404)
    if current_user.role in (1, 2) and service.type != current_user.role:
        abort(403)
    if expected_type is not None and service.type != expected_type:
        raise InputError(f'这不是{SERVICE_TYPES[expected_type]}服务')
    if service.finish != 0:
        return conflict('该服务已处理，请刷新列表')
    service.finish = finish
    service.completed_at = local_now()
    db.session.commit()
    return ok('服务已完成' if finish == 1 else '服务已取消')


@api.post('/finish_service/<int:service_id>')
@api.post('/cleaner/complete_service/<int:service_id>')
@cleaner_only
def finish_clean_service(service_id):
    return change_service(service_id, 1, 1)


@api.post('/finish_service_medical/<int:service_id>')
@medic_only
def finish_medical_service(service_id):
    return change_service(service_id, 1, 2)


@api.post('/service/cancel/<int:service_id>')
@roles_required(*ROLES)
def cancel_service(service_id):
    return change_service(service_id, 2)


@api.post('/changepw')
@login_required
def change_password():
    data = payload()
    old = data.get('old_password')
    new = inputs.password(data.get('new_password'))
    user = locked(User, current_user.id)
    if not isinstance(old, str) or not 1 <= len(old) <= 256 or not user.check_password(old):
        raise InputError('原密码错误')
    user.set_password(new)
    db.session.commit()
    return ok('密码已修改')


@api.get('/group/members')
@guest_only
def get_group_members():
    if current_user.group_number is None:
        return jsonify(members=[])
    users = User.query.options(joinedload(User.hotel)).filter_by(
        group_number=current_user.group_number, role=0).order_by(User.id).all()
    return jsonify(members=[{'id': user.id, 'name': user.name, 'hotel': room_info(user.hotel)} for user in users])


@api.post('/group/members')
@guest_only
@auth_limit
def add_group_member():
    actor = locked(User, current_user.id)
    if actor.group_number is None:
        abort(403)
    user = create_guest(payload(), group=actor.group_number)
    db.session.add(user)
    commit_account_change()
    return ok('团员已添加')


@api.post('/enter')
@admin_only
def import_users():
    upload = request.files.get('fileName')
    if not upload or not upload.filename.lower().endswith('.csv'):
        raise InputError('请上传 CSV 文件')
    try:
        reader = csv.reader(io.StringIO(upload.read().decode('utf-8-sig'), newline=''), strict=True)
        if next(reader, None) != CSV_HEADER:
            raise InputError('CSV 表头不正确，请使用页面提供的模板')
        accounts = set()
        users = []
        for fields in reader:
            if not fields:
                continue
            if len(users) >= 200:
                raise InputError('每次最多导入 200 名住客')
            try:
                if len(fields) != len(CSV_HEADER):
                    raise InputError('字段数量不正确')
                name, card, phone_number, group, password = fields
                user = create_guest({'name': name, 'id_card': card, 'phone': phone_number, 'password': password},
                                    group=inputs.integer(group.strip(), '团号', optional=True))
                if user.id_card in accounts:
                    raise InputError('身份证号重复')
                accounts.add(user.id_card)
                users.append(user)
            except InputError as exc:
                raise InputError(f'CSV 第 {reader.line_num} 行：{exc}') from exc
    except (csv.Error, UnicodeDecodeError) as exc:
        raise InputError('无法读取文件，请保存为 UTF-8 编码的 CSV') from exc
    if not users:
        raise InputError('CSV 未包含住客记录')
    db.session.add_all(users)
    commit_account_change()
    return ok(f'成功导入 {len(users)} 名住客')


@api.get('/user/info')
@login_required
def get_user_info():
    return jsonify(user=user_info(current_user))


@api.put('/user/profile')
@login_required
def update_profile():
    data = payload()
    name = inputs.text(data.get('name'), '姓名', 50)
    phone = inputs.phone(data.get('phone'))
    current_user.name = name
    current_user.phone = phone
    db.session.commit()
    return ok('资料已更新', user=user_info(current_user))


def service_query():
    return select(Service).options(joinedload(Service.hotel), joinedload(Service.requester)).order_by(
        Service.created_at.desc(), Service.id.desc())


def service_info(service):
    return {
        'id': service.id, 'content': service.content, 'type': service.type, 'finish': service.finish,
        'type_name': SERVICE_TYPES.get(service.type, '未知'),
        'status_name': SERVICE_STATES.get(service.finish, '未知'),
        'hotel': room_info(service.hotel), 'user_name': service.requester.name if service.requester else '未记录',
        'created_at': date_text(service.created_at), 'completed_at': date_text(service.completed_at),
    }


@api.get('/service/list')
@login_required
def get_service_list():
    service_type = {'clean': 1, 'medical': 2}.get(request.args.get('type'))
    if service_type is None:
        raise InputError('服务类型无效')
    if current_user.role not in (service_type, 10):
        abort(403)
    services = db.session.scalars(service_query().filter_by(type=service_type, finish=0))
    return jsonify(services=[service_info(service) for service in services])


@api.get('/service/history')
@login_required
def get_service_history():
    query = service_query()
    if current_user.role in (1, 2):
        query = query.filter_by(type=current_user.role)
    elif current_user.role == 0:
        query = query.filter_by(requester_id=current_user.id)
    elif current_user.role != 10:
        abort(403)
    return jsonify(services=[service_info(service) for service in db.session.scalars(query)])


@api.post('/admin/checkin')
@admin_only
def admin_checkin():
    data = payload()
    account = inputs.text(data.get('id_card'), '身份证号或账号', 20)
    room_id = inputs.integer(data.get('room_id'), '房间', optional=True)
    existing = db.session.scalar(select(User.id).where(User.id_card == account))
    if existing is not None:
        user = locked(User, existing)
        if user.role != 0:
            return conflict('该账号不是住客，不能办理入住')
    else:
        user = create_guest(data, group=inputs.integer(data.get('group_number'), '团号', optional=True),
                            require_phone=False)
        db.session.add(user)
        # 不在 SELECT 之前插入账号；失败时不会残留未入住的新账号。
        with db.session.no_autoflush:
            return checkin(user, room_id)
    return checkin(user, room_id)


@api.post('/admin/checkout')
@admin_only
def admin_checkout():
    user = locked(User, inputs.integer(payload().get('user_id'), '住客'))
    if user.hotel_id is None:
        return conflict('该用户未入住')
    checkout(user)
    db.session.commit()
    return ok('已办理退房')


@api.get('/cleaner/rooms')
@cleaner_only
def cleaner_rooms():
    rooms = db.session.scalars(select(Hotel).filter_by(check=False, clean=False).order_by(Hotel.block, Hotel.room))
    services = db.session.scalars(service_query().filter_by(type=1, finish=0))
    return jsonify(
        dirty_rooms=[{'id': room.id, **room_info(room)} for room in rooms],
        clean_services=[{**service_info(service), 'hotel_id': service.hotel_id, **room_info(service.hotel)}
                        for service in services if service.hotel],
    )


@api.post('/cleaner/complete/<int:room_id>')
@cleaner_only
def cleaner_complete(room_id):
    room = locked(Hotel, room_id)
    if room.check:
        return conflict('房间已经有人入住，请刷新房态')
    if not room.clean:
        room.clean = True
        db.session.commit()
    return ok(f'{room.block}栋{room.room}号已清洁完成')


@api.get('/admin/stats')
@admin_only
def admin_stats():
    start = datetime.combine(local_now().date(), time.min)
    end = start + timedelta(days=1)
    result = {name: 0 for name in ('total_rooms', 'occupied_rooms', 'available_rooms', 'dirty_rooms')}
    blocks = {}
    for block, count, occupied, available in db.session.execute(select(
        Hotel.block, func.count(), func.sum(case((Hotel.check.is_(True), 1), else_=0)),
        func.sum(case((Hotel.check.is_(False) & Hotel.clean.is_(True), 1), else_=0)),
    ).group_by(Hotel.block)):
        occupied, available = int(occupied), int(available)
        dirty = count - occupied - available
        result['total_rooms'] += count
        result['occupied_rooms'] += occupied
        result['available_rooms'] += available
        result['dirty_rooms'] += dirty
        blocks[block] = {'total': count, 'occupied': occupied, 'available': available, 'dirty': dirty,
                         'occupancy_rate': round(occupied / count * 100, 1)}
    result['blocks'] = blocks
    result['occupancy_rate'] = (round(result['occupied_rooms'] / result['total_rooms'] * 100, 1)
                                if result['total_rooms'] else 0)
    result['total_users'] = User.query.filter_by(role=0).count()
    counts = {(kind, status): count for kind, status, count in db.session.execute(
        select(Service.type, Service.finish, func.count()).group_by(Service.type, Service.finish))}
    for kind, prefix in ((1, 'clean'), (2, 'medical')):
        for status, suffix in ((0, 'pending'), (1, 'done'), (2, 'cancel')):
            result[f'{prefix}_{suffix}'] = counts.get((kind, status), 0)
    result['today_services'] = Service.query.filter(Service.created_at >= start, Service.created_at < end).count()
    result['today_completed'] = Service.query.filter_by(finish=1).filter(
        Service.completed_at >= start, Service.completed_at < end).count()
    return jsonify(stats=result)


@api.get('/admin/trend')
@admin_only
def admin_trend():
    today = local_now().date()
    first_day = today - timedelta(days=6)
    start = datetime.combine(first_day, time.min)
    end = datetime.combine(today + timedelta(days=1), time.min)
    days = [first_day + timedelta(days=offset) for offset in range(7)]

    def daily_counts(column, *conditions):
        day = func.date(column)
        counts = {str(key): count for key, count in db.session.execute(
            select(day, func.count()).where(column >= start, column < end, *conditions).group_by(day))}
        return [counts.get(value.isoformat(), 0) for value in days]

    return jsonify(trend={'labels': [day.strftime('%m-%d') for day in days],
                          'service_created': daily_counts(Service.created_at),
                          'service_completed': daily_counts(Service.completed_at, Service.finish == 1)})


@api.get('/admin/users')
@admin_only
def admin_list_users():
    query = select(User).options(joinedload(User.hotel)).order_by(User.id.desc())
    search = inputs.text(request.args.get('search'), '搜索内容', 80, optional=True)
    role = request.args.get('role')
    if search:
        query = query.where(db.or_(User.name.contains(search, autoescape=True),
                                   User.id_card.contains(search, autoescape=True),
                                   User.phone.contains(search, autoescape=True)))
    if role not in (None, ''):
        query = query.filter_by(role=inputs.choice(role, '角色', ROLES))
    users, pagination = page(query)
    return jsonify(users=[user_info(user) for user in users], pagination=pagination)


@api.post('/admin/users')
@admin_only
def admin_create_user():
    data = payload()
    group = inputs.integer(data.get('group_number'), '团号', optional=True)
    role = inputs.choice(data.get('role', 0), '角色', ROLES)
    if role == 0:
        user = create_guest(data, group=group, require_phone=False)
    else:
        user = User(name=inputs.text(data.get('name'), '姓名', 50),
                    id_card=inputs.text(data.get('id_card'), '登录账号', 20),
                    phone=inputs.phone(data.get('phone'), optional=True),
                    password=inputs.password(data.get('password')), role=role)
    db.session.add(user)
    commit_account_change()
    return ok('用户已添加', user=user_info(user))


@api.put('/admin/users/<int:user_id>')
@admin_only
def admin_update_user(user_id):
    data = payload()
    user = locked(User, user_id)
    if 'role' in data:
        role = inputs.choice(data['role'], '角色', ROLES)
        if user.id == current_user.id and role != 10:
            return conflict('不能修改当前登录管理员的角色')
        if user.hotel_id is not None and role != 0:
            return conflict('请先为该住客办理退房再修改角色')
        user.role = role
    if 'name' in data:
        user.name = inputs.text(data['name'], '姓名', 50)
    if 'phone' in data:
        user.phone = inputs.phone(data['phone'], optional=True)
    if 'group_number' in data:
        user.group_number = inputs.integer(data['group_number'], '团号', optional=True) if user.role == 0 else None
    elif user.role != 0:
        user.group_number = None
    db.session.commit()
    return ok('用户信息已更新')


@api.delete('/admin/users/<int:user_id>')
@admin_only
def admin_delete_user(user_id):
    user = locked(User, user_id)
    if user.id == current_user.id:
        return conflict('不能删除当前登录管理员')
    if user.hotel_id is not None:
        checkout(user)
    db.session.delete(user)
    db.session.commit()
    return ok('用户已删除')


@api.get('/admin/rooms')
@admin_only
def admin_list_rooms():
    query = select(Hotel).order_by(Hotel.block, Hotel.room, Hotel.id)
    block = inputs.text(request.args.get('block'), '楼栋', 20, optional=True)
    status = request.args.get('status')
    if block:
        query = query.filter_by(block=block)
    if status == 'occupied':
        query = query.filter_by(check=True)
    elif status == 'available':
        query = query.filter_by(check=False, clean=True)
    elif status == 'dirty':
        query = query.filter_by(check=False, clean=False)
    elif status:
        raise InputError('房间状态无效')
    rooms, pagination = page(query)
    occupants = {user.hotel_id: user for user in db.session.scalars(
        select(User).where(User.hotel_id.in_([room.id for room in rooms])))} if rooms else {}
    result = []
    for room in rooms:
        occupant = occupants.get(room.id)
        result.append({
            'id': room.id, **room_info(room), 'check': room.check, 'clean': room.clean,
            'status': '已入住' if room.check else ('空闲' if room.clean else '待清洁'),
            'occupant': {'id': occupant.id, 'name': occupant.name, 'id_card': occupant.id_card} if occupant else None,
        })
    return jsonify(rooms=result, pagination=pagination)


@api.put('/admin/rooms/<int:room_id>')
@admin_only
def admin_update_room(room_id):
    data = payload()
    if set(data) != {'clean'} or type(data['clean']) is not bool:
        raise InputError('只能调整空房清洁状态，入住和退房请通过办理入口')
    room = locked(Hotel, room_id)
    if room.check:
        return conflict('房间已入住，不能修改清洁状态')
    room.clean = data['clean']
    db.session.commit()
    return ok('房间状态已更新')


def notice_info(notice):
    return {'id': notice.id, 'title': notice.title, 'content': notice.content, 'type': notice.type,
            'type_name': NOTICE_TYPES.get(notice.type, '未知'), 'time': date_text(notice.time)}


def notices_query():
    return select(Notice).order_by(Notice.time.desc(), Notice.id.desc())


@api.get('/notices')
@login_required
def get_notices():
    query = notices_query()
    if current_user.role != 10:
        query = query.where(Notice.type.in_((0, 1) if current_user.role in (1, 2) else (0,)))
    return jsonify(notices=[notice_info(notice) for notice in db.session.scalars(query)])


@api.get('/admin/notices')
@admin_only
def admin_list_notices():
    return jsonify(notices=[notice_info(notice) for notice in db.session.scalars(notices_query())])


def save_notice(notice, data):
    notice.title = inputs.text(data.get('title', notice.title), '公告标题', 30)
    notice.content = inputs.text(data.get('content', notice.content), '公告内容', 320)
    notice.type = inputs.choice(data.get('type', notice.type), '公告范围', NOTICE_TYPES)
    db.session.add(notice)
    db.session.commit()


@api.post('/admin/notices')
@admin_only
def admin_create_notice():
    save_notice(Notice(type=0), payload())
    return ok('公告已发布')


@api.put('/admin/notices/<int:notice_id>')
@admin_only
def admin_update_notice(notice_id):
    save_notice(locked(Notice, notice_id), payload())
    return ok('公告已更新')


@api.delete('/admin/notices/<int:notice_id>')
@admin_only
def admin_delete_notice(notice_id):
    db.session.delete(locked(Notice, notice_id))
    db.session.commit()
    return ok('公告已删除')


@api.get('/admin/settings')
@admin_only
def admin_get_settings():
    ban = Config.query.filter_by(key='ban').first()
    return jsonify(registration_enabled=not (ban and ban.value))


@api.put('/admin/settings')
@admin_only
def admin_update_settings():
    enabled = payload().get('registration_enabled')
    if type(enabled) is not bool:
        raise InputError('注册状态无效')
    ban = db.session.scalar(select(Config).filter_by(key='ban').with_for_update())
    if ban is None:
        ban = Config(key='ban')
        db.session.add(ban)
    ban.value = int(not enabled)
    db.session.commit()
    return ok('已更新自助注册设置', registration_enabled=enabled)
