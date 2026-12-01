from flask_limiter import Limiter
from flask_limiter.util import get_remote_address

limiter = Limiter(get_remote_address, default_limits=['300 per minute'])
auth_limit = limiter.shared_limit('10 per minute; 60 per hour', scope='auth', override_defaults=False)
