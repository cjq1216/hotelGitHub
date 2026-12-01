import os

from flask import Flask, jsonify, render_template, request
from flask_login import LoginManager
from flask_wtf.csrf import CSRFError, CSRFProtect
from sqlalchemy import select
from sqlalchemy.engine import URL
from sqlalchemy.exc import SQLAlchemyError
from werkzeug.exceptions import HTTPException
from werkzeug.middleware.proxy_fix import ProxyFix

from app.api import api
from app.api.inputs import InputError
from app.api.model import Service, User, db
from app.cli import create_admin, db_upgrade, set_password
from app.dbmigrate import upgrade_to_head
from app.extensions import limiter


def required_env(name):
    if name not in os.environ or (name != 'DB_PASSWORD' and not os.environ[name]):
        raise RuntimeError(f'{name} environment variable is required')
    return os.environ[name]


def build_database_uri():
    """从环境变量构造生产数据库 URI（Alembic 与应用共用）。"""
    return URL.create(
        'mysql+mysqldb', username=required_env('DB_USER'), password=required_env('DB_PASSWORD'),
        host=os.environ.get('DB_HOST', '127.0.0.1'), port=int(os.environ.get('DB_PORT', '3306')),
        database=os.environ.get('DB_NAME', 'hotel'), query={'charset': 'utf8mb4'},
    ).render_as_string(hide_password=False)


def create_app(config=None):
    """创建应用，生产配置从环境读取并在启动时执行 Alembic 迁移；测试可注入隔离配置。"""
    app = Flask(__name__)
    app.config.update(
        MAX_CONTENT_LENGTH=2 * 1024 * 1024,
        SESSION_COOKIE_SAMESITE='Lax',
        RATELIMIT_STORAGE_URI=os.environ.get('RATELIMIT_STORAGE_URI', 'memory://'),
    )
    if config is None:
        database_uri = build_database_uri()
        upgrade_to_head(database_uri)
        app.config.update(
            SECRET_KEY=required_env('SECRET_KEY'),
            SQLALCHEMY_DATABASE_URI=database_uri,
            SQLALCHEMY_ENGINE_OPTIONS={'pool_pre_ping': True},
            SESSION_COOKIE_SECURE=os.environ.get('SESSION_COOKIE_SECURE', 'false').lower() == 'true',
        )
        proxy_hops = int(os.environ.get('TRUSTED_PROXY_HOPS', '0'))
        if proxy_hops > 0:
            app.wsgi_app = ProxyFix(app.wsgi_app, x_for=proxy_hops, x_proto=proxy_hops)
    else:
        app.config.update(config)

    db.init_app(app)
    CSRFProtect(app)
    limiter.init_app(app)
    login_manager = LoginManager(app)

    @login_manager.user_loader
    def load_user(user_id):
        return db.session.get(User, int(user_id))

    @login_manager.unauthorized_handler
    def unauthorized():
        return jsonify(error=True, msg='未登录，请先登录'), 401

    app.register_blueprint(api, url_prefix='/api')
    app.cli.add_command(create_admin)
    app.cli.add_command(set_password)
    app.cli.add_command(db_upgrade)

    @app.after_request
    def private_response(response):
        if request.path.startswith('/api/') or request.endpoint == 'index':
            response.cache_control.no_store = True
        return response

    @app.errorhandler(InputError)
    def invalid_input(error):
        db.session.rollback()
        return jsonify(error=True, msg=str(error)), 400

    @app.errorhandler(CSRFError)
    def invalid_csrf(error):
        return jsonify(error=True, msg='会话校验已过期，请重试', code='csrf_failed'), 400

    @app.errorhandler(HTTPException)
    def http_error(error):
        if not request.path.startswith('/api/'):
            return error
        messages = {400: '请求格式无效', 403: '权限不足', 404: '记录或接口不存在',
                    405: '请求方式不支持', 413: '文件或请求过大（上限 2 MB）',
                    415: '请使用 JSON 请求', 429: '操作过于频繁，请稍后再试'}
        response = error.get_response()
        response.set_data(app.json.dumps({'error': True, 'msg': messages.get(error.code, '请求失败')}))
        response.mimetype = 'application/json'
        return response

    @app.get('/healthz')
    @limiter.exempt
    def health():
        try:
            db.session.execute(select(User.checkin_at).limit(1))
            db.session.execute(select(Service.requester_id).limit(1))
        except SQLAlchemyError:
            app.logger.exception('Database health check failed')
            return jsonify(status='unavailable'), 503
        return jsonify(status='ok')

    spa_paths = {
        '/', '/login', '/regist', '/register', '/checkin', '/service', '/change-password',
        '/notice', '/service-history', '/profile', '/admin', '/admin/dashboard', '/admin/users',
        '/admin/rooms', '/admin/notices', '/admin/services', '/cleaner', '/manage/clean',
        '/manage/medical', '/group',
    }
    legacy_paths = {
        '/user', '/user/login', '/user/regist', '/user/register', '/user/checkin', '/user/checkout',
        '/user/service', '/user/changepw', '/user/change-password', '/user/notice',
        '/user/service-history', '/user/profile', '/user/admin', '/user/admin/dashboard', '/user/admin/users',
        '/user/admin/rooms', '/user/admin/notices', '/user/admin/services', '/user/cleaner',
        '/user/manage/clean', '/user/manage/medical', '/user/group', '/user/checkgroup',
        '/user/checkclean', '/user/checkmedical', '/user/logout',
    }

    @app.get('/')
    @app.get('/<path:path>')
    def index(path=''):
        if path == 'api' or path.startswith('api/'):
            return jsonify(error=True, msg='接口不存在'), 404
        status = 200 if not path or ('/' + path).rstrip('/') in spa_paths | legacy_paths else 404
        return render_template('app.html'), status

    return app