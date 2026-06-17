# coding=utf-8
from flask import Blueprint, request, abort, redirect, url_for, flash, jsonify
from flask_login import login_user, login_required, logout_user, current_user
from app.api.model import User, Hotel, Service, Notice, Config, db
import csv
import re

api = Blueprint('api', __name__)

def allowed_file(filename):
    return '.' in filename and filename.rsplit('.', 1)[1] in ['csv']

def user_info(user):
    return {
        'id': user.id,
        'name': user.name,
        'id_card': user.id_card,
        'phone': user.phone,
        'role': user.role,
        'group_number': user.group_number,
        'hotel': {'block': user.hotel.block, 'room': user.hotel.room} if user.hotel else None,
        'checkin_time': user.hotel.created_at.strftime('%Y-%m-%d %H:%M') if user.hotel else None
    }

def validate_id_card(id_card):
    pattern = r'^[1-9]\d{5}(18|19|20)\d{2}(0[1-9]|1[0-2])(0[1-9]|[12]\d|3[01])\d{3}[\dXx]$'
    return re.match(pattern, id_card) is not None

def validate_phone(phone):
    pattern = r'^1[3-9]\d{9}$'
    return re.match(pattern, phone) is not None

def validate_password(password):
    if len(password) < 6:
        return False
    if not re.search(r'[a-zA-Z]', password):
        return False
    if not re.search(r'\d', password):
        return False
    return True

@api.route('/regist', methods=['POST'])
def registBusiness():
    data = request.get_json(silent=True)
    if data:
        id_card = data.get('id_card')
        name = data.get('name')
        password = data.get('password')
        group_number = data.get('group_number')
        phone = data.get('phone')
        confirm_password = data.get('confirm_password')
    else:
        id_card = request.form.get('id_card')
        name = request.form.get('name')
        password = request.form.get('password')
        group_number = request.form.get('group_number')
        phone = request.form.get('phone')
        confirm_password = request.form.get('confirm_password')

    ban = Config.query.filter_by(key='ban').first()
    if ban and ban.value:
        if data:
            return jsonify(error=True, msg='注册失败！已禁止注册')
        flash('注册失败！已禁止注册')
        return redirect(url_for('apple.regist'))

    if not id_card or not name or not password or not phone:
        if data:
            return jsonify(error=True, msg='姓名、身份证号、手机号、密码为必填项')
        flash('姓名、身份证号、手机号、密码为必填项')
        return redirect(url_for('apple.regist'))

    # if not validate_id_card(id_card):
    #     if data:
    #         return jsonify(error=True, msg='身份证号格式不正确')
    #     flash('身份证号格式不正确')
    #     return redirect(url_for('apple.regist'))

    # if not validate_phone(phone):
    #     if data:
    #         return jsonify(error=True, msg='手机号格式不正确')
    #     flash('手机号格式不正确')
    #     return redirect(url_for('apple.regist'))

    # if not validate_password(password):
    #     if data:
    #         return jsonify(error=True, msg='密码至少6位，且包含字母和数字')
    #     flash('密码至少6位，且包含字母和数字')
    #     return redirect(url_for('apple.regist'))

    if confirm_password and password != confirm_password:
        if data:
            return jsonify(error=True, msg='两次输入的密码不一致')
        flash('两次输入的密码不一致')
        return redirect(url_for('apple.regist'))

    nowUser = User.query.filter_by(id_card=id_card).first()
    if nowUser:
        if data:
            return jsonify(error=True, msg='注册失败！帐号已存在')
        flash('注册失败！帐号已存在')
        return redirect(url_for('apple.regist'))

    user = User(name=name, id_card=id_card, password=password, group_number=int(group_number) if group_number else None, phone=phone)
    db.session.add(user)
    db.session.commit()
    login_user(user)

    if data:
        return jsonify(error=False, msg='注册成功', user=user_info(user))
    return redirect(url_for('apple.index'))

@api.route('/login', methods=['POST'])
def loginBusiness():
    data = request.get_json(silent=True)
    if data:
        id_card = data.get('id_card')
        password = data.get('password')
    else:
        id_card = request.form.get('id_card')
        password = request.form.get('password')

    if not id_card or not password:
        if data:
            return jsonify(error=True, msg='请输入身份证号和密码')
        flash('请输入身份证号和密码')
        return redirect(url_for('apple.login'))

    nowUser = User.query.filter_by(id_card=id_card).first()
    if nowUser and nowUser.check_password(password):
        login_user(nowUser)
        if data:
            return jsonify(error=False, msg='登录成功', user=user_info(current_user))
        if current_user.role == 10:
            return redirect(url_for('admin.index'))
        return redirect(url_for('apple.index'))

    if data:
        return jsonify(error=True, msg='登录失败，请检查身份证号和密码')
    flash('登录失败，请检查身份证号和密码！')
    return redirect(url_for('apple.login'))

@api.route('/logout', methods=['GET'])
@login_required
def logout():
    logout_user()
    return redirect(url_for('apple.login'))

@api.route('/check_in', methods=['POST'])
@login_required
def check_in():
    if current_user.hotel:
        return jsonify(error=True, msg='您已经入住了')
    hotel = Hotel.query.filter_by(check=False, clean=True).first()
    if hotel:
        hotel.check = True
        current_user.hotel = hotel
        db.session.commit()
        return jsonify(error=False, msg='入住成功', hotel={'block': hotel.block, 'room': hotel.room})
    return jsonify(error=True, msg='暂时没有空房了，请稍后再试')

@api.route('/check_out', methods=['POST'])
@login_required
def check_out():
    if not current_user.hotel:
        return jsonify(error=True, msg='您还没有入住')
    hotel = current_user.hotel
    from datetime import datetime
    Service.query.filter_by(hotel_id=hotel.id, finish=0).update({
        'finish': 2,
        'completed_at': datetime.now()
    })
    hotel.check = False
    hotel.clean = False
    current_user.hotel = None
    db.session.commit()
    return jsonify(error=False, msg='退房成功')

@api.route('/service', methods=['POST'])
@login_required
def service():
    if request.is_json:
        data = request.get_json()
        type_val = str(data.get('type', ''))
        content = data.get('content')
    else:
        type_val = request.form.get('type')
        content = request.form.get('content')

    if not current_user.hotel:
        return jsonify(error=True, msg='您还没有入住，无法提交服务')

    if not content:
        return jsonify(error=True, msg='服务内容不能为空')

    if type_val not in ['1', '2']:
        return jsonify(error=True, msg='服务类型无效')

    service = Service(content=content, type=int(type_val), hotel=current_user.hotel)
    if type_val == '1':
        current_user.hotel.clean = False
    db.session.add(service)
    db.session.commit()
    return jsonify(error=False, msg='发布成功！请耐心等候')

@api.route('/changepw', methods=['POST'])
@login_required
def changepw():
    data = request.get_json(silent=True)
    if data:
        old_password = data.get('old_password')
        new_password = data.get('new_password')
    else:
        old_password = request.form.get('old_password')
        new_password = request.form.get('new_password')

    if not old_password or not new_password:
        if data:
            return jsonify(error=True, msg='请输入原始密码和新密码')
        flash('请输入原始密码和新密码')
        return redirect(url_for('apple.changepw'))

    if not validate_password(new_password):
        if data:
            return jsonify(error=True, msg='新密码至少6位，且包含字母和数字')
        flash('新密码至少6位，且包含字母和数字')
        return redirect(url_for('apple.changepw'))

    if current_user.check_password(old_password):
        current_user.set_password(new_password)
        db.session.commit()
        if data:
            return jsonify(error=False, msg='修改密码成功')
        flash('修改密码成功！', 'success')
    else:
        if data:
            return jsonify(error=True, msg='修改密码失败！原始密码错误')
        flash('修改密码失败！原始密码错误！！', 'error')

    return redirect(url_for('apple.changepw'))

@api.route('/enter', methods=['POST'])
@login_required
def enter():
    if current_user.role != 10:
        return jsonify(error=True, msg='权限不足'), 403

    file = request.files.get('fileName')
    if not file or not allowed_file(file.filename):
        return jsonify(error=True, msg='请上传CSV文件')

    try:
        content = file.read().decode('utf-8')
        lines = content.strip().split('\n')
        users = []
        existing_ids = set()

        for i, line in enumerate(lines):
            if i == 0:
                continue

            fields = line.strip().split(',')
            if len(fields) < 4:
                return jsonify(error=True, msg=f'第{i+1}行字段不足')

            name = fields[0].strip()
            id_card = fields[1].strip()
            phone = fields[2].strip()
            group_number = fields[3].strip()

            if id_card in existing_ids:
                return jsonify(error=True, msg=f'第{i+1}行：身份证号重复')
            existing_ids.add(id_card)

            if User.query.filter_by(id_card=id_card).first():
                return jsonify(error=True, msg=f'第{i+1}行：身份证号已存在')

            user = User(
                name=name,
                id_card=id_card,
                phone=phone,
                group_number=group_number,
                role=0
            )
            user.set_password(id_card[-6:])
            users.append(user)

        db.session.add_all(users)
        db.session.commit()
        return jsonify(error=False, msg=f'成功导入{len(users)}条记录')

    except Exception as e:
        db.session.rollback()
        return jsonify(error=True, msg=f'导入失败：{str(e)}')

@api.route('/finish_service/<int:service_id>', methods=['POST'])
@login_required
def finish_service(service_id):
    if current_user.role not in [1, 10]:
        return jsonify(error=True, msg='权限不足')

    service = Service.query.get_or_404(service_id)
    service.finish = 1
    from datetime import datetime
    service.completed_at = datetime.now()

    if service.type == 1:
        hotel = Hotel.query.get(service.hotel_id)
        if hotel:
            hotel.clean = True

    db.session.commit()
    return jsonify(error=False, msg='服务已完成')

@api.route('/finish_service_medical/<int:service_id>', methods=['POST'])
@login_required
def finish_service_medical(service_id):
    if current_user.role not in [2, 10]:
        return jsonify(error=True, msg='权限不足')

    service = Service.query.get_or_404(service_id)
    if service.type != 2:
        return jsonify(error=True, msg='非医疗服务')

    service.finish = 1
    from datetime import datetime
    service.completed_at = datetime.now()

    db.session.commit()
    return jsonify(error=False, msg='医疗服务已完成')

@api.route('/notices', methods=['GET'])
@login_required
def get_notices():
    if current_user.role == 0:
        notices = Notice.query.filter(Notice.type.in_([0])).order_by(Notice.time.desc()).all()
    elif current_user.role == 10:
        notices = Notice.query.order_by(Notice.time.desc()).all()
    else:
        notices = Notice.query.filter(Notice.type.in_([0, 1])).order_by(Notice.time.desc()).all()
    return jsonify(notices=[{
        'id': n.id,
        'title': n.title,
        'content': n.content,
        'time': n.time.strftime('%Y-%m-%d %H:%M') if n.time else ''
    } for n in notices])

@api.route('/service/list', methods=['GET'])
@login_required
def get_service_list():
    service_type = request.args.get('type')
    if service_type == 'clean':
        services = db.session.query(Service, Hotel).join(Hotel, Service.hotel_id == Hotel.id).filter(Service.type == 1, Service.finish == 0).all()
    elif service_type == 'medical':
        services = db.session.query(Service, Hotel).join(Hotel, Service.hotel_id == Hotel.id).filter(Service.type == 2, Service.finish == 0).all()
    else:
        services = []

    result = []
    for service, hotel in services:
        user = User.query.filter_by(hotel_id=hotel.id).first()
        result.append({
            'id': service.id,
            'content': service.content,
            'type': service.type,
            'finish': service.finish,
            'hotel': {'block': hotel.block, 'room': hotel.room},
            'user_name': user.name if user else '未知'
        })

    return jsonify(services=result)

@api.route('/group/members', methods=['GET'])
@login_required
def get_group_members():
    users = User.query.filter_by(group_number=current_user.group_number).all()
    return jsonify(members=[{
        'id': u.id,
        'name': u.name,
        'id_card': u.id_card,
        'phone': u.phone,
        'hotel': {'block': u.hotel.block, 'room': u.hotel.room} if u.hotel else None
    } for u in users])

@api.route('/user/info', methods=['GET'])
@login_required
def get_user_info():
    return jsonify(user=user_info(current_user))

@api.route('/user/profile', methods=['PUT'])
@login_required
def update_profile():
    data = request.get_json()
    name = data.get('name', '').strip()
    phone = data.get('phone', '').strip()

    if not name:
        return jsonify(error=True, msg='姓名不能为空')
    if not phone or not validate_phone(phone):
        return jsonify(error=True, msg='手机号格式不正确')

    current_user.name = name
    current_user.phone = phone
    db.session.commit()
    return jsonify(error=False, msg='资料更新成功', user=user_info(current_user))

@api.route('/service/history', methods=['GET'])
@login_required
def get_service_history():
    if current_user.role == 10:
        services = db.session.query(Service, Hotel, User).join(
            Hotel, Service.hotel_id == Hotel.id
        ).outerjoin(
            User, User.hotel_id == Hotel.id
        ).order_by(Service.created_at.desc()).all()
    elif current_user.role in [1, 2]:
        type_filter = 1 if current_user.role == 1 else 2
        services = db.session.query(Service, Hotel, User).join(
            Hotel, Service.hotel_id == Hotel.id
        ).outerjoin(
            User, User.hotel_id == Hotel.id
        ).filter(Service.type == type_filter).order_by(Service.created_at.desc()).all()
    else:
        services = db.session.query(Service, Hotel, User).join(
            Hotel, Service.hotel_id == Hotel.id
        ).outerjoin(
            User, User.hotel_id == Hotel.id
        ).filter(Hotel.id == current_user.hotel_id).order_by(Service.created_at.desc()).all() if current_user.hotel_id else []

    status_map = {0: '待处理', 1: '已完成', 2: '已取消'}
    type_map = {1: '清洁', 2: '医疗'}
    result = []
    for service, hotel, user in services:
        result.append({
            'id': service.id,
            'content': service.content,
            'type': service.type,
            'type_name': type_map.get(service.type, '未知'),
            'finish': service.finish,
            'status_name': status_map.get(service.finish, '未知'),
            'hotel': {'block': hotel.block, 'room': hotel.room},
            'user_name': user.name if user else '未知',
            'created_at': service.created_at.strftime('%Y-%m-%d %H:%M') if service.created_at else '',
            'completed_at': service.completed_at.strftime('%Y-%m-%d %H:%M') if service.completed_at else ''
        })
    return jsonify(services=result)

@api.route('/service/cancel/<int:service_id>', methods=['POST'])
@login_required
def cancel_service(service_id):
    service = Service.query.get_or_404(service_id)
    if current_user.role == 0:
        if not current_user.hotel or service.hotel_id != current_user.hotel_id:
            return jsonify(error=True, msg='无权操作')
    elif current_user.role not in [1, 2, 10]:
        return jsonify(error=True, msg='权限不足')
    if service.finish != 0:
        return jsonify(error=True, msg='该服务已处理，无法取消')
    service.finish = 2
    db.session.commit()
    return jsonify(error=False, msg='服务已取消')

@api.route('/admin/users', methods=['POST'])
@login_required
def admin_create_user():
    if current_user.role != 10:
        return jsonify(error=True, msg='权限不足'), 403

    data = request.get_json()
    name = data.get('name', '').strip()
    id_card = data.get('id_card', '').strip()
    phone = data.get('phone', '').strip()
    password = data.get('password', '')
    role = int(data.get('role', 0))
    group_number = data.get('group_number')

    if not name or not id_card or not password:
        return jsonify(error=True, msg='姓名、身份证号、密码为必填项')

    if User.query.filter_by(id_card=id_card).first():
        return jsonify(error=True, msg='身份证号已存在')

    user = User(
        name=name, id_card=id_card, password=password, phone=phone, role=role,
        group_number=int(group_number) if group_number else None
    )
    db.session.add(user)
    db.session.commit()
    return jsonify(error=False, msg='用户添加成功', user={
        'id': user.id, 'name': user.name, 'id_card': user.id_card,
        'phone': user.phone, 'role': user.role, 'group_number': user.group_number
    })

@api.route('/admin/checkin', methods=['POST'])
@login_required
def admin_checkin():
    if current_user.role != 10:
        return jsonify(error=True, msg='权限不足'), 403

    data = request.get_json()
    id_card = data.get('id_card', '').strip()

    if not id_card:
        return jsonify(error=True, msg='请输入身份证号')

    user = User.query.filter_by(id_card=id_card).first()
    if not user:
        name = data.get('name', '').strip() or id_card
        phone = data.get('phone', '').strip() or ''
        group_number = data.get('group_number')
        user = User(
            name=name, id_card=id_card, phone=phone,
            group_number=int(group_number) if group_number else None
        )
        user.set_password(id_card[-6:])
        db.session.add(user)
        db.session.flush()

    if user.hotel:
        return jsonify(error=True, msg=f'用户 {user.name} 已入住 {user.hotel.block}栋{user.hotel.room}号，不能重复入住')

    hotel = Hotel.query.filter_by(check=False, clean=True).first()
    if not hotel:
        return jsonify(error=True, msg='暂时没有空房了')

    hotel.check = True
    user.hotel = hotel
    db.session.commit()
    return jsonify(error=False, msg=f'入住成功：{hotel.block}栋{hotel.room}号', user={
        'id': user.id, 'name': user.name, 'id_card': user.id_card,
        'hotel': {'block': hotel.block, 'room': hotel.room}
    })

@api.route('/admin/checkout', methods=['POST'])
@login_required
def admin_checkout():
    if current_user.role != 10:
        return jsonify(error=True, msg='权限不足'), 403

    data = request.get_json()
    user_id = data.get('user_id')

    if not user_id:
        return jsonify(error=True, msg='缺少用户ID')

    user = User.query.get_or_404(user_id)
    if not user.hotel:
        return jsonify(error=True, msg=f'用户 {user.name} 未入住')

    from datetime import datetime
    hotel = user.hotel
    Service.query.filter_by(hotel_id=hotel.id, finish=0).update({
        'finish': 2, 'completed_at': datetime.now()
    })
    hotel.check = False
    hotel.clean = False
    user.hotel = None
    db.session.commit()
    return jsonify(error=False, msg=f'{user.name} 退房成功')

@api.route('/cleaner/rooms', methods=['GET'])
@login_required
def cleaner_rooms():
    if current_user.role not in [1, 10]:
        return jsonify(error=True, msg='权限不足'), 403

    dirty_rooms = Hotel.query.filter_by(check=False, clean=False).all()
    dirty_result = []
    for r in dirty_rooms:
        occupant = User.query.filter_by(hotel_id=r.id).first()
        dirty_result.append({
            'id': r.id, 'block': r.block, 'room': r.room,
            'occupant': occupant.name if occupant else None
        })

    clean_services = db.session.query(Service, Hotel).join(
        Hotel, Service.hotel_id == Hotel.id
    ).filter(Service.type == 1, Service.finish == 0).all()

    service_result = []
    for service, hotel in clean_services:
        user = User.query.filter_by(hotel_id=hotel.id).first()
        service_result.append({
            'id': service.id, 'content': service.content,
            'hotel_id': hotel.id, 'block': hotel.block, 'room': hotel.room,
            'user_name': user.name if user else '未知',
            'created_at': service.created_at.strftime('%m-%d %H:%M') if service.created_at else ''
        })

    return jsonify(dirty_rooms=dirty_result, clean_services=service_result)

@api.route('/cleaner/complete/<int:room_id>', methods=['POST'])
@login_required
def cleaner_complete(room_id):
    if current_user.role not in [1, 10]:
        return jsonify(error=True, msg='权限不足'), 403

    from datetime import datetime
    room = Hotel.query.get_or_404(room_id)
    Service.query.filter_by(hotel_id=room.id, type=1, finish=0).update({
        'finish': 1, 'completed_at': datetime.now()
    })
    room.clean = True
    db.session.commit()
    return jsonify(error=False, msg=f'{room.block}栋{room.room}号已清洁完成')

@api.route('/cleaner/complete_service/<int:service_id>', methods=['POST'])
@login_required
def cleaner_complete_service(service_id):
    if current_user.role not in [1, 10]:
        return jsonify(error=True, msg='权限不足'), 403

    from datetime import datetime
    service = Service.query.get_or_404(service_id)
    if service.type != 1:
        return jsonify(error=True, msg='非清洁服务')
    service.finish = 1
    service.completed_at = datetime.now()
    if service.hotel:
        service.hotel.clean = True
    db.session.commit()
    return jsonify(error=False, msg='清洁服务已完成')

@api.route('/admin/stats', methods=['GET'])
@login_required
def admin_stats():
    if current_user.role != 10:
        return jsonify(error=True, msg='权限不足'), 403

    from datetime import datetime, timedelta
    today = datetime.now().date()

    total_users = User.query.filter_by(role=0).count()
    total_rooms = Hotel.query.count()
    occupied_rooms = Hotel.query.filter_by(check=True).count()
    dirty_rooms = Hotel.query.filter_by(check=False, clean=False).count()
    available_rooms = Hotel.query.filter_by(check=False, clean=True).count()

    clean_pending = Service.query.filter_by(type=1, finish=0).count()
    medical_pending = Service.query.filter_by(type=2, finish=0).count()
    clean_done = Service.query.filter_by(type=1, finish=1).count()
    medical_done = Service.query.filter_by(type=2, finish=1).count()
    clean_cancel = Service.query.filter_by(type=1, finish=2).count()
    medical_cancel = Service.query.filter_by(type=2, finish=2).count()

    today_services = Service.query.filter(Service.created_at >= datetime.combine(today, datetime.min.time())).count()
    today_completed = Service.query.filter(
        Service.finish == 1,
        Service.completed_at >= datetime.combine(today, datetime.min.time())
    ).count()

    blocks = {}
    for block_name in ['A', 'B', 'C']:
        b_total = Hotel.query.filter_by(block=block_name).count()
        b_occupied = Hotel.query.filter_by(block=block_name, check=True).count()
        b_dirty = Hotel.query.filter_by(block=block_name, check=False, clean=False).count()
        b_available = Hotel.query.filter_by(block=block_name, check=False, clean=True).count()
        blocks[block_name] = {
            'total': b_total, 'occupied': b_occupied,
            'dirty': b_dirty, 'available': b_available,
            'occupancy_rate': round(b_occupied / b_total * 100, 1) if b_total > 0 else 0
        }

    return jsonify(stats={
        'total_users': total_users,
        'total_rooms': total_rooms,
        'occupied_rooms': occupied_rooms,
        'dirty_rooms': dirty_rooms,
        'available_rooms': available_rooms,
        'occupancy_rate': round(occupied_rooms / total_rooms * 100, 1) if total_rooms > 0 else 0,
        'clean_pending': clean_pending,
        'medical_pending': medical_pending,
        'clean_done': clean_done,
        'medical_done': medical_done,
        'clean_cancel': clean_cancel,
        'medical_cancel': medical_cancel,
        'today_services': today_services,
        'today_completed': today_completed,
        'blocks': blocks
    })

@api.route('/admin/trend', methods=['GET'])
@login_required
def admin_trend():
    if current_user.role != 10:
        return jsonify(error=True, msg='权限不足'), 403

    from datetime import datetime, timedelta
    today = datetime.now().date()
    days = []
    for i in range(6, -1, -1):
        d = today - timedelta(days=i)
        days.append(d)

    labels = [d.strftime('%m-%d') for d in days]
    service_created = []
    service_completed = []

    for d in days:
        day_start = datetime.combine(d, datetime.min.time())
        day_end = datetime.combine(d + timedelta(days=1), datetime.min.time())

        sc = Service.query.filter(Service.created_at >= day_start, Service.created_at < day_end).count()
        service_created.append(sc)

        sk = Service.query.filter(Service.finish == 1, Service.completed_at >= day_start, Service.completed_at < day_end).count()
        service_completed.append(sk)

    return jsonify(trend={
        'labels': labels,
        'service_created': service_created,
        'service_completed': service_completed
    })

@api.route('/admin/users', methods=['GET'])
@login_required
def admin_list_users():
    if current_user.role != 10:
        return jsonify(error=True, msg='权限不足'), 403

    search = request.args.get('search', '').strip()
    role_filter = request.args.get('role')

    query = User.query
    if search:
        query = query.filter(
            db.or_(User.name.like(f'%{search}%'), User.id_card.like(f'%{search}%'), User.phone.like(f'%{search}%'))
        )
    if role_filter is not None and role_filter != '':
        query = query.filter_by(role=int(role_filter))

    users = query.order_by(User.id.desc()).all()
    return jsonify(users=[{
        'id': u.id,
        'name': u.name,
        'id_card': u.id_card,
        'phone': u.phone,
        'role': u.role,
        'group_number': u.group_number,
        'hotel': {'block': u.hotel.block, 'room': u.hotel.room} if u.hotel else None,
        'created_at': u.created_at.strftime('%Y-%m-%d %H:%M') if u.created_at else ''
    } for u in users])

@api.route('/admin/users/<int:user_id>', methods=['PUT'])
@login_required
def admin_update_user(user_id):
    if current_user.role != 10:
        return jsonify(error=True, msg='权限不足'), 403

    user = User.query.get_or_404(user_id)
    data = request.get_json()

    if 'name' in data:
        user.name = data['name']
    if 'phone' in data:
        user.phone = data['phone']
    if 'role' in data:
        user.role = int(data['role'])
    if 'group_number' in data:
        user.group_number = int(data['group_number']) if data['group_number'] else None

    db.session.commit()
    return jsonify(error=False, msg='用户信息已更新')

@api.route('/admin/users/<int:user_id>', methods=['DELETE'])
@login_required
def admin_delete_user(user_id):
    if current_user.role != 10:
        return jsonify(error=True, msg='权限不足'), 403

    user = User.query.get_or_404(user_id)
    if user.id == current_user.id:
        return jsonify(error=True, msg='不能删除自己')

    if user.hotel:
        user.hotel.check = False
        user.hotel.clean = False
        user.hotel = None

    db.session.delete(user)
    db.session.commit()
    return jsonify(error=False, msg='用户已删除')

@api.route('/admin/rooms', methods=['GET'])
@login_required
def admin_list_rooms():
    if current_user.role != 10:
        return jsonify(error=True, msg='权限不足'), 403

    block_filter = request.args.get('block')
    status_filter = request.args.get('status')

    query = Hotel.query
    if block_filter:
        query = query.filter_by(block=block_filter)
    if status_filter == 'occupied':
        query = query.filter_by(check=True)
    elif status_filter == 'available':
        query = query.filter_by(check=False, clean=True)
    elif status_filter == 'dirty':
        query = query.filter_by(check=False, clean=False)

    rooms = query.order_by(Hotel.block, Hotel.room).all()
    result = []
    for r in rooms:
        occupant = User.query.filter_by(hotel_id=r.id).first()
        result.append({
            'id': r.id,
            'block': r.block,
            'room': r.room,
            'check': r.check,
            'clean': r.clean,
            'status': '已入住' if r.check else ('待清洁' if not r.clean else '空闲'),
            'occupant': {'id': occupant.id, 'name': occupant.name, 'id_card': occupant.id_card} if occupant else None
        })
    return jsonify(rooms=result)

@api.route('/admin/rooms/<int:room_id>', methods=['PUT'])
@login_required
def admin_update_room(room_id):
    if current_user.role != 10:
        return jsonify(error=True, msg='权限不足'), 403

    room = Hotel.query.get_or_404(room_id)
    data = request.get_json()

    if 'clean' in data:
        room.clean = data['clean']
    if 'check' in data:
        room.check = data['check']
        if not data['check']:
            user = User.query.filter_by(hotel_id=room.id).first()
            if user:
                user.hotel = None

    db.session.commit()
    return jsonify(error=False, msg='房间状态已更新')

@api.route('/admin/notices', methods=['GET'])
@login_required
def admin_list_notices():
    if current_user.role != 10:
        return jsonify(error=True, msg='权限不足'), 403

    notices = Notice.query.order_by(Notice.time.desc()).all()
    type_map = {0: '客人可见', 1: '工作人员可见', 2: '仅管理员'}
    return jsonify(notices=[{
        'id': n.id,
        'title': n.title,
        'content': n.content,
        'type': n.type,
        'type_name': type_map.get(n.type, '未知'),
        'time': n.time.strftime('%Y-%m-%d %H:%M') if n.time else ''
    } for n in notices])

@api.route('/admin/notices', methods=['POST'])
@login_required
def admin_create_notice():
    if current_user.role != 10:
        return jsonify(error=True, msg='权限不足'), 403

    data = request.get_json()
    title = data.get('title', '').strip()
    content = data.get('content', '').strip()
    notice_type = data.get('type', 0)

    if not title or not content:
        return jsonify(error=True, msg='标题和内容不能为空')

    notice = Notice(title=title, content=content, type=int(notice_type))
    db.session.add(notice)
    db.session.commit()
    return jsonify(error=False, msg='公告发布成功')

@api.route('/admin/notices/<int:notice_id>', methods=['PUT'])
@login_required
def admin_update_notice(notice_id):
    if current_user.role != 10:
        return jsonify(error=True, msg='权限不足'), 403

    notice = Notice.query.get_or_404(notice_id)
    data = request.get_json()

    if 'title' in data:
        notice.title = data['title']
    if 'content' in data:
        notice.content = data['content']
    if 'type' in data:
        notice.type = int(data['type'])

    db.session.commit()
    return jsonify(error=False, msg='公告已更新')

@api.route('/admin/notices/<int:notice_id>', methods=['DELETE'])
@login_required
def admin_delete_notice(notice_id):
    if current_user.role != 10:
        return jsonify(error=True, msg='权限不足'), 403

    notice = Notice.query.get_or_404(notice_id)
    db.session.delete(notice)
    db.session.commit()
    return jsonify(error=False, msg='公告已删除')
