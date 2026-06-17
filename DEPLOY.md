# 部署指南

## Docker 部署（推荐）

### 前提条件

- Docker
- 已安装并运行的 MySQL 5.5+（或 MariaDB）

### 步骤

```bash
# 1. 配置环境变量
cp .env.example .env.production
# 编辑 .env.production，填写数据库连接信息和 SECRET_KEY

# 2. 构建镜像
docker build -t hotel-app .

# 3. 启动容器
docker run -d \
  --name hotel \
  --env-file .env.production \
  -p 5000:5000 \
  hotel-app

# 4. 首次部署需初始化数据库
docker exec -it hotel mysql -h DB地址 -u DB用户 -p DB名 < hotel.sql
```

### 访问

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

### 环境变量

| 变量名 | 必需 | 说明 | 默认值 |
|--------|------|------|--------|
| SECRET_KEY | 是 | Flask 密钥 | 1frMFuWRVPV1 |
| DB_HOST | 否 | 数据库地址 | 127.0.0.1 |
| DB_PORT | 否 | 数据库端口 | 3306 |
| DB_USER | 否 | 数据库用户 | root |
| DB_PASSWORD | 否 | 数据库密码 | 123456 |
| DB_NAME | 否 | 数据库名 | hotel |
