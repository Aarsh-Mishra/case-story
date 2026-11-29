"""Defines common validated values shared by API schemas."""
from enum import Enum
from .base import ApiModel


class Role(str, Enum):
    resident = 'resident'
    coordinator = 'coordinator'
    responder = 'responder'


class HealthResponse(ApiModel):
    status: str
