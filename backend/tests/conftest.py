import pytest
from django.contrib.auth import get_user_model
from rest_framework.test import APIClient
from rest_framework_simplejwt.tokens import RefreshToken

User = get_user_model()


@pytest.fixture
def api_client():
    return APIClient()


@pytest.fixture
def regular_user(db):
    return User.objects.create_user(
        username='alice',
        email='alice@example.com',
        password='StrongPassword123!',
        role=User.Role.USER,
    )


@pytest.fixture
def another_user(db):
    return User.objects.create_user(
        username='bob',
        email='bob@example.com',
        password='StrongPassword123!',
        role=User.Role.USER,
    )


@pytest.fixture
def admin_user(db):
    return User.objects.create_user(
        username='adminuser',
        email='admin@example.com',
        password='AdminPassword123!',
        role=User.Role.ADMIN,
        is_staff=True,
    )


@pytest.fixture
def auth_client(api_client, regular_user):
    token = RefreshToken.for_user(regular_user).access_token
    api_client.credentials(HTTP_AUTHORIZATION=f'Bearer {token}')
    return api_client


@pytest.fixture
def admin_client(admin_user):
    client = APIClient()
    token = RefreshToken.for_user(admin_user).access_token
    client.credentials(HTTP_AUTHORIZATION=f'Bearer {token}')
    return client
