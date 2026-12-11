import pytest
from django.contrib.auth import get_user_model

User = get_user_model()


@pytest.mark.django_db
class TestAuthentication:
    def test_successful_registration(self, api_client):
        payload = {
            'username': 'newuser',
            'email': 'NewUser@Example.com',
            'password': 'SecurePassword123!',
            'confirm_password': 'SecurePassword123!',
            'role': 'admin',  # Should never allow privilege escalation on public signup
        }
        response = api_client.post('/api/auth/register', payload, format='json')

        assert response.status_code == 201
        assert response.data['user']['username'] == 'newuser'
        assert response.data['user']['email'] == 'newuser@example.com'
        assert response.data['user']['role'] == 'user'
        assert 'password' not in response.data['user']
        assert 'access' in response.data
        assert 'refresh' in response.data

        created = User.objects.get(username='newuser')
        assert created.check_password('SecurePassword123!')
        assert created.password != 'SecurePassword123!'

    def test_duplicate_email_rejected(self, api_client, regular_user):
        payload = {
            'username': 'alice2',
            'email': 'ALICE@example.com',
            'password': 'SecurePassword123!',
        }
        response = api_client.post('/api/auth/register', payload, format='json')

        assert response.status_code == 400
        assert 'email' in response.data

    def test_duplicate_username_rejected(self, api_client, regular_user):
        payload = {
            'username': 'alice',
            'email': 'alice2@example.com',
            'password': 'SecurePassword123!',
        }
        response = api_client.post('/api/auth/register', payload, format='json')

        assert response.status_code == 400
        assert 'username' in response.data

    def test_invalid_registration_data_rejected(self, api_client):
        payload = {
            'username': 'bad',
            'email': 'not-an-email',
            'password': '123',
            'confirm_password': '456',
        }
        response = api_client.post('/api/auth/register', payload, format='json')

        assert response.status_code == 400

    def test_successful_login_with_username(self, api_client, regular_user):
        response = api_client.post(
            '/api/auth/login',
            {'username': 'alice', 'password': 'StrongPassword123!'},
            format='json',
        )

        assert response.status_code == 200
        assert 'access' in response.data
        assert 'refresh' in response.data
        assert response.data['user']['username'] == 'alice'
        assert response.data['user']['role'] == 'user'

    def test_successful_login_with_email(self, api_client, regular_user):
        response = api_client.post(
            '/api/auth/login',
            {'identifier': 'ALICE@example.com', 'password': 'StrongPassword123!'},
            format='json',
        )

        assert response.status_code == 200
        assert 'access' in response.data
        assert response.data['user']['email'] == 'alice@example.com'

    def test_invalid_credentials_rejected(self, api_client, regular_user):
        response = api_client.post(
            '/api/auth/login',
            {'username': 'alice', 'password': 'WrongPassword!'},
            format='json',
        )

        assert response.status_code == 401
        assert 'detail' in response.data

    def test_unauthorized_api_access_rejected(self, api_client):
        response = api_client.get('/api/auth/me')
        assert response.status_code == 401

    def test_authenticated_me_endpoint(self, auth_client, regular_user):
        response = auth_client.get('/api/auth/me')
        assert response.status_code == 200
        assert response.data['username'] == regular_user.username
        assert response.data['email'] == regular_user.email
        assert response.data['role'] == 'user'

    def test_logout_blacklists_refresh_token(self, api_client, regular_user):
        login_res = api_client.post(
            '/api/auth/login',
            {'username': 'alice', 'password': 'StrongPassword123!'},
            format='json',
        )
        refresh = login_res.data['refresh']
        access = login_res.data['access']

        api_client.credentials(HTTP_AUTHORIZATION=f'Bearer {access}')
        logout_res = api_client.post('/api/auth/logout', {'refresh': refresh}, format='json')
        assert logout_res.status_code == 200

        refresh_res = api_client.post('/api/auth/refresh', {'refresh': refresh}, format='json')
        assert refresh_res.status_code == 401

    def test_admin_can_login_via_admin_endpoint(self, api_client, admin_user):
        response = api_client.post(
            '/api/auth/admin/login',
            {'identifier': admin_user.email, 'password': 'AdminPassword123!'},
            format='json',
        )

        assert response.status_code == 200
        assert 'access' in response.data
        assert 'refresh' in response.data
        assert response.data['user']['username'] == admin_user.username
        assert response.data['user']['role'] == 'admin'

    def test_regular_user_rejected_on_admin_login_endpoint(self, api_client, regular_user):
        response = api_client.post(
            '/api/auth/admin/login',
            {'identifier': 'alice', 'password': 'StrongPassword123!'},
            format='json',
        )

        assert response.status_code == 403
        assert 'detail' in response.data

    def test_admin_user_rejected_on_regular_user_login_endpoint(self, api_client, admin_user):
        response = api_client.post(
            '/api/auth/login',
            {'identifier': admin_user.username, 'password': 'AdminPassword123!'},
            format='json',
        )

        assert response.status_code == 403
        assert 'detail' in response.data

    def test_admin_login_invalid_credentials_rejected(self, api_client, admin_user):
        response = api_client.post(
            '/api/auth/admin/login',
            {'identifier': admin_user.username, 'password': 'WrongPassword!'},
            format='json',
        )

        assert response.status_code == 401

    def test_superuser_created_via_manager_can_login_as_admin(self, api_client, db):
        su = User.objects.create_superuser(
            username='custom_admin',
            email='custom_admin@example.com',
            password='CustomAdminPass123!',
        )
        response = api_client.post(
            '/api/auth/admin/login',
            {'identifier': su.username, 'password': 'CustomAdminPass123!'},
            format='json',
        )

        assert response.status_code == 200
        assert response.data['user']['role'] == 'admin'
