"""Hashes passwords and signs or verifies session JWTs."""
import os
import secrets
import time
import jwt
from argon2 import PasswordHasher
from jwt.exceptions import InvalidTokenError


# Local sessions work without setup; production requires a stable configured secret.
local_secret = secrets.token_urlsafe(32)
secret = os.getenv('JWT_SECRET', local_secret)
password_hasher = PasswordHasher()


def hash_password(password: str) -> str:
    return password_hasher.hash(password)


def verify_password(password_hash: str, password: str) -> bool:
    try:
        return password_hasher.verify(password_hash, password)
    except Exception:
        return False


def make_session_token(user_id: str) -> str:
    now = int(time.time())
    return jwt.encode(
        {'sub': user_id, 'iat': now, 'exp': now + 86400},
        secret,
        algorithm='HS256',
    )


def read_session_token(token: str | None) -> str | None:
    if not token:
        return None
    try:
        payload = jwt.decode(token, secret, algorithms=['HS256'])
        return payload.get('sub')
    except InvalidTokenError:
        return None
