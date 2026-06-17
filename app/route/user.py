# coding=utf-8
from flask import render_template, Blueprint
from flask_login import login_required

user = Blueprint(
        'apple',
        __name__
)

def spa():
    return render_template('app.html')

_routes = [
    ('/', 'index', []),
    ('/login', 'login', []),
    ('/regist', 'regist', []),
    ('/checkin', 'checkin', [login_required]),
    ('/service', 'service_page', [login_required]),
    ('/changepw', 'changepw', [login_required]),
    ('/notice', 'notice_page', [login_required]),
    ('/service-history', 'service_history', [login_required]),
    ('/profile', 'profile', [login_required]),
    ('/admin/dashboard', 'admin_dashboard', [login_required]),
    ('/admin/users', 'admin_users', [login_required]),
    ('/admin/rooms', 'admin_rooms', [login_required]),
    ('/admin/notices', 'admin_notices', [login_required]),
    ('/admin/services', 'admin_services', [login_required]),
    ('/cleaner', 'cleaner', [login_required]),
    ('/manage/clean', 'manage_clean', [login_required]),
    ('/manage/medical', 'manage_medical', [login_required]),
    ('/group', 'group', [login_required]),
]

for path, endpoint, decorators in _routes:
    func = spa
    for dec in reversed(decorators):
        func = dec(func)
    user.add_url_rule(path, endpoint=endpoint, view_func=func)
