# coding=utf-8
import os
from urllib.parse import quote_plus
from flask import Flask, render_template, jsonify, request
from flask_login import LoginManager
from flask_wtf.csrf import CSRFProtect

from app.route.user import user
from app.route.admin import admin
from app.api import api
from app.api.model import db, User

app = Flask(__name__)

secret_key = os.environ.get('SECRET_KEY')
if not secret_key:
    raise RuntimeError('SECRET_KEY environment variable is required')
app.secret_key = secret_key

# 数据库配置，支持环境变量
db_host = os.environ.get('DB_HOST', '127.0.0.1')
db_port = os.environ.get('DB_PORT', '3306')
db_user = os.environ.get('DB_USER', 'root')
db_password = os.environ.get('DB_PASSWORD', '123456')
db_name = os.environ.get('DB_NAME', 'hotel')

# 对密码进行URL编码
db_password_encoded = quote_plus(db_password)
app.config['SQLALCHEMY_DATABASE_URI'] = f"mysql://{db_user}:{db_password_encoded}@{db_host}:{db_port}/{db_name}"
db.init_app(app)

# CSRF 保护
csrf = CSRFProtect(app)
# api 蓝图排除 CSRF（登录/注册等接口不需要 CSRF）
csrf.exempt(api)

login_manager = LoginManager()
login_manager.login_view = '.login'
login_manager.init_app(app)

# API 未登录时返回 JSON 而不是重定向
@login_manager.unauthorized_handler
def unauthorized():
    if request.path.startswith('/api/'):
        return jsonify(error=True, msg='未登录，请先登录'), 401
    return render_template('app.html')

admin.init_app(app)

app.register_blueprint(user, url_prefix='/user')
app.register_blueprint(api, url_prefix='/api')

@login_manager.user_loader
def load_user(id):
        return User.query.get(int(id))

@app.route('/')
@app.route('/<path:path>')
def index(path=None):
    return render_template('app.html')
