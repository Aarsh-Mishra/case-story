"""Binds sign-up, sign-in, session, and sign-out HTTP routes."""
from fastapi import APIRouter, Depends, Response

from ..infrastructure.auth import clear_session_cookie, set_session_cookie, signed_in_user_id
from ..infrastructure.errors import ApiError
from ..logic import auth as auth_logic
from ..models.auth import LoginResponse, SessionResponse, SignInRequest, SignUpRequest

router = APIRouter(prefix='/api/v1/auth', tags=['auth'])


@router.post('/signup', response_model=LoginResponse, status_code=201)
def sign_up(body: SignUpRequest, response: Response):
    user = auth_logic.sign_up(body.email, body.password)
    set_session_cookie(response, str(user['id']))
    return {'user': user, 'expires_in_seconds': 86400}


@router.post('/login', response_model=LoginResponse)
def sign_in(body: SignInRequest, response: Response):
    user = auth_logic.sign_in(body.email, body.password)
    if not user:
        raise ApiError('INVALID_CREDENTIALS', 401, 'Check your email and password.')
    set_session_cookie(response, str(user['id']))
    return {'user': user, 'expires_in_seconds': 86400}


@router.get('/me', response_model=SessionResponse)
def current_session(user_id: str = Depends(signed_in_user_id)):
    return auth_logic.get_session(user_id)


@router.post('/logout', status_code=204, response_class=Response)
def sign_out(response: Response) -> Response:
    clear_session_cookie(response)
    response.status_code = 204
    return response
