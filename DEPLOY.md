# 部署指南

## 前提

- Docker Engine、Docker Compose 2.30+（支持 `env_file.format: raw`）。
- 已有独立的 MySQL 8 或 MariaDB 10.11；应用容器与运行主机都能访问它。数据库不要暴露到公网。
- 数据库账号需要对目标库执行 DDL（建表/索引/外键）的权限；首次启动时应用会自动运行 Alembic 迁移建库。
- 生产环境用同宿主反向代理终止 HTTPS；Compose 默认只在宿主 `127.0.0.1:5000` 发布应用。

## 1. 解包并配置

在服务器将发布 tar 解压到新目录，从该目录执行下述命令。升级时保留旧部署、数据库备份以及旧 `.env.production`，将既有生产配置复制到新目录再按下表补齐，**不要**用示例覆盖真实配置。首次部署才从 `.env.example` 复制并填写 `.env.production`。配置文件仅运维账号可读（Unix 可执行 `chmod 600 .env.production`）；不提交、不放进发布包或镜像。Compose 按原样注入变量，不挂载文件；生产文件用 `KEY=value`，不要给值加引号，也不要在行尾加注释。从原先由 dotenv 读取的文件复制时，检查并去掉原本仅用于转义或插值的语法，确保传给应用的实际值不变。注意：在宿主机直接用 `python run.py` 运行时，`.env.<FLASK_ENV>` 文件会以 override 方式覆盖进程中同名变量；容器镜像内不含 dotenv 文件，以 Compose 注入的环境变量为准。

| 变量 | 必需 | 默认值和说明 |
|------|------|-------------|
| `DB_USER` | 是 | 独立应用账号，无默认值 |
| `DB_PASSWORD` | 是 | 无默认值；生产使用强密码 |
| `SECRET_KEY` | 是 | 无默认值；首次生成强随机密钥（如 `openssl rand -hex 32`）；从未配置或曾用公开默认值时必须更换，换密钥会使已有会话失效 |
| `DB_HOST` | 否 | `127.0.0.1`；容器中这是容器自己，不是宿主数据库地址 |
| `DB_PORT` | 否 | `3306` |
| `DB_NAME` | 否 | `hotel` |
| `FLASK_ENV` | 否 | 镜像默认 `production`，本地默认 `development`；用于选择 dotenv 文件 |
| `FLASK_DEBUG` | 否 | `false`；生产不要开启 |
| `SESSION_COOKIE_SECURE` | 否 | `false`；生产通过 HTTPS 访问时必须设为 `true` |
| `TRUSTED_PROXY_HOPS` | 否 | `0`；仅在应用端口受保护且可信反向代理覆盖转发头时，按实际拓扑设置（下例为 `1`） |
| `RATELIMIT_STORAGE_URI` | 否 | `memory://`；多进程或多副本必须配置共享 Redis（例如 `rediss://redis.internal:6379/0`），保持内网访问并按需启用认证 |

默认 Gunicorn 为单 worker、4 线程，同一进程共享内存限流计数；重启会重置。只有在配置共享 Redis 后才应增加 worker 或副本数。

## 2. 数据库迁移（Alembic 自动执行）

数据库结构（DDL）与初始数据（DML）全部由 Alembic 版本脚本管理，位于 `migrations/versions/`：

- `0001_initial`：创建 `config`、`hotel`、`notice`、`service`、`user` 表，预置空闲且已清洁的 A/B/C 房间和 `ban=0` 注册开关；不含任何账号或历史数据。
- `0002_stay_and_service_ownership`：增加入住时间、服务请求人字段、同一房间单人占用唯一约束与房态查询索引。

应用每次启动（`docker compose up` 或 `python run.py`）都会自动按版本顺序升级到最新结构，等价于 Flyway 的 migrate-on-start；已应用的版本记录在库内 `alembic_version` 表，重复启动不会重复执行。多实例同时启动时通过 MySQL 咨询锁串行化。也可手动执行：

```bash
docker compose run --rm hotel-app flask --app run db-upgrade
```

首次部署先创建空数据库（账号需具备该库的 DDL 权限）：

```sql
CREATE DATABASE hotel CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

然后直接启动应用即可自动建库。**不要导入旧 `hotel.sql`**；旧库数据不做保留迁移，如需沿用的数据请在业务侧核对后通过 SPA 的用户管理重新录入。若目标库中残留旧版无迁移记录的结构表，先确认可清空，再 `DROP` 这些表后重启，让 Alembic 从 0001 完整执行；迁移中断时保持应用停止，按报错处理或从备份恢复后重试，不要手工补表。

## 3. 构建、管理账号并启动

```bash
docker compose build --pull hotel-app
```

新库没有默认账号。`create-admin` 在导入应用时会自动完成 Alembic 迁移，交互输入管理员姓名、登录账号及密码即可；开放公网访问前必须先用它创建首个管理员：

```bash
docker compose run --rm hotel-app flask --app run create-admin
```

轮换管理员密码时把 `ADMIN_ACCOUNT` 换成实际登录账号，密码按提示输入，不传入命令行：

```bash
docker compose run --rm hotel-app flask --app run set-password ADMIN_ACCOUNT
```

应用启动与检查：

```bash
docker compose up -d hotel-app
docker compose ps
docker compose logs --tail=100 hotel-app
curl --fail http://127.0.0.1:5000/healthz
```

`/healthz` 探测实际数据库连接及所需 schema；非成功响应需查容器日志、数据库连通性和 Alembic 迁移输出，不是通过重建容器就能修复。修改 `.env.production` 后用 `docker compose up -d --force-recreate hotel-app` 重新注入变量，单纯 `restart` 不会载入新配置。

## 4. 接入 HTTPS 反向代理

为正式域名配置证书，HTTP 重定向到 HTTPS。将同宿主代理的上游指向 `http://127.0.0.1:5000`，不要向公网开放 `5000` 或数据库端口。仅当此反向代理是唯一入站路径、且会覆盖客户端提供的转发头时，才设置 `TRUSTED_PROXY_HOPS=1`。单层 Nginx 的 HTTPS 虚拟主机示例：

```nginx
location / {
    proxy_pass http://127.0.0.1:5000;
    proxy_set_header Host $host;
    proxy_set_header X-Forwarded-For $remote_addr;
    proxy_set_header X-Forwarded-Proto $scheme;
    proxy_set_header X-Forwarded-Host $host;
    proxy_set_header X-Forwarded-Port $server_port;
}
```

确认 `SESSION_COOKIE_SECURE=true`。通过 HTTPS 验证管理员登录、实际客户端限流以及 SPA 导航；反向代理应将 SPA 路径和 `/api` 都转给应用。

## 升级后的业务变化

- 旧 Flask-Admin 后台不再提供入口，管理员从同一个 SPA 登录。`/api` 的写请求需要 CSRF 令牌，退出登录使用 POST。
- 入住时间独立记录；同一房间不能同时分给两名住客。退房后的房间需完成清洁才能再次分配。
- 服务请求按请求人而非房号归属；换住客不泄露旧住客记录。匿名历史不归给新住客，删除账号后保留服务记录但清除请求人关联。
- 自助注册不再允许填写团号；管理员可分配团号、关闭注册或按新版 CSV 模板批量导入，并为每条记录指定初始密码。
