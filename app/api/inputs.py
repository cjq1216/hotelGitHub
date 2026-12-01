import re
from datetime import date


class InputError(ValueError):
    """业务输入不符合接口约定。"""


def text(value, label, maximum, *, optional=False):
    """校验并去除文本首尾空白；缺失的可选字段返回空字符串。"""
    if value is None and optional:
        return ''
    if not isinstance(value, str):
        raise InputError(f'{label}格式不正确')
    value = value.strip()
    if not value and not optional:
        raise InputError(f'{label}不能为空')
    if len(value) > maximum:
        raise InputError(f'{label}不能超过{maximum}个字符')
    return value


def integer(value, label, *, optional=False, minimum=1, maximum=2147483647):
    """接收整数或十进制字符串，不接受布尔、浮点或越界值。"""
    if optional and (value is None or value == ''):
        return None
    if isinstance(value, str) and re.fullmatch(r'[0-9]{1,10}', value):
        value = int(value)
    if type(value) is not int or not minimum <= value <= maximum:
        raise InputError(f'{label}无效')
    return value


def choice(value, label, choices):
    """校验离散的数值选项。"""
    result = integer(value, label, minimum=0)
    if result not in choices:
        raise InputError(f'{label}无效')
    return result


def id_card(value):
    """校验住客身份证号格式和出生日期，统一末位 X 大写。"""
    value = text(value, '身份证号', 18).upper()
    if not re.fullmatch(r'[1-9][0-9]{5}(18|19|20)[0-9]{9}[0-9X]', value):
        raise InputError('请输入18位身份证号')
    try:
        date(int(value[6:10]), int(value[10:12]), int(value[12:14]))
    except ValueError as exc:
        raise InputError('身份证号中的出生日期无效') from exc
    return value


def phone(value, *, optional=False):
    """返回有效手机号；仅在允许省略时接受空值。"""
    value = text(value, '手机号', 11, optional=optional)
    if value and not re.fullmatch(r'1[3-9][0-9]{9}', value):
        raise InputError('手机号格式不正确')
    return value


def password(value):
    """校验新密码长度和字符要求，保留用户输入的空格。"""
    if (not isinstance(value, str) or not 8 <= len(value) <= 128
            or not re.search(r'[a-zA-Z]', value) or not re.search(r'[0-9]', value)):
        raise InputError('密码须为8至128位，且包含字母和数字')
    return value
