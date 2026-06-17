# Phase 4: 开发调试与生产部署指引编写 - 详细计划

## 目标
编写完整、易操作的开发环境搭建和生产部署文档。

---

## 任务 4.1: 开发环境文档

### 任务 4.1.1: 快速开始指南

**输出文件**: `docs/QUICKSTART.md`

**内容结构**:

```markdown
# 快速开始

## 前提条件

- Python 3.9+
- MySQL 5.5+ 或 MariaDB
- pip

## 5分钟启动

### 1. 克隆项目

```bash
git clone <repository-url>
cd hotelGitHub
```

### 2. 创建虚拟环境

```bash
python -m venv venv
# Windows
venv\Scripts\activate
# Linux/Mac
source venv/bin/activate
```

### 3. 安装依赖

```bash
pip install -r requirements.txt
```

### 4. 配置数据库

```bash
# 创建数据库
mysql -uroot -p -e "CREATE DATABASE hotel CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci"

# 导入初始数据
mysql -uroot -p hotel < hotel.sql
```

### 5. 设置环境变量

```bash
# Windows
set SECRET_KEY=your-secret-key-here
set DB_USER=root
set DB_PASSWORD=your-password
set DB_NAME=hotel

# Linux/Mac
export SECRET_KEY=your-secret-key-here
export DB_USER=root
export DB_PASSWORD=your-password
export DB_NAME=hotel
```

### 6. 启动应用

```bash
python run.py
```

### 7. 访问应用

- 首页: http://localhost:5000
- 管理后台: http://localhost:5000/admin
- 默认管理员: admin / admin

## 常见问题

### Q: 启动时报错 "SECRET_KEY environment variable is required"
A: 需要设置 SECRET_KEY 环境变量，参见步骤 5。

### Q: 启动时报错 "No module named 'mysqlclient'"
A: 需要安装系统依赖：
- Windows: 安装 Visual C++ Build Tools
- Linux: `sudo apt-get install python3-dev default-libmysqlclient-dev build-essential`
- Mac: `brew install mysql`

### Q: 数据库连接失败
A: 检查 DB_HOST、DB_USER、DB_PASSWORD 环境变量是否正确。
```

---

### 任务 4.1.2: 开发环境搭建

**输出文件**: `docs/DEVELOPMENT.md`

**内容结构**:

```markdown
# 开发环境搭建

## 系统要求

### Windows
- Python 3.9+ (推荐 3.11)
- MySQL 8.0+ 或 MariaDB 10.5+
- Git
- Visual Studio Build Tools (用于编译 mysqlclient)

### macOS
- Python 3.9+ (推荐通过 Homebrew 安装)
- MySQL 8.0+ 或 MariaDB 10.5+
- Git

### Linux (Ubuntu/Debian)
- Python 3.9+ (推荐 3.11)
- MySQL 8.0+ 或 MariaDB 10.5+
- Git
- 系统依赖包

## 详细安装步骤

### Windows

#### 1. 安装 Python
1. 下载 Python 3.11: https://www.python.org/downloads/
2. 安装时勾选 "Add Python to PATH"
3. 验证安装: `python --version`

#### 2. 安装 MySQL
1. 下载 MySQL 8.0: https://dev.mysql.com/downloads/mysql/
2. 安装并设置 root 密码
3. 验证安装: `mysql --version`

#### 3. 安装 Visual Studio Build Tools
1. 下载: https://visualstudio.microsoft.com/visual-cpp-build-tools/
2. 安装 "C++ build tools" 工作负载

#### 4. 克隆项目
```bash
git clone <repository-url>
cd hotelGitHub
```

#### 5. 创建虚拟环境
```bash
python -m venv venv
venv\Scripts\activate
```

#### 6. 安装依赖
```bash
pip install -r requirements.txt
```

### macOS

#### 1. 安装 Homebrew
```bash
/bin/bash -c "$(curl -fsSL https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh)"
```

#### 2. 安装 Python
```bash
brew install python@3.11
```

#### 3. 安装 MySQL
```bash
brew install mysql
brew services start mysql
```

#### 4. 克隆项目
```bash
git clone <repository-url>
cd hotelGitHub
```

#### 5. 创建虚拟环境
```bash
python3 -m venv venv
source venv/bin/activate
```

#### 6. 安装依赖
```bash
pip install -r requirements.txt
```

### Linux (Ubuntu/Debian)

#### 1. 安装系统依赖
```bash
sudo apt update
sudo apt install python3.11 python3.11-venv python3-pip mysql-server libmysqlclient-dev build-essential
```

#### 2. 克隆项目
```bash
git clone <repository-url>
cd hotelGitHub
```

#### 3. 创建虚拟环境
```bash
python3 -m venv venv
source venv/bin/activate
```

#### 4. 安装依赖
```bash
pip install -r requirements.txt
```

## IDE 配置

### VS Code
1. 安装 Python 扩展
2. 安装 Pylance 扩展
3. 选择 Python 解释器: `venv\Scripts\python.exe`
4. 配置 launch.json:

```json
{
    "version": "0.2.0",
    "configurations": [
        {
            "name": "Python: Flask",
            "type": "python",
            "request": "launch",
            "module": "flask",
            "args": [
                "run",
                "--debug"
            ],
            "env": {
                "FLASK_APP": "run.py",
                "SECRET_KEY": "dev-secret-key",
                "DB_HOST": "localhost",
                "DB_USER": "root",
                "DB_PASSWORD": "your-password",
                "DB_NAME": "hotel"
            }
        }
    ]
}
```

### PyCharm
1. 打开项目
2. 配置 Python 解释器: `venv/Scripts/python.exe`
3. 配置运行配置:
   - Script: `run.py`
   - Environment variables: 参见 VS Code 配置

## 数据库配置

### 创建数据库
```bash
mysql -uroot -p
CREATE DATABASE hotel CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
EXIT;
```

### 导入初始数据
```bash
mysql -uroot -p hotel < hotel.sql
```

### 创建管理员账户
```bash
# 默认已通过 hotel.sql 导入
# 用户名: admin
# 密码: admin
```

## 环境变量

| 变量名 | 必需 | 默认值 | 说明 |
|--------|------|--------|------|
| SECRET_KEY | 是 | 无 | Flask session 密钥 |
| DB_HOST | 否 | 127.0.0.1 | 数据库主机 |
| DB_PORT | 否 | 3306 | 数据库端口 |
| DB_USER | 否 | root | 数据库用户 |
| DB_PASSWORD | 否 | 123456 | 数据库密码 |
| DB_NAME | 否 | hotel | 数据库名 |
| FLASK_DEBUG | 否 | false | 是否开启调试模式 |

## 开发工作流

### 启动开发服务器
```bash
# 设置环境变量 (Windows)
set SECRET_KEY=dev-secret-key
set DB_PASSWORD=your-password

# 启动
python run.py
```

### 代码规范
- 使用 4 空格缩进
- 函数和变量使用 snake_case
- 类名使用 PascalCase
- 保持函数简短 (不超过 50 行)
- 添加必要的注释

### 提交规范
- 使用有意义的提交信息
- 每个提交只做一件事
- 提交前运行测试 (如果有)

## 常见问题排查

### 问题: ImportError: No module named 'flask'
**解决**: 确保已激活虚拟环境并安装了依赖。

### 问题: OperationalError: (1045, "Access denied")
**解决**: 检查数据库用户名和密码是否正确。

### 问题: UnicodeDecodeError
**解决**: 确保数据库使用 utf8mb4 字符集。

### 问题: mysqlclient 安装失败
**解决**: 安装系统开发包:
- Windows: Visual Studio Build Tools
- Linux: `sudo apt-get install python3-dev default-libmysqlclient-dev`
- Mac: `brew install mysql-connector-c`
```

---

### 任务 4.1.3: 数据库设计文档

**输出文件**: `docs/DATABASE.md`

**内容结构**:

```markdown
# 数据库设计

## ER 图

```
┌─────────────┐     ┌─────────────┐     ┌─────────────┐
│    User     │     │    Hotel    │     │   Service   │
├─────────────┤     ├─────────────┤     ├─────────────┤
│ id (PK)     │────>│ id (PK)     │<────│ id (PK)     │
│ name        │     │ block       │     │ content     │
│ id_card (UQ)│     │ room        │     │ type        │
│ phone       │     │ check       │     │ finish      │
│ password    │     │ clean       │     │ created_at  │
│ group_number│     │ created_at  │     │ completed_at│
│ role        │     │ updated_at  │     │ hotel_id(FK)│
│ hotel_id(FK)│     └─────────────┘     └─────────────┘
│ checkin_time│           │
│ checkout_time│          │
│ created_at  │           │
└─────────────┘           │
                          │
┌─────────────┐           │
│   Notice    │           │
├─────────────┤           │
│ id (PK)     │           │
│ title       │           │
│ content     │           │
│ time        │           │
│ type        │           │
└─────────────┘           │
                          │
┌─────────────┐           │
│   Config    │           │
├─────────────┤           │
│ id (PK)     │           │
│ key         │           │
│ value       │           │
└─────────────┘
```

## 表结构详解

### User 表 (用户表)

| 字段名 | 类型 | 约束 | 说明 |
|--------|------|------|------|
| id | INT | PK, AUTO_INCREMENT | 用户ID |
| name | VARCHAR(50) | NOT NULL | 姓名 |
| id_card | VARCHAR(18) | UNIQUE, NOT NULL | 身份证号 (登录账号) |
| phone | VARCHAR(20) | NOT NULL | 手机号 |
| password | VARCHAR(256) | NOT NULL | 密码哈希 |
| group_number | VARCHAR(50) | NOT NULL | 团号 |
| role | INT | DEFAULT 0 | 角色 (0=普通用户, 10=管理员) |
| hotel_id | INT | FK → Hotel.id | 入住房间ID (NULL=未入住) |
| checkin_time | DATETIME | NULLABLE | 入住时间 |
| checkout_time | DATETIME | NULLABLE | 退房时间 |
| created_at | DATETIME | DEFAULT NOW | 创建时间 |

### Hotel 表 (房间表)

| 字段名 | 类型 | 约束 | 说明 |
|--------|------|------|------|
| id | INT | PK, AUTO_INCREMENT | 房间ID |
| block | VARCHAR(10) | NOT NULL | 楼栋 (A/B/C) |
| room | VARCHAR(10) | NOT NULL | 房间号 |
| check | BOOLEAN | DEFAULT FALSE | 是否入住 |
| clean | BOOLEAN | DEFAULT TRUE | 是否清洁 |
| created_at | DATETIME | DEFAULT NOW | 创建时间 |
| updated_at | DATETIME | DEFAULT NOW | 更新时间 |

### Service 表 (服务表)

| 字段名 | 类型 | 约束 | 说明 |
|--------|------|------|------|
| id | INT | PK, AUTO_INCREMENT | 服务ID |
| content | TEXT | NOT NULL | 服务内容 |
| type | INT | NOT NULL | 类型 (1=清洁, 2=医疗) |
| finish | BOOLEAN | DEFAULT FALSE | 是否完成 |
| hotel_id | INT | FK → Hotel.id | 关联房间 |
| created_at | DATETIME | DEFAULT NOW | 创建时间 |
| completed_at | DATETIME | NULLABLE | 完成时间 |

### Notice 表 (公告表)

| 字段名 | 类型 | 约束 | 说明 |
|--------|------|------|------|
| id | INT | PK, AUTO_INCREMENT | 公告ID |
| title | VARCHAR(100) | NOT NULL | 标题 |
| content | TEXT | NOT NULL | 内容 |
| time | DATETIME | DEFAULT NOW | 发布时间 |
| type | INT | DEFAULT 0 | 类型 (0=普通, 1=管理员) |

### Config 表 (配置表)

| 字段名 | 类型 | 约束 | 说明 |
|--------|------|------|------|
| id | INT | PK, AUTO_INCREMENT | 配置ID |
| key | VARCHAR(50) | UNIQUE | 配置键 |
| value | VARCHAR(100) | NOT NULL | 配置值 |

## 索引

| 表名 | 索引名 | 字段 | 说明 |
|------|--------|------|------|
| User | idx_user_id_card | id_card | 登录查询 |
| User | idx_user_role | role | 角色筛选 |
| User | idx_user_hotel | hotel_id | 入住查询 |
| Hotel | idx_hotel_check_clean | check, clean | 可用房间查询 |
| Hotel | idx_hotel_block | block | 楼栋筛选 |
| Service | idx_service_hotel | hotel_id | 房间服务查询 |
| Service | idx_service_finish | finish | 未完成服务查询 |

## 数据库操作

### 备份
```bash
mysqldump -uroot -p hotel > hotel_backup_$(date +%Y%m%d).sql
```

### 恢复
```bash
mysql -uroot -p hotel < hotel_backup.sql
```

### 重置
```bash
mysql -uroot -p hotel < hotel.sql
```

## 常见查询

### 查询可用房间
```sql
SELECT * FROM hotel WHERE `check` = FALSE AND clean = TRUE;
```

### 查询用户入住信息
```sql
SELECT u.name, u.id_card, h.block, h.room 
FROM user u 
JOIN hotel h ON u.hotel_id = h.id;
```

### 查询未完成服务
```sql
SELECT s.*, h.block, h.room 
FROM service s 
JOIN hotel h ON s.hotel_id = h.id 
WHERE s.finish = FALSE;
```
```

---

### 任务 4.1.4: API 文档

**输出文件**: `docs/API.md`

**内容结构**:

```markdown
# API 文档

## 基础信息

- 基础路径: `/api`
- 数据格式: JSON
- 认证方式: Session Cookie (Flask-Login)

## 错误响应

所有错误响应格式:
```json
{
    "error": true,
    "msg": "错误信息"
}
```

## 接口列表

### 1. 用户注册

**POST** `/api/regist`

**请求参数** (Form):
| 参数名 | 类型 | 必需 | 说明 |
|--------|------|------|------|
| name | string | 是 | 姓名 |
| id_card | string | 是 | 身份证号 (18位) |
| phone | string | 是 | 手机号 (11位) |
| group_number | string | 是 | 团号 |
| password | string | 是 | 密码 (至少6位) |
| confirm_password | string | 是 | 确认密码 |

**成功响应**:
```json
{
    "error": false,
    "msg": "注册成功"
}
```

**错误响应**:
- 400: 身份证号已存在
- 400: 手机号格式不正确
- 400: 密码强度不足
- 400: 两次密码不一致

---

### 2. 用户登录

**POST** `/api/login`

**请求参数** (Form):
| 参数名 | 类型 | 必需 | 说明 |
|--------|------|------|------|
| id_card | string | 是 | 身份证号 |
| password | string | 是 | 密码 |

**成功响应**:
```json
{
    "error": false,
    "msg": "登录成功"
}
```

**错误响应**:
- 400: 身份证号或密码错误

---

### 3. 用户登出

**GET** `/api/logout`

**需要认证**: 是

**成功响应**: 重定向到登录页

---

### 4. 入住

**POST** `/api/check_in`

**需要认证**: 是

**成功响应**:
```json
{
    "error": false,
    "msg": "入住成功，您的房间是A栋101号房"
}
```

**错误响应**:
- 400: 您已经入住了
- 400: 暂时没有空房了

---

### 5. 退房

**POST** `/api/check_out`

**需要认证**: 是

**成功响应**:
```json
{
    "error": false,
    "msg": "退房成功"
}
```

**错误响应**:
- 400: 您还没有入住

---

### 6. 提交服务

**POST** `/api/service`

**需要认证**: 是

**请求参数** (Form):
| 参数名 | 类型 | 必需 | 说明 |
|--------|------|------|------|
| type | string | 是 | 服务类型 (1=清洁, 2=医疗) |
| content | string | 是 | 服务内容 |

**成功响应**:
```json
{
    "error": false,
    "msg": "发布成功！请耐心等候"
}
```

**错误响应**:
- 400: 您还没有入住
- 400: 服务内容不能为空

---

### 7. 修改密码

**POST** `/api/changepw`

**需要认证**: 是

**请求参数** (Form):
| 参数名 | 类型 | 必需 | 说明 |
|--------|------|------|------|
| old_password | string | 是 | 原密码 |
| new_password | string | 是 | 新密码 |

**成功响应**:
```json
{
    "error": false,
    "msg": "修改成功"
}
```

**错误响应**:
- 400: 原密码错误

---

### 8. CSV 批量导入 (管理员)

**POST** `/api/enter`

**需要认证**: 是
**需要权限**: 管理员 (role=10)

**请求参数** (Form):
| 参数名 | 类型 | 必需 | 说明 |
|--------|------|------|------|
| file | file | 是 | CSV 文件 |

**CSV 格式**:
```
姓名,身份证号,手机号,团号
张三,110101199001011234,13800138000,团001
```

**成功响应**:
```json
{
    "error": false,
    "msg": "成功导入10条记录"
}
```

**错误响应**:
- 403: 权限不足
- 400: 请上传CSV文件

---

### 9. 完成服务 (管理员)

**POST** `/api/finish_service/<service_id>`

**需要认证**: 是
**需要权限**: 管理员

**成功响应**:
```json
{
    "error": false,
    "msg": "服务已完成"
}
```

---

### 10. 完成医疗服务 (管理员)

**POST** `/api/finish_service_medical/<service_id>`

**需要认证**: 是
**需要权限**: 管理员

**成功响应**:
```json
{
    "error": false,
    "msg": "医疗服务已完成"
}
```
```

---

### 任务 4.1.5: 代码规范

**输出文件**: `docs/CODESTYLE.md`

**内容结构**:

```markdown
# 代码规范

## Python 代码规范

### 基本原则
- 遵循 PEP 8
- 保持代码简洁
- 编写可读性强的代码

### 命名规范
- **变量/函数**: snake_case (`user_name`, `get_user`)
- **类名**: PascalCase (`UserService`, `HotelModel`)
- **常量**: UPPER_SNAKE_CASE (`MAX_LOGIN_ATTEMPTS`)
- **私有成员**: _前缀 (`_internal_method`)

### 代码格式
- 缩进: 4 空格
- 行长: 最大 100 字符
- 空行: 函数间 2 空格，类间 2 空格

### 示例
```python
def get_user_by_id_card(id_card: str) -> Optional[User]:
    """根据身份证号获取用户"""
    return User.query.filter_by(id_card=id_card).first()


class UserService:
    """用户服务类"""
    
    def __init__(self, db_session):
        self.db = db_session
    
    def create_user(self, name: str, id_card: str) -> User:
        """创建新用户"""
        user = User(name=name, id_card=id_card)
        self.db.session.add(user)
        self.db.session.commit()
        return user
```

## HTML/Jinja2 规范

### 模板继承
```html
{% extends 'base.html' %}

{% block title %}页面标题{% endblock %}

{% block content %}
<!-- 页面内容 -->
{% endblock %}
```

### 缩进
- HTML: 2 空格
- Jinja2: 与 HTML 保持一致

### 命名
- 模板文件: kebab-case (`user-profile.html`)
- CSS 类: kebab-case (`user-card`)
- JavaScript 变量: camelCase (`userName`)
- JavaScript 函数: camelCase (`getUserById`)

## CSS 规范

### 命名
- 类名: kebab-case (`.user-profile`, `.btn-primary`)
- ID: camelCase (`#userProfile`)
- 避免使用标签选择器

### 优先级
1. ID 选择器
2. 类选择器
3. 标签选择器

### 示例
```css
/* 好 */
.user-card { ... }
.user-card__title { ... }
.user-card--active { ... }

/* 避免 */
#content p { ... }
```

## Git 提交规范

### 格式
```
<type>(<scope>): <subject>

<body>

<footer>
```

### Type
- `feat`: 新功能
- `fix`: 修复 bug
- `docs`: 文档更新
- `style`: 代码格式调整
- `refactor`: 重构
- `test`: 测试相关
- `chore`: 构建/工具相关

### 示例
```
feat(user): 添加用户注册功能

- 实现用户注册接口
- 添加表单验证
- 添加密码哈希

Closes #123
```

## 代码审查清单

### Python
- [ ] 代码符合 PEP 8
- [ ] 函数有 docstring
- [ ] 异常处理完善
- [ ] 无硬编码敏感信息
- [ ] 数据库操作有事务管理

### HTML/CSS/JS
- [ ] 语义化标签
- [ ] 响应式设计
- [ ] 无内联样式
- [ ] 事件委托正确
- [ ] CSRF 保护

### 安全
- [ ] 输入验证
- [ ] SQL 注入防护
- [ ] XSS 防护
- [ ] CSRF 保护
- [ ] 权限检查
```

---

## 任务 4.2: 调试工具文档

### 任务 4.2.1: 调试技巧指南

**输出文件**: `docs/DEBUGGING.md`

**内容结构**:

```markdown
# 调试技巧指南

## Flask 调试模式

### 启用调试模式
```bash
# 环境变量方式
export FLASK_DEBUG=true
python run.py

# 或直接修改 run.py
app.run(debug=True)
```

### 调试模式功能
- 自动重载: 修改代码后自动重启
- 交互式调试器: 浏览器中显示错误堆栈
- 请求日志: 详细记录每个请求

### 注意事项
- **生产环境必须关闭调试模式**
- 调试模式允许执行任意 Python 代码
- 调试 PIN 码可被破解

## 常见问题排查

### 1. 启动失败

#### 问题: ModuleNotFoundError
```
ModuleNotFoundError: No module named 'flask'
```
**解决**: 确保已激活虚拟环境并安装依赖。

#### 问题: 数据库连接失败
```
OperationalError: (1045, "Access denied for user 'root'@'localhost'")
```
**解决**: 检查数据库用户名和密码。

### 2. 运行时错误

#### 问题: 404 Not Found
**排查步骤**:
1. 检查 URL 是否正确
2. 检查蓝图是否注册
3. 检查路由装饰器

#### 问题: 500 Internal Server Error
**排查步骤**:
1. 查看终端错误信息
2. 查看 Flask 日志
3. 使用调试器

### 3. 数据库问题

#### 问题: 数据不一致
**排查步骤**:
1. 检查事务是否提交
2. 检查外键约束
3. 手动查询数据库

## 调试工具

### Flask DebugToolbar
```python
# 安装
pip install flask-debugtoolbar

# 配置
from flask_debugtoolbar import DebugToolbarExtension
toolbar = DebugToolbarExtension(app)
```

### pdb 调试
```python
# 在代码中添加断点
import pdb; pdb.set_trace()

# 运行时调试命令
# n: 下一行
# s: 进入函数
# c: 继续执行
# p variable: 打印变量
# q: 退出
```

### Logging
```python
import logging

logging.basicConfig(level=logging.DEBUG)
logger = logging.getLogger(__name__)

logger.debug("Debug message")
logger.info("Info message")
logger.warning("Warning message")
logger.error("Error message")
```

## 数据库调试

### 查询日志
```python
# 启用 SQLAlchemy 日志
import logging
logging.getLogger('sqlalchemy.engine').setLevel(logging.INFO)
```

### 手动查询
```python
# 在 Python shell 中
from app import db
from app.api.model import User

# 查询所有用户
users = User.query.all()
for user in users:
    print(user.name, user.id_card)
```

## 性能调试

### Flask Profiler
```python
# 安装
pip install flask-profiler

# 配置
from flask_profiler import Profiler
profiler = Profiler(app)
profiler.init_app(app)
```

### 代码剖析
```python
import cProfile

def my_function():
    # 需要剖析的代码
    pass

cProfile.run('my_function()')
```

## 远程调试

### VS Code 远程调试
1. 安装 "Remote - SSH" 扩展
2. 连接到远程服务器
3. 配置 launch.json
4. 启动调试

### PyCharm 远程调试
1. 配置 SSH 解释器
2. 配置远程调试
3. 启动调试会话
```

---

### 任务 4.2.2: 日志使用指南

**输出文件**: `docs/LOGGING.md`

**内容结构**:

```markdown
# 日志使用指南

## Flask 日志配置

### 基本配置
```python
# app/__init__.py
import logging
from logging.handlers import RotatingFileHandler

def setup_logging(app):
    """配置日志"""
    # 设置日志级别
    app.logger.setLevel(logging.DEBUG)
    
    # 文件日志
    file_handler = RotatingFileHandler(
        'logs/app.log',
        maxBytes=10240000,  # 10MB
        backupCount=10
    )
    file_handler.setLevel(logging.INFO)
    
    # 控制台日志
    console_handler = logging.StreamHandler()
    console_handler.setLevel(logging.DEBUG)
    
    # 日志格式
    formatter = logging.Formatter(
        '%(asctime)s %(levelname)s: %(message)s '
        '[in %(pathname)s:%(lineno)d]'
    )
    file_handler.setFormatter(formatter)
    console_handler.setFormatter(formatter)
    
    app.logger.addHandler(file_handler)
    app.logger.addHandler(console_handler)
```

### 使用日志
```python
# app/api/__init__.py
from flask import current_app

@api.route('/login', methods=['POST'])
def login():
    id_card = request.form.get('id_card')
    
    # 记录登录尝试
    current_app.logger.info(f"登录尝试: {id_card}")
    
    user = User.query.filter_by(id_card=id_card).first()
    if not user:
        current_app.logger.warning(f"登录失败: 用户不存在 {id_card}")
        return jsonify({'error': True, 'msg': '用户名或密码错误'})
    
    if not user.check_password(password):
        current_app.logger.warning(f"登录失败: 密码错误 {id_card}")
        return jsonify({'error': True, 'msg': '用户名或密码错误'})
    
    current_app.logger.info(f"登录成功: {id_card}")
    login_user(user)
    return jsonify({'error': False, 'msg': '登录成功'})
```

## 日志级别

| 级别 | 用途 | 示例 |
|------|------|------|
| DEBUG | 调试信息 | 变量值、SQL 查询 |
| INFO | 一般信息 | 请求处理、用户操作 |
| WARNING | 警告信息 | 弃用功能、可恢复错误 |
| ERROR | 错误信息 | 请求失败、数据库错误 |
| CRITICAL | 严重错误 | 应用崩溃、数据丢失 |

## 日志轮转

### 配置轮转
```python
from logging.handlers import RotatingFileHandler

handler = RotatingFileHandler(
    'app.log',
    maxBytes=1024 * 1024 * 10,  # 10MB
    backupCount=5
)
```

### 按时间轮转
```python
from logging.handlers import TimedRotatingFileHandler

handler = TimedRotatingFileHandler(
    'app.log',
    when='midnight',
    interval=1,
    backupCount=30
)
```

## 结构化日志

### JSON 格式
```python
import json
import logging

class JSONFormatter(logging.Formatter):
    def format(self, record):
        log_entry = {
            'timestamp': self.formatTime(record),
            'level': record.levelname,
            'message': record.getMessage(),
            'module': record.module,
            'function': record.funcName,
            'line': record.lineno
        }
        return json.dumps(log_entry)
```

## 生产环境建议

1. **日志级别**: 生产环境使用 INFO 或 WARNING
2. **日志轮转**: 防止日志文件过大
3. **日志聚合**: 使用 ELK Stack 或类似工具
4. **敏感信息**: 不要在日志中记录密码、身份证号等敏感信息
5. **监控告警**: 对 ERROR 级别日志设置告警
```

---

### 任务 4.2.3: 测试指南

**输出文件**: `docs/TESTING.md`

**内容结构**:

```markdown
# 测试指南

## 测试框架

### 安装
```bash
pip install pytest pytest-cov
```

### 配置
```python
# pytest.ini
[pytest]
testpaths = tests
python_files = test_*.py
python_classes = Test*
python_functions = test_*
addopts = -v --cov=app --cov-report=html
```

## 编写测试

### 基本结构
```python
# tests/test_user.py
import pytest
from app import create_app, db
from app.api.model import User

@pytest.fixture
def app():
    """创建测试应用"""
    app = create_app('testing')
    with app.app_context():
        db.create_all()
        yield app
        db.drop_all()

@pytest.fixture
def client(app):
    """创建测试客户端"""
    return app.test_client()

def test_user_registration(client):
    """测试用户注册"""
    response = client.post('/api/regist', data={
        'name': '测试用户',
        'id_card': '110101199001011234',
        'phone': '13800138000',
        'group_number': '团001',
        'password': 'test123',
        'confirm_password': 'test123'
    })
    assert response.status_code == 200
    assert response.json['error'] == False
```

### 测试覆盖率
```bash
pytest --cov=app --cov-report=html
open htmlcov/index.html
```

## 测试类型

### 单元测试
```python
def test_password_hash():
    """测试密码哈希"""
    user = User()
    user.set_password('test123')
    assert user.check_password('test123')
    assert not user.check_password('wrong')
```

### 集成测试
```python
def test_login_flow(client):
    """测试登录流程"""
    # 先注册
    client.post('/api/regist', data={...})
    
    # 再登录
    response = client.post('/api/login', data={
        'id_card': '110101199001011234',
        'password': 'test123'
    })
    assert response.status_code == 200
```

### API 测试
```python
def test_api_check_in(client, auth):
    """测试入住 API"""
    auth.login()  # 先登录
    
    response = client.post('/api/check_in')
    assert response.status_code == 200
    assert '入住成功' in response.json['msg']
```

## 运行测试

### 运行所有测试
```bash
pytest
```

### 运行特定测试
```bash
pytest tests/test_user.py
```

### 运行带覆盖率
```bash
pytest --cov=app
```

## 持续集成

### GitHub Actions
```yaml
# .github/workflows/test.yml
name: Test

on: [push, pull_request]

jobs:
  test:
    runs-on: ubuntu-latest
    
    steps:
    - uses: actions/checkout@v2
    
    - name: Set up Python
      uses: actions/setup-python@v2
      with:
        python-version: '3.11'
    
    - name: Install dependencies
      run: |
        pip install -r requirements.txt
        pip install pytest pytest-cov
    
    - name: Run tests
      run: pytest --cov=app
```

## 测试最佳实践

1. **每个测试独立**: 不依赖其他测试的执行顺序
2. **使用 fixture**: 共享测试数据和配置
3. **测试边界条件**: 正常、异常、边界情况
4. **Mock 外部依赖**: 数据库、API 调用等
5. **保持测试简洁**: 一个测试只验证一个功能
```

---

## 任务 4.3: 生产部署文档

### 任务 4.3.1: 重写部署文档

**输出文件**: `DEPLOY.md`

**内容结构**:

```markdown
# 部署指南

## 环境要求

### 服务器
- CPU: 2 核+
- 内存: 4GB+
- 磁盘: 20GB+
- 操作系统: Ubuntu 20.04+ / CentOS 7+

### 软件
- Python 3.9+
- MySQL 8.0+ / MariaDB 10.5+
- Nginx (推荐)
- Gunicorn

## 部署步骤

### 1. 准备服务器

```bash
# 更新系统
sudo apt update && sudo apt upgrade -y

# 安装依赖
sudo apt install -y python3.11 python3.11-venv python3-pip mysql-server nginx
```

### 2. 配置数据库

```bash
# 安全配置
sudo mysql_secure_installation

# 创建数据库和用户
sudo mysql -u root -p
CREATE DATABASE hotel CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE USER 'hotel_user'@'localhost' IDENTIFIED BY 'strong_password';
GRANT ALL PRIVILEGES ON hotel.* TO 'hotel_user'@'localhost';
FLUSH PRIVILEGES;
EXIT;

# 导入数据
mysql -u hotel_user -p hotel < hotel.sql
```

### 3. 部署应用

```bash
# 创建部署目录
sudo mkdir -p /var/www/hotel
sudo chown $USER:$USER /var/www/hotel

# 克隆代码
cd /var/www/hotel
git clone <repository-url> .

# 创建虚拟环境
python3 -m venv venv
source venv/bin/activate

# 安装依赖
pip install -r requirements.txt
pip install gunicorn
```

### 4. 配置环境变量

```bash
# 创建环境文件
cat > /var/www/hotel/.env << EOF
SECRET_KEY=$(python3 -c "import secrets; print(secrets.token_hex(32))")
DB_HOST=localhost
DB_USER=hotel_user
DB_PASSWORD=strong_password
DB_NAME=hotel
FLASK_DEBUG=false
EOF

# 设置权限
chmod 600 /var/www/hotel/.env
```

### 5. 配置 Gunicorn

```bash
# 创建 Gunicorn 配置
cat > /var/www/hotel/gunicorn.conf.py << EOF
bind = "127.0.0.1:8000"
workers = 4
worker_class = "sync"
timeout = 120
accesslog = "/var/www/hotel/logs/access.log"
errorlog = "/var/www/hotel/logs/error.log"
loglevel = "info"
EOF

# 创建日志目录
mkdir -p /var/www/hotel/logs
```

### 6. 配置 systemd

```bash
# 创建服务文件
sudo cat > /etc/systemd/system/hotel.service << EOF
[Unit]
Description=Hotel Management System
After=network.target mysql.service

[Service]
User=www-data
Group=www-data
WorkingDirectory=/var/www/hotel
Environment="PATH=/var/www/hotel/venv/bin"
ExecStart=/var/www/hotel/venv/bin/gunicorn -c gunicorn.conf.py run:app
Restart=always

[Install]
WantedBy=multi-user.target
EOF

# 启动服务
sudo systemctl daemon-reload
sudo systemctl enable hotel
sudo systemctl start hotel
```

### 7. 配置 Nginx

```bash
# 创建 Nginx 配置
sudo cat > /etc/nginx/sites-available/hotel << EOF
server {
    listen 80;
    server_name your-domain.com;

    location / {
        proxy_pass http://127.0.0.1:8000;
        proxy_set_header Host \$host;
        proxy_set_header X-Real-IP \$remote_addr;
        proxy_set_header X-Forwarded-For \$proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto \$scheme;
    }

    location /static {
        alias /var/www/hotel/app/static;
        expires 30d;
    }
}
EOF

# 启用站点
sudo ln -s /etc/nginx/sites-available/hotel /etc/nginx/sites-enabled/
sudo rm /etc/nginx/sites-enabled/default
sudo nginx -t
sudo systemctl restart nginx
```

### 8. 配置 SSL (推荐)

```bash
# 安装 Certbot
sudo apt install -y certbot python3-certbot-nginx

# 获取证书
sudo certbot --nginx -d your-domain.com

# 自动续期
sudo crontab -e
0 12 * * * /usr/bin/certbot renew --quiet
```

## Docker 部署

### 使用 Docker Compose

```yaml
# docker-compose.yml
version: '3.8'

services:
  db:
    image: mysql:8.0
    environment:
      MYSQL_ROOT_PASSWORD: root_password
      MYSQL_DATABASE: hotel
      MYSQL_USER: hotel_user
      MYSQL_PASSWORD: hotel_password
    volumes:
      - mysql_data:/var/lib/mysql
      - ./hotel.sql:/docker-entrypoint-initdb.d/hotel.sql
    ports:
      - "3306:3306"

  web:
    build: .
    environment:
      SECRET_KEY: your-secret-key
      DB_HOST: db
      DB_USER: hotel_user
      DB_PASSWORD: hotel_password
      DB_NAME: hotel
    ports:
      - "5000:5000"
    depends_on:
      - db

volumes:
  mysql_data:
```

### 构建和运行

```bash
# 构建镜像
docker-compose build

# 启动服务
docker-compose up -d

# 查看日志
docker-compose logs -f

# 停止服务
docker-compose down
```

## 监控和维护

### 查看日志
```bash
# 应用日志
tail -f /var/www/hotel/logs/error.log

# Nginx 日志
tail -f /var/log/nginx/error.log

# Gunicorn 日志
journalctl -u hotel -f
```

### 重启服务
```bash
sudo systemctl restart hotel
sudo systemctl restart nginx
```

### 数据库备份
```bash
# 手动备份
mysqldump -u hotel_user -p hotel > backup_$(date +%Y%m%d).sql

# 自动备份 (添加到 crontab)
0 2 * * * mysqldump -u hotel_user -p'password' hotel | gzip > /var/backups/hotel_$(date +\%Y\%m\%d).sql.gz
```

## 故障排查

### 问题: 502 Bad Gateway
**原因**: Gunicorn 未运行
**解决**: `sudo systemctl restart hotel`

### 问题: 数据库连接失败
**原因**: MySQL 未运行或配置错误
**解决**: 检查 MySQL 状态和 .env 配置

### 问题: 静态文件 404
**原因**: Nginx 配置错误
**解决**: 检查 Nginx 配置中的 static 路径
```

---

### 任务 4.3.2-4.3.5: 其他部署文档

类似地编写 Docker 部署指南、环境变量说明、安全检查清单、监控告警指南。

---

## 任务 4.4: 项目文档

### 任务 4.4.1: 重写 README.md

**输出文件**: `README.md`

**内容结构**:

```markdown
# 酒店管理系统

一个基于 Flask 的酒店管理系统，支持用户注册、登录、入住、退房、服务请求等功能。

## 功能特性

- 用户注册和登录
- 房间入住和退房
- 服务请求（清洁/医疗）
- 公告管理
- 管理员后台
- CSV 批量导入用户

## 快速开始

### 使用 Docker

```bash
docker-compose up -d
```

### 手动安装

```bash
# 克隆项目
git clone <repository-url>
cd hotelGitHub

# 创建虚拟环境
python -m venv venv
source venv/bin/activate  # Linux/Mac
# venv\Scripts\activate  # Windows

# 安装依赖
pip install -r requirements.txt

# 配置数据库
mysql -uroot -p hotel < hotel.sql

# 设置环境变量
export SECRET_KEY=your-secret-key
export DB_PASSWORD=your-password

# 启动应用
python run.py
```

访问 http://localhost:5000

## 文档

- [快速开始](docs/QUICKSTART.md)
- [开发环境搭建](docs/DEVELOPMENT.md)
- [API 文档](docs/API.md)
- [数据库设计](docs/DATABASE.md)
- [部署指南](DEPLOY.md)

## 贡献

请参阅 [CONTRIBUTING.md](CONTRIBUTING.md)

## 许可证

MIT License
```

---

### 任务 4.4.2-4.4.4: 其他项目文档

类似地编写 CONTRIBUTING.md、CHANGELOG.md，更新 .gitignore。

---

## 验证清单

- [ ] 新开发者能按文档 5 分钟启动项目
- [ ] 文档中的命令都能正常执行
- [ ] 部署文档经过实际测试
- [ ] 所有环境变量都有说明
- [ ] API 文档与实际接口一致
- [ ] 数据库文档与实际表结构一致

---

## 执行顺序

1. **任务 4.1**: 开发环境文档
2. **任务 4.2**: 调试工具文档
3. **任务 4.3**: 生产部署文档
4. **任务 4.4**: 项目文档

---

*完成时间预估: 2-3天*
