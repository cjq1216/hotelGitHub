# 酒店管理系统

基于 Flask + Vue 3 + Tailwind CSS 的酒店管理系统，支持多角色协作、房间管理、服务请求、公告通知等功能。

---

## 业务简介

本系统面向中小型酒店/民宿场景，覆盖住客入住、退房、服务请求、清洁/医疗响应、公告通知、管理员全局管控等核心流程。所有前端页面通过 Vue 3 SPA 实现，后端提供 RESTful JSON API，支持移动端自适应。

**核心业务流程：**

```
管理员创建用户/办理入住 → 住客入住后可提交服务请求 → 清洁/医务人员接单处理 → 管理员全局监控
```

---

## 角色体系

| 角色 | 编号 | 说明 |
|------|------|------|
| 住客 | 0 | 可自行注册，或由管理员创建 |
| 清洁工 | 1 | 由管理员创建，负责处理清洁服务请求 |
| 医务人员 | 2 | 由管理员创建，负责处理医疗服务请求 |
| 管理员 | 10 | 首个账号由部署人员创建，拥有系统管理权限 |

---

## 角色功能详解

### 住客（角色 0）

| 功能 | 说明 |
|------|------|
| 自行注册 | 启用自助注册后，可用姓名、身份证号、手机号和密码注册；团号由管理员分配 |
| 入住/退房 | 可申请入住空房间，也可主动退房 |
| 服务请求 | 入住后可提交清洁或医疗服务请求 |
| 服务记录 | 查看自己的服务请求历史，可取消尚未处理且允许取消的请求 |
| 修改密码 | 修改登录密码 |
| 查看公告 | 查看面向所有登录用户的公告 |
| 个人资料 | 查看和修改姓名、手机号 |
| 团员管理 | 有团号的住客可查看本团姓名与房间、添加本团住客；不展示证件号和手机号 |

### 清洁工（角色 1）

| 功能 | 说明 |
|------|------|
| 清洁工作台 | 登录后直接看到两类任务：退房待清洁房间、住客清洁服务请求 |
| 标记清洁完成 | 对待清洁房间一键标记完成 |
| 处理服务请求 | 对住客提交的清洁服务请求逐条完成 |
| 查看公告 | 查看面向所有登录用户或工作人员的公告 |
| 修改密码 | 修改登录密码 |

### 医务人员（角色 2）

| 功能 | 说明 |
|------|------|
| 医疗管理 | 查看并处理住客提交的医疗服务请求 |
| 服务记录 | 查看医疗服务的历史记录 |
| 查看公告 | 查看面向所有登录用户或工作人员的公告 |
| 修改密码 | 修改登录密码 |

### 管理员（角色 10）

| 功能 | 说明 |
|------|------|
| 数据总览 | 实时仪表盘：住客统计、入住率、服务处理统计、按楼栋房间分布、近 7 天趋势图（自动刷新） |
| 用户管理 | 分页搜索、创建、编辑、删除用户，管理团号与自助注册开关 |
| 房间管理 | 按楼栋、状态分页筛选，可自动分房或指定干净空房；支持代办退房和标记已清洁 |
| 公告管理 | 发布、编辑、删除公告并设置可见范围 |
| 服务记录 | 查看所有服务请求（清洁/医疗），包含状态、时间、完成时间 |
| CSV 导入 | 按模板批量导入住客，每条记录填写初始密码 |

---

## 公告可见范围

| 类型值 | 含义 | 可见角色 |
|--------|------|----------|
| 0 | 所有登录用户 | 住客、清洁工、医务人员、管理员 |
| 1 | 工作人员可见 | 清洁工、医务人员、管理员 |
| 2 | 仅管理员 | 仅管理员 |

---

## 技术栈

| 层级 | 技术 |
|------|------|
| 后端 | Python 3.12 / Flask 3 / Flask-Login / Flask-SQLAlchemy / Flask-WTF（CSRF）/ Flask-Limiter（限流） |
| 前端 | Vue 3 SPA（无构建步骤），Vue Router / Axios / Chart.js / Tailwind 全部本地化于 `app/static/vendor/`，离线可用 |
| 数据库 | MySQL 8 / MariaDB 10.11，Alembic 迁移（启动时自动升级到最新版本） |
| 部署 | Docker Compose + Gunicorn，同宿主 HTTPS 反向代理 |

---

## 本地开发

准备 Python 3.12、MySQL 8 或 MariaDB 10.11。

```bash
python -m venv .venv
# Windows PowerShell：.venv\Scripts\Activate.ps1
# Linux/macOS：source .venv/bin/activate
pip install -r requirements.txt

cp .env.example .env.development
# 编辑 .env.development：填入 DB_USER、DB_PASSWORD 和强随机 SECRET_KEY。
# 先创建空数据库（见 DEPLOY.md），启动时 Alembic 自动建表并预置房间。
flask --app run create-admin
flask --app run run
```

访问 <http://127.0.0.1:5000>，使用刚创建的管理员账号登录。新库没有默认账号。

运行回归测试（SQLite 内存库，不需要 MySQL）：

```bash
python -m unittest tests.test_hotel
```

### 常见问题

- **mysqlclient 安装失败**：需要先安装系统依赖
  - Windows：优先使用 Python 3.12 对应的预编译 wheel
  - Debian/Ubuntu：`sudo apt-get install python3-dev default-libmysqlclient-dev build-essential pkg-config`
  - macOS：`brew install mysql-client pkg-config`（必要时将该客户端的 `lib/pkgconfig` 目录加入 `PKG_CONFIG_PATH`）
- **端口被占用**：`flask --app run run --port 5001`

---

## Docker 部署（生产）

详见 [部署指南](DEPLOY.md)：DDL 与初始数据全部由 Alembic 版本脚本管理，应用启动时自动把空库升级到最新结构；不要导入旧 `hotel.sql`，旧数据不做保留迁移。

管理员从同一个 SPA 登录，不再使用旧 Flask-Admin 入口。`/healthz` 检查数据库连接和表结构；`/api` 的写请求需要 CSRF 令牌，退出登录使用 POST；登录/注册有请求频率限制。

同一房间不能分配给多个住客；退房后完成清洁才可再次分配。服务请求随请求人而不是房号归属，换住客不会共享历史。

---

## 项目结构

```
hotelGitHub/
├── app/
│   ├── __init__.py          # 应用工厂：配置、CSRF、限流、健康检查、SPA 入口
│   ├── api/
│   │   ├── __init__.py      # 全部 /api JSON 路由
│   │   ├── inputs.py        # 集中入参校验（InputError → HTTP 400）
│   │   └── model.py         # 数据模型（User/Hotel/Service/Notice/Config）
│   ├── cli.py               # create-admin / set-password / db-upgrade 命令
│   ├── dbmigrate.py         # Alembic 程序化入口（启动时自动 upgrade head）
│   ├── extensions.py        # Flask-Limiter 实例与认证限流
│   ├── templates/
│   │   ├── base.html        # 基础模板（引用本地静态资源）
│   │   └── app.html         # Vue SPA 入口
│   └── static/
│       ├── css/app.css      # 设计令牌与组件样式
│       ├── js/
│       │   ├── api.js       # Axios 封装、CSRF 刷新、Toast
│       │   ├── store.js     # 会话状态
│       │   └── app.js       # Vue 组件、路由、全部页面
│       ├── vendor/          # Vue/Router/Axios/Chart.js 本地化 + Tailwind 离线编译产物
│       └── template.csv     # CSV 批量导入模板
├── migrations/              # Alembic 版本迁移（DDL+DML，禁止改历史版本）
├── tests/                   # unittest 业务回归（SQLite 内存库）
├── alembic.ini              # Alembic 配置
├── .env.example             # 不含真实凭据的配置示例
├── requirements.txt         # Python 依赖
├── run.py                   # dotenv 加载与 WSGI 入口
├── Dockerfile               # 生产镜像（Gunicorn）
├── docker-compose.yml       # Compose 编排（仅发布 127.0.0.1:5000）
├── DEPLOY.md                # 生产部署指南
└── README.md
```

遗留文件说明：`hotel.sql`（旧版 dump，仅作历史存档，勿导入）、`config.ini`（与本项目无关的旧 uwsgi 配置）、`order-state.txt`（描述代码中不存在的订单状态）均不参与部署与运行。

---

## 许可证

MIT License，全文见 [LICENSE](LICENSE)。第三方前端库许可证见 `app/static/vendor/LICENSES.txt`。
