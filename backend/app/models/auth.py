"""Defines validated account and session request and response shapes."""
import re
from uuid import UUID
from pydantic import Field, field_validator
from .base import ApiModel
from .common import Role


class SignUpRequest(ApiModel):
    email: str = Field(min_length=3, max_length=254)
    password: str = Field(min_length=10, max_length=128)

    @field_validator('email')
    @classmethod
    def normalize_email(cls, value: str) -> str:
        email = value.strip().lower()
        if not re.fullmatch(r'[^@\s]+@[^@\s]+\.[^@\s]+', email):
            raise ValueError('Enter a valid email address.')
        return email


class SignInRequest(ApiModel):
    email: str = Field(min_length=3, max_length=254)
    password: str = Field(min_length=1, max_length=128)

    @field_validator('email')
    @classmethod
    def normalize_email(cls, value: str) -> str:
        email = value.strip().lower()
        if not re.fullmatch(r'[^@\s]+@[^@\s]+\.[^@\s]+', email):
            raise ValueError('Enter a valid email address.')
        return email


class UserRead(ApiModel):
    id: UUID
    email: str


class MembershipSummary(ApiModel):
    community_id: UUID
    community_name: str
    community_type: str
    role: Role


class SessionResponse(ApiModel):
    user: UserRead
    memberships: list[MembershipSummary]


class LoginResponse(ApiModel):
    user: UserRead
    expires_in_seconds: int
