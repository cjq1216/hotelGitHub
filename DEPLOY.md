# 部署指南

## Docker 部署（推荐）

### 前提条件

- Docker
- 已安装并运行的 MySQL 5.5+（或 MariaDB）

### 快速开始（Docker Compose）

```bash
# 1. 配置环境变量
cp .env.example .env.production
# 编辑 .env.production，填写数据库连接信息和 SECRET_KEY

# 2. 构建并启动容器
docker-compose up -d --build

# 3. 首次部署需初始化数据库
docker exec -it hotel-app mysql -h DB地址 -u DB用户 -p DB名 < hotel.sql
```

### 手动 Docker 部署

```bash
# 1. 配置环境变量
cp .env.example .env.production
# 编辑 .env.production，填写数据库连接信息和 SECRET_KEY

# 2. 构建镜像
docker build -t hotel-app .

# 3. 启动容器（挂载配置文件）
docker run -d \
  --name hotel-app \
  -v $(pwd)/.env.production:/app/.env.production:ro \
  -e FLASK_ENV=production \
  -e FLASK_DEBUG=false \
  -p 5000:5000 \
  hotel-app

# 4. 首次部署需初始化数据库
docker exec -it hotel-app mysql -h DB地址 -u DB用户 -p DB名 < hotel.sql
```

### 访问

- 首页：http://localhost:5000
- 默认管理员：admin / admin

### 常用命令

```bash
# Docker Compose 命令
docker-compose logs -f hotel-app          # 查看日志
docker-compose restart hotel-app          # 重启
docker-compose stop hotel-app             # 停止
docker-compose down                       # 停止并删除容器

# Docker 命令
docker logs -f hotel-app          # 查看日志
docker restart hotel-app          # 重启
docker stop hotel-app             # 停止
docker rm hotel-app               # 删除容器
```

### 更新部署

```bash
# Docker Compose 方式
git pull
docker-compose up -d --build

# 手动 Docker 方式
git pull
docker build -t hotel-app .
docker stop hotel-app && docker rm hotel-app
docker run -d \
  --name hotel-app \
  -v $(pwd)/.env.production:/app/.env.production:ro \
  -e FLASK_ENV=production \
  -e FLASK_DEBUG=false \
  -p 5000:5000 \
  hotel-app
```

### 环境变量

| 变量名 | 必需 | 说明 | 默认值 |
|--------|------|------|--------|
| SECRET_KEY | 是 | Flask 密钥 | 无（必须设置） |
| DB_HOST | 否 | 数据库地址 | 127.0.0.1 |
| DB_PORT | 否 | 数据库端口 | 3306 |
| DB_USER | 否 | 数据库用户 | root |
| DB_PASSWORD | 否 | 数据库密码 | 123456 |
| DB_NAME | 否 | 数据库名 | hotel |
| FLASK_ENV | 否 | 环境类型 | development |
| FLASK_DEBUG | 否 | 调试模式 | false |

### 生产环境注意事项

1. **安全配置**
   - 必须修改 `SECRET_KEY` 为强随机字符串
   - 必须修改数据库密码
   - 建议使用独立的数据库用户，限制权限

2. **性能优化**
   - 默认使用 4 个 gunicorn worker，可根据 CPU 核心数调整
   - 如需调整，修改 Dockerfile 中的 `--workers` 参数

3. **日志管理**
   - 应用日志输出到标准输出，可通过 `docker logs` 查看
   - 建议配置日志收集系统（如 ELK Stack）

4. **数据库初始化**
   - 首次部署必须执行数据库初始化
   - 后续更新无需重复执行

5. **配置文件管理**
   - `.env.production` 文件包含敏感信息，不要提交到版本库
   - 建议使用配置管理工具或密钥管理服务
   - 容器启动时会自动加载 `/app/.env.production` 文件

### 故障排查

1. **容器无法启动**
   - 检查日志：`docker logs hotel-app`
   - 确认 `.env.production` 文件存在且配置正确

2. **数据库连接失败**
   - 确认数据库服务已启动
   - 检查数据库连接信息是否正确
   - 确认数据库用户有访问权限

3. **配置文件未生效**
   - 确认 `FLASK_ENV=production` 已设置
   - 确认 `.env.production` 文件已正确挂载
   - 检查容器内文件：`docker exec -it hotel-app cat /app/.env.production`
