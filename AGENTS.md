# AGENTS.md

> 酒店管理系统。Python 3.12 + Flask 3 + Flask-Login + Flask-SQLAlchemy + Alembic + MySQL (`mysqlclient`)。
> 前端为 Vue 3 SPA（无构建步骤），全部静态资源本地化在 `app/static/vendor/`，禁止重新引入 CDN。
> 本文件只记"不看代码就发现不了"的事实。历史版描述的是 2026-11 之前的旧系统，旧 Flask-Admin、
> `app/route/`、`app/api/util.py`、`/api/clear_database`、明文密码均已删除，勿按旧描述行事。

## 启动

```bash
pip install -r requirements.txt
# 先建空库: CREATE DATABASE hotel CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
flask --app run create-admin      # 交互创建首个管理员（启动时自动跑 Alembic 迁移）
python run.py                     # 本地开发，仅监听 127.0.0.1:5000
```

生产必需环境变量：`SECRET_KEY`、`DB_USER`、`DB_PASSWORD`（可为空串但必须存在）；
可选：`DB_HOST/DB_PORT/DB_NAME/SESSION_COOKIE_SECURE/TRUSTED_PROXY_HOPS/RATELIMIT_STORAGE_URI`。
`run.py` 按 `FLASK_ENV` 加载 `.env.<flask_env>`（override=True，文件值优先于进程值）。

## 数据库迁移（唯一 DDL/DML 入口）

- `migrations/versions/0001_initial.py`：全部表结构 + A/B/C 181 间房间 + `ban=0` 种子。
- `migrations/versions/0002_stay_and_service_ownership.py`：checkin_at、requester_id、单房单人唯一约束。
- 应用启动时 `create_app()` 自动 `upgrade head`（MySQL 下用 GET_LOCK 串行化，见 `app/dbmigrate.py`）。
- **必须用 `engine.begin()` 提交**：MySQL DDL 隐式提交而 `alembic_version` 写入在事务内，
  用 `connect()` 会在退出时回滚版本标记，导致重启重跑迁移报 Duplicate column（已踩过）。
- 不要恢复使用 `hotel.sql`（仅存档，勿导入）。新结构改动一律新增版本文件，不改历史文件。

## 目录与入口

- `app/__init__.py`：应用工厂 `create_app(config=None)`；测试注入 config 跳过迁移与环境变量。
- `app/api/__init__.py`：全部 `/api` JSON 接口；`app/api/inputs.py`：集中入参校验（InputError→400）。
- `app/cli.py`：`create-admin` / `set-password` / `db-upgrade`。
- `app/static/js/app.js`：所有 Vue 组件与路由（单文件 SPA）；`store.js` 会话状态；`api.js` Axios+CSRF。
- `app/templates/` 仅剩 `base.html`/`app.html`；其余旧服务端模板已删除。

## 业务约定

- `User.role`：0 住客 / 1 清洁 / 2 医疗 / 10 管理员；登录账号是 `id_card`（住客为 18 位证件号，员工可为自定义账号）。
- 房间状态：`check=1` 已入住；`check=0,clean=1` 空闲可分配；`check=0,clean=0` 待清洁。退房后置待清洁，须清洁完成才能再分配。
- `user.hotel_id` 有唯一索引：一房一人。服务按 `requester_id` 归属，不按房号。
- `Service.type` 1 清洁 / 2 医疗；`finish` 0 待处理 / 1 已完成 / 2 已取消。
- `Notice.type` 0 所有登录用户 / 1 工作人员及管理员 / 2 仅管理员。
- `Config.key='ban'` 非 0 禁止自助注册；管理端开关走 `/api/admin/settings`。
- 时间统一 `Asia/Shanghai` 墙钟（`model.local_now()`），DATETIME 存库；勿改回服务器时区。

## 前端契约（改后端必对照）

- 写请求都要 `X-CSRFToken`（meta 标签 + `/api/csrf` 刷新，400 `code:'csrf_failed'` 时前端自动重试一次）。
- 错误用真实 HTTP 状态码（400/401/403/409）+ `{error:true,msg}`；列表接口带 `pagination:{page,pages,total,per_page}`。
- 退出是 `POST /api/logout`；`/healthz` 探测 DB 连接与 0002 列存在性。
- Tailwind 是离线编译产物 `app/static/vendor/tailwind-3.4.17.css`，改 app.js 里的工具类后必须重新编译：
  `npx tailwindcss@3.4.17 -i input.css -o app/static/vendor/tailwind-3.4.17.css --minify`，
  其中 input.css 为 `@tailwind base;` + `@tailwind utilities;`，content 指向
  `app/static/js/*.js` 与 `app/templates/{base,app}.html`，theme 需保留 primary 色阶（50–900）。

## 安全红线

- 密码必须 `set_password`（werkzeug hash），任何接口不得回传密码字段。
- 团员列表只返回姓名/房间，不得回传证件号、手机号。
- CSV 导入仅管理员，≤200 行，逐行校验并整批回滚；模板五列：姓名,身份证号,手机号,团号,初始密码。
- 登录/注册/团员添加有 Flask-Limiter 限额；多实例部署必须配 `RATELIMIT_STORAGE_URI`（Redis），
  否则保持 gunicorn 单 worker（Dockerfile 已固定 `--workers 1 --threads 4 --preload`）。

## 测试

- `python -m unittest tests.test_hotel`：SQLite 内存库，覆盖入住/退房/清洁/服务归属/CSRF/CSV/权限。
- 无 CI；改 API 契约时同步更新该测试与上面"前端契约"。

## Docker

- `docker compose build && docker compose up -d`；仅发布 `127.0.0.1:5000`，HTTPS 由宿主反代终止。
- `.env.production` 经 `env_file` 注入，不挂载进镜像；`.dockerignore` 已排除敏感与无关文件。

## 不要做的事

- 不要恢复 `/api/clear_database` 或任何 drop_all 初始化路径。
- 不要在模板里重新引入 CDN（服务器可能离线）。
- 不要手工改库结构绕过 Alembic；`alembic_version` 表是唯一事实源。
