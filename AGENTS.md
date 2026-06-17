# AGENTS.md

> 酒店管理系统。Python 3.9 + Flask + Flask-Login + Flask-Admin + Flask-SQLAlchemy + MySQL (`mysqlclient`)。
>
> 本文件只记"不看代码就发现不了"的事实,改之前先读对应行号。

## 启动

```bash
pip install -r requirements.txt          # mysqlclient 需系统装 default-libmysqlclient-dev / gcc / pkg-config,见 Dockerfile
mysql -uroot -p hotel < hotel.sql        # 首次初始化,或改用 /api/clear_database (见"安全陷阱")
python run.py                            # debug=True, 监听 0.0.0.0:5000
```

环境变量(都有默认值,见 `app/__init__.py:13-19`):`SECRET_KEY`、`DB_HOST`、`DB_USER`、`DB_PASSWORD`、`DB_NAME`。

## 目录与入口

- `run.py` → 导入 `app` 包;WSGI callable 是 `app` (`app = Flask(__name__)`,`app/__init__.py:12`)
- `app/route/user.py` 蓝图名 **`apple`**,前缀 `/user/*`
- `app/route/admin.py` Flask-Admin,前缀 `/admin/*`
- `app/api/__init__.py` 蓝图名 `api`,前缀 `/api/*`
- `app/api/model.py` 模型:`User` / `Hotel` / `Service` / `Notice` / `Config`
- `app/api/util.py` 工具:验证码目录、UA 识别、网易云信短信(硬编码 `APP_KEY`/`APP_SECRET`,`util.py:10-11`)
- `app/templates/`、`app/static/`(含 jQuery 1.11.3、Bootstrap)
- `hotel.sql` MariaDB 5.5 dump,5.5+ 可用
- `DEPLOY.md` 完整 Docker 部署流程

## 路由速查

- `/` 首页(开放)
- `/user/{login,regist,checkin,service,checkclean,checkgroup,checkmedical,changepw,notice,logout}`
- `/api/{login,regist,logout,check_in,check_out,service,changepw,enter,clear_database}`
- `/admin/...` Flask-Admin,要求 `current_user.role == 10`

## 业务约定

- `User.id_card` 既是登录账号也是业务字段:`user.py:29-30` 用 `id_card[0]` 当楼栋(block)、`id_card[1]` 当房号百位
- `User.role`: `10` = 管理员,`0` = 普通用户
- `Service.type`: `1` = 清洁,`2` = 医疗
- `Notice.type`: `0` 普通用户可见,`1` 管理员可见
- `Config` 表 `key='ban'`,值非 0 即禁止注册
- 房间分配:`check_in` 找 `check=False and clean=True` 的第一间
- 订单状态码见 `order-state.txt`(0 未接 / 1 已接待付款 / 2 已付待返款 / 3 已返待评价 / 4 已评待确认 / 5 已确认,`1x` 申诉中)。**代码里没有 Order 模型**,这份文档描述的是外部/规划中的状态,与本仓库代码不同步

## 跨蓝图耦合(改了会断)

- `app/api/__init__.py:20,30,32,42,45,51,99,115,117,119` 全用 `url_for('apple.xxx')`,**不要改 `user.py` 里的蓝图名 `apple`**
- `app/route/admin.py:43` 的 `inaccessible_callback` 写 `url_for('.login')` —— 这是 admin 蓝图内的 `login`,**但 admin 没注册 `login` 端点**;会 404,只是因为 `MyView.index` 先重定向到 `apple.login` 才没暴露

## 依赖缺失

- `requirements.txt` 列了 `flask`/`flask-login`/`flask-sqlalchemy`/`mysqlclient`/`flask-admin`,但 `app/api/util.py:8` 用了 `requests`,**缺 `requests` 条目**,`pip install -r requirements.txt` 后会 ImportError

## 已知代码陷阱(改前先看)

- `app/api/model.py:7-9` 模块顶部自己又建了一次 `Flask(__name__)` 并硬编码 `mysql://root:123456@127.0.0.1/hotel`;实际运行时 `app/__init__.py:24` 的 `db.init_app(app)` 会覆盖它。**真实 URI 以 `app/__init__.py` 为准**,不要被 model.py 的字面量骗了
- `app/api/util.py:1` `from werkzeug.contrib.cache import SimpleCache` —— **Werkzeug 1.0+ 已删除 `werkzeug.contrib`**,升级 Werkzeug 会直接 ImportError。且 `werkzeug` 本身未列入 `requirements.txt`(隐式被 Flask 拉入)
- `app/api/__init__.py:111-115` CSV 批量导入用户用裸 `try/except` 吞所有异常,且 `db.session.add` 在 try 块里、commit 在 try 里,失败**不回滚**,脏 user 仍会落库
- `app/api/model.py:18` `password = db.String(32)`,**明文存储、无 hash、无 `set_password`**
- `app/api/model.py:17` `phone = db.Integer`,中国 11 位手机号约 1.4e10,接近 32 位 int 上限;`api/__init__.py:111` 用 `int(line[2])` 解析,异常输入会爆
- `app/route/admin.py:24,26` 引用 `user.authentication` —— **User 模型里没有这个字段**;线上点会 AttributeError
- `app/api/util.py:18` 验证码路径写死 `os.getcwd() + '/app/static/codes'`;从非仓库根启动会读错目录

## 安全陷阱(高优先级)

- `/api/clear_database` **无任何鉴权**(`app/api/__init__.py:121-137`),GET 即触发 `db.drop_all()` + 重建 + 灌入默认 `admin/admin` 与 A/B/C 楼栋房间。**线上必须摘掉这个路由或加锁**
- `/api/enter`(CSV 批量建用户)仅 `login_required`,**不校验 `role`**,任意已登录用户都能造账号
- `/api/regist`、`/api/login` 无频率限制、无验证码(验证码目录 `app/static/codes/` 不存在时 `util.py:21` 会 IndexError)
- 默认 `SECRET_KEY = '1frMFuWRVPV1'`(`app/__init__.py:13`),默认 DB 密码 `123456`,**生产必须覆盖**

## 仓库不一致(别被表象误导)

- 根 `README.md` 只有 `# Hotel` 一行;**真信息在 `DEPLOY.md`**
- 根 `config.ini` 是 uwsgi 配置,`chdir = /root/earn/earn/` —— **与本项目无关,历史遗留**;别用它做本项目的 uwsgi 部署
- `DEPLOY.md` 里 requirements 写的是固定版本(Flask 2.0.3 等),**实际 `requirements.txt` 完全未固定**
- `.gitignore` 没排除 `__pycache__`/`.pyc`,仓库里有 `app/__init__.pyc`、`app/route/*.pyc` 等,改代码时一起清掉即可
- 仓库根有一份 GBK 编码的中文名 CSV(`����.csv`),git 当二进制;不要在 diff 里改它的文件名,会再次变 mojibake

## 测试 / Lint / CI

- **无 `tests/` 目录、无测试、无 CI、无 lint / format / typecheck 配置、无 pre-commit**。改完代码请手动 `python run.py` 起服务,用浏览器或 curl 走一遍相关路由(尤其是改了 `app/api/__init__.py` 的 `url_for` 引用时)

## Docker

- `docker build -t hotel-app .`,容器监听 **5000**,`DEPLOY.md` 推荐主机端口 **5001**
- `docker-compose.yml` 模板在 `DEPLOY.md` §4.3
- 注意 `DEPLOY.md` 里说 `--link mysql-hotel:mysql` 是旧写法,新 Compose 已被移除,现网请用 network

## 不要做的事

- 别在没读完 `app/api/__init__.py` 的 `url_for` 之前重命名 `apple` 蓝图
- 别把 `User.password` 当 hash 字段处理(现网代码没 hash)
- 别给 `/api/clear_database` 直接加 `login_required` 就以为修好 —— 现网初始化可能依赖它,改前先确认有 `hotel.sql` 替代
- 别在升级 Werkzeug 之前不动 `app/api/util.py:1`
