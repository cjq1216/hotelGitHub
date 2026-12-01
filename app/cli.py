import click
from flask.cli import with_appcontext

from app.api.inputs import InputError, password, text
from app.api.model import User, db


def prompt_password():
    value = click.prompt('密码', hide_input=True, confirmation_prompt=True)
    try:
        return password(value)
    except InputError as exc:
        raise click.ClickException(str(exc)) from exc


@click.command('db-upgrade')
def db_upgrade():
    """按 Alembic 版本顺序把数据库升级到最新结构。"""
    from app import build_database_uri
    from app.dbmigrate import upgrade_to_head

    upgrade_to_head(build_database_uri())
    click.echo('数据库已升级到最新版本')


@click.command('create-admin')
@with_appcontext
def create_admin():
    """交互创建管理员，不在命令历史中记录密码。"""
    try:
        name = text(click.prompt('姓名'), '姓名', 50)
        account = text(click.prompt('登录账号'), '登录账号', 20)
    except InputError as exc:
        raise click.ClickException(str(exc)) from exc
    if User.query.filter_by(id_card=account).first():
        raise click.ClickException('账号已存在，请使用 set-password')
    db.session.add(User(name=name, id_card=account, password=prompt_password(), role=10))
    db.session.commit()
    click.echo('管理员已创建')


@click.command('set-password')
@click.argument('account')
@with_appcontext
def set_password(account):
    """为指定登录账号交互重设密码。"""
    user = User.query.filter_by(id_card=account).first()
    if not user:
        raise click.ClickException('账号不存在')
    user.set_password(prompt_password())
    db.session.commit()
    click.echo('密码已更新')
