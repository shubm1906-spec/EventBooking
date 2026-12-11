from django.contrib.auth import get_user_model
from django.db.models import Q
from rest_framework.exceptions import AuthenticationFailed, PermissionDenied
from rest_framework_simplejwt.exceptions import TokenError
from rest_framework_simplejwt.tokens import RefreshToken

User = get_user_model()


def build_token_pair(user: User) -> dict:
    """Return JWT refresh/access strings for a user with role metadata."""
    refresh = RefreshToken.for_user(user)
    refresh['role'] = user.role
    return {
        'refresh': str(refresh),
        'access': str(refresh.access_token),
    }


def register_user(*, username: str, email: str, password: str) -> tuple[User, dict]:
    """Create a standard user account with hashed password and return user + JWT tokens."""
    user = User.objects.create_user(
        username=username.strip(),
        email=email.strip().lower(),
        password=password,
        role=User.Role.USER,
    )
    return user, build_token_pair(user)


def authenticate_user(
    *,
    identifier: str,
    password: str,
    expected_role: str | None = None,
) -> tuple[User, dict]:
    """
    Authenticate a user by username or email (case-insensitive) and enforce
    separate portal roles when expected_role is specified.
    """
    cleaned = identifier.strip()
    user = User.objects.filter(
        Q(username__iexact=cleaned) | Q(email__iexact=cleaned)
    ).first()

    if user is None or not user.check_password(password):
        raise AuthenticationFailed('Invalid username/email or password.')

    if not user.is_active:
        raise AuthenticationFailed('User account is disabled.')

    if expected_role == User.Role.ADMIN and not user.is_admin_user:
        raise PermissionDenied('Administrator privileges are required for admin login.')

    if expected_role == User.Role.USER and user.is_admin_user:
        raise PermissionDenied('Admin accounts must sign in through the admin login portal.')

    return user, build_token_pair(user)


def blacklist_refresh_token(refresh_token: str) -> None:
    """Blacklist a refresh token on logout."""
    try:
        token = RefreshToken(refresh_token)
        token.blacklist()
    except TokenError as exc:
        raise AuthenticationFailed('Invalid or expired refresh token.') from exc
