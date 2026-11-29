"""Reads the signed-in user from and manages the session cookie."""
import os
from fastapi import Request
from fastapi.responses import Response
from .errors import ApiError
from .security import make_session_token, read_session_token

cookie_name = 'case_story_session'


def signed_in_user_id(request: Request) -> str:
    token = request.cookies.get('case_story_session')
    user_id = read_session_token(token)
    if not user_id:
        raise ApiError('UNAUTHORIZED', 401, 'Please sign in to continue.')
    return user_id


def set_session_cookie(response: Response, user_id: str) -> None:
    response.set_cookie(
        key=cookie_name,
        value=make_session_token(user_id),
        max_age=86400,  # Match the documented 24-hour JWT lifetime.
        httponly=True,
        secure=os.getenv('APP_ENV') == 'production',
        samesite='lax',
        path='/',
    )


def clear_session_cookie(response: Response) -> None:
    response.delete_cookie(
        key=cookie_name,
        httponly=True,
        secure=os.getenv('APP_ENV') == 'production',
        samesite='lax',
        path='/',
    )
