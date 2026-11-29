"""Applies account registration, credential, and session rules."""
from psycopg.errors import UniqueViolation
from ..crud import auth as auth_crud
from ..infrastructure.errors import ApiError
from ..infrastructure.security import hash_password, verify_password


def sign_up(email: str, password: str) -> dict:
    try:
        return auth_crud.create_user(email, hash_password(password))
    except UniqueViolation as error:
        raise ApiError('EMAIL_IN_USE', 409, 'An account with this email already exists.') from error


def sign_in(email: str, password: str) -> dict | None:
    user = auth_crud.find_user_by_email(email)
    if not user or not verify_password(user['password_hash'], password):
        return None
    return {'id': user['id'], 'email': user['email']}


def get_session(user_id: str) -> dict:
    user = auth_crud.find_user_by_id(user_id)
    if not user:
        raise ApiError('UNAUTHORIZED', 401, 'Please sign in to continue.')
    return {'user': user, 'memberships': auth_crud.list_memberships(user_id)}
