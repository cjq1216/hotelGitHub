# Phase 2: 业务逻辑补全与数据模型优化 - 详细计划

## 目标
补全缺失的业务逻辑，优化数据模型，修复业务流程缺陷。

---

## 任务 2.1: 数据模型优化

### 任务 2.1.1: 添加入住/退房时间字段

**当前状态**: Hotel 和 User 模型没有时间戳字段。

**修复方案**:

```python
# app/api/model.py
from datetime import datetime

class Hotel(db.Model):
    # ... 现有字段
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

class User(db.Model):
    # ... 现有字段
    checkin_time = db.Column(db.DateTime, nullable=True)
    checkout_time = db.Column(db.DateTime, nullable=True)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
```

**涉及文件**: `app/api/model.py`

---

### 任务 2.1.2: 添加 Service 时间字段

**修复方案**:

```python
# app/api/model.py
class Service(db.Model):
    # ... 现有字段
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    completed_at = db.Column(db.DateTime, nullable=True)
```

**涉及文件**: `app/api/model.py`

---

### 任务 2.1.3: 优化外键级联

**修复方案**:

```python
# app/api/model.py
class User(db.Model):
    hotel_id = db.Column(db.Integer, db.ForeignKey('hotel.id', ondelete='SET NULL'), nullable=True)

class Service(db.Model):
    hotel_id = db.Column(db.Integer, db.ForeignKey('hotel.id', ondelete='CASCADE'), nullable=False)
```

**涉及文件**: `app/api/model.py`

---

### 任务 2.1.4: 添加数据库索引

**修复方案**:

```python
# app/api/model.py
class User(db.Model):
    # ... 现有字段
    __table_args__ = (
        db.Index('idx_user_id_card', 'id_card'),
        db.Index('idx_user_role', 'role'),
        db.Index('idx_user_hotel', 'hotel_id'),
    )

class Hotel(db.Model):
    __table_args__ = (
        db.Index('idx_hotel_check_clean', 'check', 'clean'),
        db.Index('idx_hotel_block', 'block'),
    )

class Service(db.Model):
    __table_args__ = (
        db.Index('idx_service_hotel', 'hotel_id'),
        db.Index('idx_service_finish', 'finish'),
    )
```

**涉及文件**: `app/api/model.py`

---

## 任务 2.2: 退房流程修复

### 任务 2.2.1: 退房标记房间待清洁

**当前状态**:
```python
# app/api/__init__.py:66-74
def check_out():
    current_user.hotel.check = False
    current_user.hotel = None
    db.session.commit()
```

**问题**: 退房后 `hotel.clean` 仍为 `True`，下一个用户可直接入住未清洁房间。

**修复方案**:

```python
# app/api/__init__.py
@api.route('/check_out', methods=['POST'])
@login_required
def check_out():
    if not current_user.hotel:
        return jsonify({'error': True, 'msg': '您还没有入住'})
    
    # 标记房间为待清洁
    current_user.hotel.check = False
    current_user.hotel.clean = False  # 新增：标记待清洁
    current_user.hotel.updated_at = datetime.utcnow()  # 更新时间
    
    # 记录退房时间
    current_user.checkout_time = datetime.utcnow()
    current_user.hotel = None
    
    db.session.commit()
    return jsonify({'error': False, 'msg': '退房成功'})
```

**涉及文件**: `app/api/__init__.py`

---

### 任务 2.2.2: 清理未完成服务

**修复方案**:

```python
# app/api/__init__.py
@api.route('/check_out', methods=['POST'])
@login_required
def check_out():
    if not current_user.hotel:
        return jsonify({'error': True, 'msg': '您还没有入住'})
    
    hotel = current_user.hotel
    
    # 关闭该房间所有未完成服务
    Service.query.filter_by(
        hotel_id=hotel.id, 
        finish=False
    ).update({
        'finish': True,
        'completed_at': datetime.utcnow()
    })
    
    # 标记房间为待清洁
    hotel.check = False
    hotel.clean = False
    hotel.updated_at = datetime.utcnow()
    
    # 记录退房时间
    current_user.checkout_time = datetime.utcnow()
    current_user.hotel = None
    
    db.session.commit()
    return jsonify({'error': False, 'msg': '退房成功'})
```

**涉及文件**: `app/api/__init__.py`

---

### 任务 2.2.3: 记录退房时间

已在 2.2.1 和 2.2.2 中实现。

---

## 任务 2.3: 服务完成 API

### 任务 2.3.1: 实现 `finish_service` 路由

**当前状态**: 模板中引用 `finish_service` 和 `finish_service_medical`，但 API 路由不存在。

**修复方案**:

```python
# app/api/__init__.py
@api.route('/finish_service/<int:service_id>', methods=['POST'])
@login_required
def finish_service(service_id):
    service = Service.query.get_or_404(service_id)
    
    # 标记服务完成
    service.finish = True
    service.completed_at = datetime.utcnow()
    
    # 如果是清洁服务，恢复房间状态
    if service.type == 1:  # 清洁类型
        hotel = Hotel.query.get(service.hotel_id)
        if hotel:
            hotel.clean = True
            hotel.updated_at = datetime.utcnow()
    
    db.session.commit()
    return jsonify({'error': False, 'msg': '服务已完成'})
```

**涉及文件**: `app/api/__init__.py`

---

### 任务 2.3.2: 实现 `finish_service_medical` 路由

**修复方案**:

```python
# app/api/__init__.py
@api.route('/finish_service_medical/<int:service_id>', methods=['POST'])
@login_required
def finish_service_medical(service_id):
    service = Service.query.get_or_404(service_id)
    
    # 验证是医疗服务
    if service.type != 2:
        return jsonify({'error': True, 'msg': '非医疗服务'}), 400
    
    # 标记服务完成
    service.finish = True
    service.completed_at = datetime.utcnow()
    
    db.session.commit()
    return jsonify({'error': False, 'msg': '医疗服务已完成'})
```

**涉及文件**: `app/api/__init__.py`

---

### 任务 2.3.3: 清洁完成后恢复房间状态

已在 2.3.1 中实现。

---

## 任务 2.4: 入住流程优化

### 任务 2.4.1: 添加房间分配锁

**当前状态**: 并发请求可能分配同一房间给两个用户（竞态条件）。

**修复方案**:

```python
# app/api/__init__.py
from sqlalchemy import select, update

@api.route('/check_in', methods=['POST'])
@login_required
def check_in():
    if current_user.hotel:
        return jsonify({'error': True, 'msg': '您已经入住了'})
    
    # 使用 SELECT ... FOR UPDATE 防止竞态条件
    hotel = db.session.execute(
        select(Hotel)
        .filter_by(check=False, clean=True)
        .with_for_update()
        .limit(1)
    ).scalar_one_or_none()
    
    if not hotel:
        return jsonify({'error': True, 'msg': '暂时没有空房了，请稍后再试'})
    
    # 分配房间
    hotel.check = True
    hotel.updated_at = datetime.utcnow()
    current_user.hotel = hotel
    current_user.checkin_time = datetime.utcnow()
    
    db.session.commit()
    return jsonify({'error': False, 'msg': '入住成功，您的房间是{}栋{}号房'.format(hotel.block, hotel.room)})
```

**涉及文件**: `app/api/__init__.py`

---

### 任务 2.4.2: 验证用户已入住才能提交服务

**当前状态**:
```python
# app/api/__init__.py:76-86
def service():
    # 未检查 current_user.hotel 是否为 None
    hotel = current_user.hotel
    hotel.clean = False  # 如果 hotel 为 None 会报错
```

**修复方案**:

```python
# app/api/__init__.py
@api.route('/service', methods=['POST'])
@login_required
def service():
    # 验证用户已入住
    if not current_user.hotel:
        return jsonify({'error': True, 'msg': '您还没有入住，无法提交服务'})
    
    content = request.form.get('content')
    type_val = request.form.get('type')
    
    if not content:
        return jsonify({'error': True, 'msg': '服务内容不能为空'})
    
    if type_val not in ['1', '2']:
        return jsonify({'error': True, 'msg': '服务类型无效'})
    
    service = Service(content=content, type=type_val, hotel=current_user.hotel)
    
    # 清洁服务需要标记房间为待清洁
    if type_val == '1':
        current_user.hotel.clean = False
    
    db.session.add(service)
    db.session.commit()
    return jsonify({'error': False, 'msg': '发布成功！请耐心等候'})
```

**涉及文件**: `app/api/__init__.py`

---

### 任务 2.4.3: 添加房间搜索筛选

**修复方案**:

```python
# app/api/__init__.py
@api.route('/rooms', methods=['GET'])
@login_required
def get_rooms():
    block = request.args.get('block')  # 楼栋筛选
    status = request.args.get('status')  # 状态筛选: available/occupied
    
    query = Hotel.query
    
    if block:
        query = query.filter_by(block=block)
    
    if status == 'available':
        query = query.filter_by(check=False, clean=True)
    elif status == 'occupied':
        query = query.filter_by(check=True)
    
    rooms = query.all()
    
    return jsonify({
        'rooms': [{
            'id': r.id,
            'block': r.block,
            'room': r.room,
            'check': r.check,
            'clean': r.clean
        } for r in rooms]
    })
```

**涉及文件**: `app/api/__init__.py`

---

## 任务 2.5: 注册验证增强

### 任务 2.5.1: 身份证格式验证

**修复方案**:

```python
# app/api/__init__.py
import re

def validate_id_card(id_card):
    """验证18位身份证号"""
    pattern = r'^[1-9]\d{5}(18|19|20)\d{2}(0[1-9]|1[0-2])(0[1-9]|[12]\d|3[01])\d{3}[\dXx]$'
    return re.match(pattern, id_card) is not None

@api.route('/regist', methods=['POST'])
def regist():
    id_card = request.form.get('id_card', '')
    
    if not validate_id_card(id_card):
        return jsonify({'error': True, 'msg': '身份证号格式不正确'})
    
    # ... 其余逻辑
```

**涉及文件**: `app/api/__init__.py`

---

### 任务 2.5.2: 手机号格式验证

**修复方案**:

```python
# app/api/__init__.py
def validate_phone(phone):
    """验证11位手机号"""
    pattern = r'^1[3-9]\d{9}$'
    return re.match(pattern, phone) is not None

@api.route('/regist', methods=['POST'])
def regist():
    phone = request.form.get('phone', '')
    
    if not validate_phone(phone):
        return jsonify({'error': True, 'msg': '手机号格式不正确'})
    
    # ... 其余逻辑
```

**涉及文件**: `app/api/__init__.py`

---

### 任务 2.5.3: 密码强度验证

**修复方案**:

```python
# app/api/__init__.py
def validate_password(password):
    """验证密码强度：至少6位，包含数字和字母"""
    if len(password) < 6:
        return False
    if not re.search(r'[a-zA-Z]', password):
        return False
    if not re.search(r'\d', password):
        return False
    return True

@api.route('/regist', methods=['POST'])
def regist():
    password = request.form.get('password', '')
    
    if not validate_password(password):
        return jsonify({'error': True, 'msg': '密码至少6位，且包含字母和数字'})
    
    # ... 其余逻辑
```

**涉及文件**: `app/api/__init__.py`

---

### 任务 2.5.4: 密码确认字段校验

**修复方案**:

```python
# app/api/__init__.py
@api.route('/regist', methods=['POST'])
def regist():
    password = request.form.get('password', '')
    confirm_password = request.form.get('confirm_password', '')
    
    if password != confirm_password:
        return jsonify({'error': True, 'msg': '两次输入的密码不一致'})
    
    # ... 其余逻辑
```

**涉及文件**: `app/api/__init__.py`

---

## 任务 2.6: CSV 导入修复

### 任务 2.6.1: 修复异常处理

**当前状态**:
```python
# app/api/__init__.py:110-115
try:
    user = User(...)
    db.session.add(user)
    db.session.commit()
except:
    return jsonify({'error': True, 'msg': '导入失败'})
```

**问题**: 裸 `except` 吞掉所有异常，失败时不回滚。

**修复方案**:

```python
# app/api/__init__.py
@api.route('/enter', methods=['POST'])
@login_required
def enter():
    if current_user.role != 10:
        return jsonify({'error': True, 'msg': '权限不足'}), 403
    
    file = request.files['file']
    if not file.filename.endswith('.csv'):
        return jsonify({'error': True, 'msg': '请上传CSV文件'})
    
    try:
        # 读取 CSV 文件
        content = file.read().decode('utf-8')
        lines = content.strip().split('\n')
        
        users = []
        for i, line in enumerate(lines):
            if i == 0:  # 跳过表头
                continue
            
            fields = line.strip().split(',')
            if len(fields) < 4:
                return jsonify({'error': True, 'msg': f'第{i+1}行字段不足'})
            
            # 验证数据
            name = fields[0]
            id_card = fields[1]
            phone = fields[2]  # 保持为字符串
            group_number = fields[3]
            
            # 检查身份证是否已存在
            if User.query.filter_by(id_card=id_card).first():
                return jsonify({'error': True, 'msg': f'第{i+1}行：身份证号已存在'})
            
            user = User(
                name=name,
                id_card=id_card,
                phone=phone,  # 字符串存储
                group_number=group_number,
                role=0
            )
            user.set_password(id_card[-6:])  # 默认密码为身份证后6位
            users.append(user)
        
        # 批量添加
        db.session.add_all(users)
        db.session.commit()
        
        return jsonify({'error': False, 'msg': f'成功导入{len(users)}条记录'})
    
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': True, 'msg': f'导入失败：{str(e)}'})
```

**涉及文件**: `app/api/__init__.py`

---

## 验证清单

完成所有任务后，运行以下验证：

- [ ] 退房后房间标记为待清洁 (`hotel.clean = False`)
- [ ] 退房后未完成的服务被关闭
- [ ] 服务完成后房间恢复可用状态
- [ ] 未入住用户无法提交服务（返回错误提示）
- [ ] 并发入住不会分配同一房间
- [ ] 注册时验证身份证格式（18位）
- [ ] 注册时验证手机号格式（11位）
- [ ] 注册时验证密码强度（6位+字母+数字）
- [ ] 注册时验证两次密码一致
- [ ] CSV 导入需要管理员权限
- [ ] CSV 导入失败时正确回滚
- [ ] 数据库模型包含时间戳字段

---

## 执行顺序

1. **任务 2.1**: 数据模型优化（时间戳、索引、级联）
2. **任务 2.2**: 退房流程修复
3. **任务 2.3**: 服务完成 API
4. **任务 2.4**: 入住流程优化
5. **任务 2.5**: 注册验证增强
6. **任务 2.6**: CSV 导入修复

---

*完成时间预估: 3-4天*
