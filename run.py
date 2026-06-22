# coding=utf-8
import os
import sys
from pathlib import Path
from dotenv import load_dotenv

# 获取 run.py 所在目录（项目根目录）
BASE_DIR = Path(__file__).resolve().parent
sys.path.insert(0, str(BASE_DIR))

# 根据 FLASK_ENV 加载对应的 .env 文件
flask_env = os.environ.get('FLASK_ENV', 'development')
env_file = BASE_DIR / f'.env.{flask_env}'

# 加载环境变量
if env_file.exists():
    load_dotenv(env_file, override=True)
    print(f"[INFO] 已加载配置: {env_file}")
else:
    default_env = BASE_DIR / '.env'
    if default_env.exists():
        load_dotenv(default_env, override=True)
        print(f"[INFO] 已加载配置: {default_env}")
    else:
        print(f"[WARNING] 未找到 .env 文件，将使用系统环境变量")

from app import app

# 供 gunicorn 直接导入
if __name__ != '__main__':
    # 当被 gunicorn 导入时，打印加载的配置信息
    debug = os.environ.get('FLASK_DEBUG', 'false').lower() == 'true'
    print(f"[INFO] 调试模式: {debug}")
    print(f"[INFO] 数据库: {os.environ.get('DB_HOST')}:{os.environ.get('DB_PORT')}/{os.environ.get('DB_NAME')}")

if __name__ == '__main__':
    debug = os.environ.get('FLASK_DEBUG', 'false').lower() == 'true'
    print(f"[INFO] 调试模式: {debug}")
    print(f"[INFO] 数据库: {os.environ.get('DB_HOST')}:{os.environ.get('DB_PORT')}/{os.environ.get('DB_NAME')}")
    app.run(debug=debug, host='0.0.0.0', port=5000)
