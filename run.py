import os
from pathlib import Path

from dotenv import load_dotenv

from app import create_app

BASE_DIR = Path(__file__).resolve().parent
flask_env = os.environ.get('FLASK_ENV', 'development')
env_file = BASE_DIR / f'.env.{flask_env}'
load_dotenv(env_file if env_file.is_file() else BASE_DIR / '.env')

app = create_app()

if __name__ == '__main__':
    app.run(debug=os.environ.get('FLASK_DEBUG', '').lower() == 'true', host='127.0.0.1', port=5000)
