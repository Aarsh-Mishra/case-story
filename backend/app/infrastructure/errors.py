"""Defines the safe, consistent API error response format."""
from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
import structlog

logger = structlog.get_logger(__name__)


class ApiError(Exception):
    def __init__(self, code: str, status_code: int, message: str):
        self.code = code
        self.status_code = status_code
        self.message = message


def add_error_handlers(app: FastAPI) -> None:
    @app.exception_handler(ApiError)
    async def handle_api_error(_request: Request, error: ApiError):
        logger.info('request_rejected', error_code=error.code, status_code=error.status_code)
        return JSONResponse(
            status_code=error.status_code,
            content={'error': {'code': error.code, 'message': error.message}},
        )

    @app.exception_handler(RequestValidationError)
    async def handle_validation_error(_request: Request, _error: RequestValidationError):
        return JSONResponse(
            status_code=400,
            content={'error': {'code': 'VALIDATION_ERROR', 'message': 'Check the submitted details.'}},
        )

    @app.exception_handler(Exception)
    async def handle_unexpected_error(request: Request, error: Exception):
        route = request.scope.get('route')
        logger.error(
            'unexpected_error',
            error_type=type(error).__name__,
            route=getattr(route, 'path', 'unmatched'),
        )
        return JSONResponse(
            status_code=500,
            content={'error': {'code': 'INTERNAL_ERROR', 'message': 'Something went wrong. Please try again.'}},
        )
