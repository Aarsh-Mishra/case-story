"""Configures the FastAPI application and startup."""
import os
import time
from contextlib import asynccontextmanager
from uuid import uuid4

import structlog
import uvicorn
from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from fastapi.staticfiles import StaticFiles
from starlette.exceptions import HTTPException as StarletteHTTPException

from .infrastructure.database import pool
from .infrastructure.errors import add_error_handlers
from .infrastructure.logging import configure_logging
from .models.common import HealthResponse
from .router.auth import router as auth_router
from .router.communities import router as communities_router
from .router.issues import router as issues_router
from .router.voice import router as voice_router


configure_logging()
logger = structlog.get_logger(__name__)
web_origin = os.getenv('WEB_ORIGIN') or os.getenv('RENDER_EXTERNAL_URL') or 'http://localhost:5173'


class FrontendFiles(StaticFiles):
    """Serve the built single-page frontend and its client-side routes."""

    async def get_response(self, path: str, scope):
        try:
            return await super().get_response(path, scope)
        except StarletteHTTPException as error:
            if error.status_code != 404 or path == 'health' or path.startswith('api/'):
                raise
            return await super().get_response('index.html', scope)


@asynccontextmanager
async def lifespan(_app: FastAPI):
    if os.getenv('APP_ENV') == 'production':
        secret = os.getenv('JWT_SECRET', '')
        if len(secret) < 32:
            raise RuntimeError('JWT_SECRET must contain at least 32 characters in production.')
    pool.open(wait=True)
    try:
        yield
    finally:
        pool.close()


app = FastAPI(title='Apni Baat API', version='1.0.0', lifespan=lifespan)
app.add_middleware(
    CORSMiddleware,
    allow_origins=[web_origin],
    allow_credentials=True,
    allow_methods=['GET', 'POST', 'PATCH', 'OPTIONS'],
    allow_headers=['Content-Type'],
)
add_error_handlers(app)
app.include_router(auth_router)
app.include_router(communities_router)
app.include_router(issues_router)
app.include_router(voice_router)


@app.middleware('http')
async def log_request(request: Request, call_next):
    request_id = str(uuid4())
    structlog.contextvars.bind_contextvars(request_id=request_id)
    started = time.perf_counter()
    response = None
    try:
        if request.method in {'POST', 'PATCH', 'PUT', 'DELETE'}:
            origin = request.headers.get('origin')
            if origin and origin != web_origin:
                response = JSONResponse(
                    status_code=403,
                    content={'error': {'code': 'ORIGIN_NOT_ALLOWED', 'message': 'This request is not allowed.'}},
                )
                return response
        response = await call_next(request)
        return response
    finally:
        route = request.scope.get('route')
        logger.info(
            'http_request',
            method=request.method,
            route=getattr(route, 'path', 'unmatched'),
            status_code=response.status_code if response else 500,
            duration_ms=round((time.perf_counter() - started) * 1000, 2),
        )
        structlog.contextvars.clear_contextvars()


@app.get('/health', response_model=HealthResponse)
def health():
    return {'status': 'ok'}


if os.getenv('SERVE_FRONTEND') == '1':
    app.mount('/', FrontendFiles(directory='/app/frontend-dist', html=True), name='frontend')


if __name__ == '__main__':
    uvicorn.run(
        'backend.app.main:app',
        host='0.0.0.0',
        port=int(os.getenv('PORT', os.getenv('API_PORT', '3000'))),
        reload=os.getenv('API_RELOAD') == '1',
        log_config=None,
        access_log=False,
    )
