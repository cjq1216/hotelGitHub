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
| 住客 | 0 | 可自行注册，或由管理员/团长创建 |
| 清洁工 | 1 | 由管理员创建，负责处理清洁服务请求 |
| 医务人员 | 2 | 由管理员创建，负责处理医疗服务请求 |
| 管理员 | 10 | 预置账号，系统最高权限 |

---

## 角色功能详解

### 住客（角色 0）

| 功能 | 说明 |
|------|------|
| 自行注册 | 填写姓名、身份证号、手机号、密码即可注册（团号选填） |
| 入住/退房 | 可申请入住空房间，也可主动退房 |
| 服务请求 | 入住后可提交清洁或医疗服务请求 |
| 服务记录 | 查看自己的服务请求历史，可取消未处理的请求 |
| 修改密码 | 修改登录密码 |
| 查看公告 | 查看"客人可见"和"工作人员可见"的公告 |
| 个人资料 | 查看和修改姓名、手机号 |
| 团员管理 | 同一团号的住客可互相添加团员、导入团员 CSV |

### 清洁工（角色 1）

| 功能 | 说明 |
|------|------|
| 清洁工作台 | 登录后直接看到两类任务：退房待清洁房间、住客清洁服务请求 |
| 标记清洁完成 | 对待清洁房间一键标记完成 |
| 处理服务请求 | 对住客提交的清洁服务请求逐条完成 |
| 查看公告 | 查看"客人可见"和"工作人员可见"的公告 |
| 修改密码 | 修改登录密码 |

### 医务人员（角色 2）

| 功能 | 说明 |
|------|------|
| 医疗管理 | 查看并处理住客提交的医疗服务请求 |
| 服务记录 | 查看自己处理过的医疗服务历史 |
| 查看公告 | 查看"客人可见"和"工作人员可见"的公告 |
| 修改密码 | 修改登录密码 |

### 管理员（角色 10）

| 功能 | 说明 |
|------|------|
| 数据总览 | 实时仪表盘：住客统计、入住率、服务处理统计、按楼栋房间分布、近 7 天趋势图（自动刷新） |
| 用户管理 | 查看/搜索/筛选所有用户，手动添加任意角色用户，编辑用户信息，删除用户 |
| 房间管理 | 查看所有房间状态（已入住/空闲/待清洁），按楼栋/状态筛选，为游客办理入住（身份证号关联或自动新增），为游客办理退房，标记房间清洁 |
| 公告管理 | 发布/编辑/删除公告，设置三种可见范围（客人可见/工作人员可见/仅管理员） |
| 服务记录 | 查看所有服务请求（清洁/医疗），包含状态、时间、完成时间 |
| CSV 导入 | 批量导入住客用户（从 CSV 文件） |

---

## 公告可见范围

| 类型值 | 含义 | 可见角色 |
|--------|------|----------|
| 0 | 客人可见 | 住客、清洁工、医务人员、管理员 |
| 1 | 工作人员可见 | 清洁工、医务人员、管理员 |
| 2 | 仅管理员 | 仅管理员 |

---

## 技术栈

| 层级 | 技术 |
|------|------|
| 后端 | Python 3.9+ / Flask / Flask-Login / Flask-SQLAlchemy |
| 前端 | Vue 3 / Vue Router 4 / Tailwind CSS (CDN) / Axios / Chart.js |
| 数据库 | MySQL 5.5+ / MariaDB |
| 部署 | Docker |

---

## 默认账号

| 角色 | 身份证号 | 密码 |
|------|----------|------|
| 管理员 | admin | admin |

---

## 快速启动（本地开发）

### 前提条件

- Python 3.9+
- MySQL 5.5+ 或 MariaDB

### 步骤

```bash
# 1. 克隆项目
git clone <repository-url>
cd hotelGitHub

# 2. 创建虚拟环境
python -m venv venv
venv\Scripts\activate        # Windows
source venv/bin/activate     # Linux/Mac

# 3. 安装依赖
pip install -r requirements.txt

# 4. 配置环境变量
cp .env.example .env.development
# 编辑 .env.development，修改 DB_PASSWORD 为你的数据库密码

# 5. 创建数据库并导入数据
mysql -uroot -p -e "CREATE DATABASE hotel CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci"
mysql -uroot -p hotel < hotel.sql

# 6. 启动
python run.py
```

访问 http://localhost:5000，默认管理员：admin / admin

### 常见问题

- **mysqlclient 安装失败**：需要先安装系统依赖
  - Windows：安装 [Visual C++ Build Tools](https://visualstudio.microsoft.com/visual-cpp-build-tools/)
  - Linux：`sudo apt-get install python3-dev default-libmysqlclient-dev build-essential`
  - Mac：`brew install mysql-connector-c`
- **端口被占用**：修改 `run.py` 中的端口号，或关闭占用 5000 端口的进程

---

## Docker 部署（生产）

### 1. 准备环境变量

```bash
cp .env.example .env.production
```

编辑 `.env.production`，修改数据库连接信息：

```ini
FLASK_ENV=production
SECRET_KEY=your-secret-key
DB_HOST=你的MySQL地址
DB_PORT=3306
DB_USER=hotel_user
DB_PASSWORD=你的密码
DB_NAME=hotel
```

### 2. 构建镜像

```bash
docker build -t hotel-app .
```

### 3. 启动容器

```bash
docker run -d \
  --name hotel \
  --env-file .env.production \
  -p 5000:5000 \
  hotel-app
```

### 4. 初始化数据库（首次部署）

```bash
docker exec -it hotel mysql -h 你的MySQL地址 -u hotel_user -p hotel < hotel.sql
```

### 5. 访问

- 首页：http://localhost:5000
- 默认管理员：admin / admin

### 常用命令

```bash
docker logs -f hotel          # 查看日志
docker restart hotel          # 重启
docker stop hotel             # 停止
docker rm hotel               # 删除容器
```

### 更新部署

```bash
git pull
docker build -t hotel-app .
docker stop hotel && docker rm hotel
docker run -d --name hotel --env-file .env.production -p 5000:5000 hotel-app
```

---

## 环境变量

| 变量名 | 必需 | 说明 | 默认值 |
|--------|------|------|--------|
| SECRET_KEY | 是 | Flask 密钥 | 1frMFuWRVPV1 |
| DB_HOST | 否 | 数据库地址 | 127.0.0.1 |
| DB_PORT | 否 | 数据库端口 | 3306 |
| DB_USER | 否 | 数据库用户 | root |
| DB_PASSWORD | 否 | 数据库密码 | 123456 |
| DB_NAME | 否 | 数据库名 | hotel |

---

## 项目结构

```
hotelGitHub/
├── app/
│   ├── __init__.py          # 应用初始化、数据库配置、CSRF
│   ├── api/
│   │   ├── __init__.py      # 所有 API 路由
│   │   └── model.py         # 数据模型（User/Hotel/Service/Notice/Config）
│   ├── route/
│   │   ├── user.py          # 页面路由（SPA 入口）
│   │   └── admin.py         # Flask-Admin 后台
│   ├── templates/
│   │   ├── base.html        # 基础模板（CDN 引入）
│   │   └── app.html         # Vue SPA 入口
│   └── static/
│       ├── css/app.css      # 自定义样式
│       └── js/
│           ├── api.js       # Axios 封装、拦截器
│           ├── store.js     # 响应式状态管理
│           └── app.js       # Vue 组件、路由、全部页面
├── .env.production          # 生产环境配置
├── requirements.txt         # Python 依赖
├── run.py                   # 应用入口
├── hotel.sql                # 数据库初始化脚本
├── Dockerfile               # Docker 镜像配置
└── README.md
```

---

## 许可证

MIT License
