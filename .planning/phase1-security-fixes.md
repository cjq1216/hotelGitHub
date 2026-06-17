# Phase 1: 安全漏洞修复与基础加固 - 详细计划

## 目标
修复所有致命和高危安全漏洞，建立基本的安全防线。

---

## 任务 1.1: 删除或锁定 `/api/clear_database` 路由

### 当前状态
```python
# app/api/__init__.py:121-138
@api.route('/clear_database', methods=['GET'])
def clear_database():
    db.drop_all()
    db.create_all()
    # ... 初始化数据
    return 'OK'
```

**问题**: 无任何鉴权，任何人可通过 GET 请求清空整个数据库。

### 修复方案

**方案 A (推荐): 删除路由**
- 直接删除 `api/__init__.py:121-138` 的 `clear_database` 路由
- 数据库初始化改用 `hotel.sql` 脚本
- 添加注释说明删除原因

**方案 B: 加锁**
- 添加 `@login_required` 装饰器
- 添加 `current_user.role == 10` 检查
- 改为 POST 方法
- 添加确认 token 验证

### 涉及文件
- `app/api/__init__.py`: 删除路由或添加鉴权

### 验收标准
- [ ] 路由已删除或需要管理员权限
- [ ] 无法通过 GET 请求访问
- [ ] 测试验证返回 404 或 403

---

## 任务 1.2: 密码哈希化存储

### 当前状态
```python
# app/api/model.py:18
password = db.Column(db.String(32))

# app/api/__init__.py:38
user = User.query.filter_by(id_card=id_card, password=password).first()
```

**问题**: 密码以明文存储和比对。

### 修复方案

**步骤 1: 修改 User 模型**
```python
# app/api/model.py
from werkzeug.security import generate_password_hash, check_password_hash

class User(db.Model):
    # ... 其他字段
    password = db.Column(db.String(256))  # 增加长度以存储哈希
    
    def set_password(self, password):
        self.password = generate_password_hash(password)
    
    def check_password(self, password):
        return check_password_hash(self.password, password)
```

**步骤 2: 修改注册逻辑**
```python
# app/api/__init__.py
@api.route('/regist', methods=['POST'])
def regist():
    # ... 验证逻辑
    user = User(name=name, id_card=id_card, phone=phone, group_number=group)
    user.set_password(password)  # 使用哈希
    db.session.add(user)
    db.session.commit()
    # ...
```

**步骤 3: 修改登录逻辑**
```python
# app/api/__init__.py
@api.route('/login', methods=['POST'])
def login():
    # ... 
    user = User.query.filter_by(id_card=id_card).first()
    if user and user.check_password(password):  # 使用哈希验证
        login_user(user)
        # ...
```

**步骤 4: 修改修改密码逻辑**
```python
# app/api/__init__.py
@api.route('/changepw', methods=['POST'])
def changepw():
    # ...
    if current_user.check_password(old_password):  # 验证旧密码
        current_user.set_password(new_password)  # 设置新密码
        db.session.commit()
        # ...
```

### 涉及文件
- `app/api/model.py`: 添加 `set_password` 和 `check_password` 方法
- `app/api/__init__.py`: 修改注册、登录、修改密码逻辑

### 验收标准
- [ ] 密码字段存储的是哈希值（约 60 字符）
- [ ] 登录功能正常
- [ ] 修改密码功能正常
- [ ] 新注册用户密码已哈希

---

## 任务 1.3: 移除硬编码 SECRET_KEY

### 当前状态
```python
# app/__init__.py:13
app.secret_key = os.environ.get('SECRET_KEY', '1frMFuWRVPV1')
```

**问题**: 硬编码的默认密钥可被攻击者利用伪造 session。

### 修复方案

**步骤 1: 修改 app/__init__.py**
```python
# app/__init__.py
import os

# 移除默认值，强制要求环境变量
secret_key = os.environ.get('SECRET_KEY')
if not secret_key:
    raise RuntimeError('SECRET_KEY environment variable is required')
app.secret_key = secret_key
```

**步骤 2: 添加环境变量检查**
- 在启动时检查必要环境变量
- 提供清晰的错误提示

### 涉及文件
- `app/__init__.py`: 修改密钥加载逻辑

### 验收标准
- [ ] 不设置 SECRET_KEY 时应用无法启动
- [ ] 环境变量中的密钥被正确使用
- [ ] 无硬编码的密钥

---

## 任务 1.4: 修复 Admin AttributeError

### 当前状态
```python
# app/route/admin.py:24,26
if user.authentication == True:
    user.authentication = True
```

**问题**: User 模型中没有 `authentication` 字段。

### 修复方案

**方案 A: 删除错误引用**
```python
# app/route/admin.py
# 删除或注释掉对 authentication 的引用
# if user.authentication == True:
#     user.authentication = True
```

**方案 B: 添加字段到模型**
```python
# app/api/model.py
class User(db.Model):
    # ... 其他字段
    authentication = db.Column(db.Boolean, default=False)
```

**推荐方案 A**: 因为 `authentication` 字段的业务含义不明确。

### 涉及文件
- `app/route/admin.py`: 删除或修复错误引用

### 验收标准
- [ ] 访问 admin 页面不再报 AttributeError
- [ ] Admin 功能正常运行

---

## 任务 1.5: CSV 导入添加权限校验

### 当前状态
```python
# app/api/__init__.py:101-119
@api.route('/enter', methods=['POST'])
@login_required  # 仅要求登录，不校验角色
def enter():
    # ... CSV 导入逻辑
```

**问题**: 任何已登录用户都可批量创建用户。

### 修复方案

```python
# app/api/__init__.py
@api.route('/enter', methods=['POST'])
@login_required
def enter():
    # 添加权限校验
    if current_user.role != 10:
        return jsonify({'error': '权限不足'}), 403
    
    # ... 原有逻辑
```

### 涉及文件
- `app/api/__init__.py`: 添加角色检查

### 验收标准
- [ ] 普通用户 (role=0) 无法访问 `/api/enter`
- [ ] 管理员 (role=10) 可以正常导入
- [ ] 返回 403 错误提示

---

## 任务 1.2.1: 引入 CSRF 保护

### 修复方案

**步骤 1: 安装 Flask-WTF**
```bash
pip install flask-wtf
```

**步骤 2: 配置 CSRF**
```python
# app/__init__.py
from flask_wtf.csrf import CSRF

csrf = CSRF(app)
```

**步骤 3: 在模板中添加 CSRF token**
```html
<!-- 所有 form 标签内添加 -->
<form method="post">
    {{ csrf_token() }}
    <!-- 或 -->
    <input type="hidden" name="csrf_token" value="{{ csrf_token() }}"/>
</form>
```

**步骤 4: AJAX 请求携带 CSRF token**
```javascript
// app/static/js/app.js
$.ajaxSetup({
    beforeSend: function(xhr, settings) {
        if (!/^(GET|HEAD|OPTIONS|TRACE)$/i.test(settings.type) && !this.crossDomain) {
            xhr.setRequestHeader("X-CSRFToken", getCookie('csrf_token'));
        }
    }
});

function getCookie(name) {
    var cookieValue = null;
    if (document.cookie && document.cookie !== '') {
        var cookies = document.cookie.split(';');
        for (var i = 0; i < cookies.length; i++) {
            var cookie = $.trim(cookies[i]);
            if (cookie.substring(0, name.length + 1) === (name + '=')) {
                cookieValue = decodeURIComponent(cookie.substring(name.length + 1));
                break;
            }
        }
    }
    return cookieValue;
}
```

### 涉及文件
- `requirements.txt`: 添加 flask-wtf
- `app/__init__.py`: 初始化 CSRF
- 所有模板: 添加 CSRF token
- `app/static/js/app.js`: AJAX CSRF 支持

### 验收标准
- [ ] 所有表单包含 CSRF token
- [ ] AJAX POST 请求携带 CSRF token
- [ ] 无 CSRF token 的请求被拒绝

---

## 任务 1.2.2: 添加登录频率限制

### 修复方案

**步骤 1: 安装 Flask-Limiter**
```bash
pip install flask-limiter
```

**步骤 2: 配置 Limiter**
```python
# app/__init__.py
from flask_limiter import Limiter
from flask_limiter.util import get_remote_address

limiter = Limiter(
    app=app,
    key_func=get_remote_address,
    default_limits=["200 per day", "50 per hour"]
)
```

**步骤 3: 应用到登录路由**
```python
# app/api/__init__.py
@api.route('/login', methods=['POST'])
@limiter.limit("5 per minute")  # 限制登录尝试
def login():
    # ...
```

### 涉及文件
- `requirements.txt`: 添加 flask-limiter
- `app/__init__.py`: 初始化 Limiter
- `app/api/__init__.py`: 应用限制

### 验收标准
- [ ] 登录接口限制为每分钟 5 次
- [ ] 超过限制返回 429 错误
- [ ] 其他接口保持默认限制

---

## 任务 1.2.3: 修复 Werkzeug 兼容性

### 当前状态
```python
# app/api/util.py:1
from werkzeug.contrib.cache import SimpleCache
```

**问题**: Werkzeug 1.0+ 已移除 `werkzeug.contrib`。

### 修复方案

**步骤 1: 安装 cachelib**
```bash
pip install cachelib
```

**步骤 2: 修改 import**
```python
# app/api/util.py
# 旧代码
# from werkzeug.contrib.cache import SimpleCache

# 新代码
from cachelib import SimpleCache
```

**步骤 3: 更新 requirements.txt**
```
cachelib>=0.9.0
```

### 涉及文件
- `app/api/util.py`: 修改 import
- `requirements.txt`: 添加 cachelib

### 验收标准
- [ ] 应用正常启动，无 ImportError
- [ ] 验证码功能正常

---

## 任务 1.2.4: 补充 requirements.txt

### 当前状态
缺少 `requests` 依赖。

### 修复方案

```
# requirements.txt
flask>=2.0.0
flask-login>=0.5.0
flask-sqlalchemy>=2.5.0
flask-admin>=1.5.0
flask-wtf>=1.0.0
flask-limiter>=2.0.0
mysqlclient>=2.0.0
requests>=2.25.0
cachelib>=0.9.0
```

### 涉及文件
- `requirements.txt`: 更新依赖列表

### 验收标准
- [ ] `pip install -r requirements.txt` 成功
- [ ] 所有 import 正常

---

## 任务 1.2.5: 修复 debug 模式

### 当前状态
```python
# run.py:5
app.run(debug=True, host='0.0.0.0')
```

### 修复方案

```python
# run.py
import os

if __name__ == '__main__':
    debug = os.environ.get('FLASK_DEBUG', 'false').lower() == 'true'
    app.run(debug=debug, host='0.0.0.0', port=5000)
```

### 涉及文件
- `run.py`: 通过环境变量控制 debug 模式

### 验收标准
- [ ] 默认不启用 debug 模式
- [ ] 可通过环境变量启用

---

## 执行顺序

1. **任务 1.1**: 删除 clear_database 路由
2. **任务 1.2**: 密码哈希化
3. **任务 1.3**: 移除硬编码 SECRET_KEY
4. **任务 1.4**: 修复 Admin AttributeError
5. **任务 1.5**: CSV 导入权限校验
6. **任务 1.2.1**: 引入 CSRF 保护
7. **任务 1.2.2**: 添加登录频率限制
8. **任务 1.2.3**: 修复 Werkzeug 兼容性
9. **任务 1.2.4**: 补充 requirements.txt
10. **任务 1.2.5**: 修复 debug 模式
11. **任务 1.3.1-1.3.4**: 代码质量修复

---

## 验证清单

完成所有任务后，运行以下验证：

- [ ] 启动应用: `python run.py`
- [ ] 测试登录功能（哈希后）
- [ ] 测试注册功能
- [ ] 测试修改密码功能
- [ ] 验证 `/api/clear_database` 返回 404
- [ ] 验证 `/api/enter` 需要管理员权限
- [ ] 验证所有表单包含 CSRF token
- [ ] 验证登录频率限制（5次/分钟后返回 429）
- [ ] 检查数据库中密码字段为哈希值
- [ ] 检查无硬编码的密钥

---

*完成时间预估: 2-3天*
