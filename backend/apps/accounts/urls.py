from django.urls import re_path
from rest_framework_simplejwt.views import TokenRefreshView

from .views import AdminLoginView, LoginView, LogoutView, MeView, RegisterView

urlpatterns = [
    re_path(r'^register/?$', RegisterView.as_view(), name='auth-register'),
    re_path(r'^login/?$', LoginView.as_view(), name='auth-login'),
    re_path(r'^user/login/?$', LoginView.as_view(), name='auth-user-login'),
    re_path(r'^admin/login/?$', AdminLoginView.as_view(), name='auth-admin-login'),
    re_path(r'^logout/?$', LogoutView.as_view(), name='auth-logout'),
    re_path(r'^refresh/?$', TokenRefreshView.as_view(), name='auth-refresh'),
    re_path(r'^me/?$', MeView.as_view(), name='auth-me'),
]
