from django.contrib.auth.models import AbstractUser, UserManager as DjangoUserManager
from django.db import models


class CustomUserManager(DjangoUserManager):
    """Custom manager enforcing normalized unique emails and consistent role defaults."""

    def create_user(self, username, email=None, password=None, **extra_fields):
        if not email:
            raise ValueError('The Email field must be set.')
        email = self.normalize_email(email).lower()
        extra_fields.setdefault('role', User.Role.USER)
        return super().create_user(username=username, email=email, password=password, **extra_fields)

    def create_superuser(self, username, email=None, password=None, **extra_fields):
        if not email:
            raise ValueError('The Email field must be set.')
        extra_fields.setdefault('role', User.Role.ADMIN)
        extra_fields.setdefault('is_staff', True)
        extra_fields.setdefault('is_superuser', True)
        return self.create_user(username=username, email=email, password=password, **extra_fields)


class User(AbstractUser):
    """Custom User model supporting role-based access (admin / user) and unique emails."""

    class Role(models.TextChoices):
        ADMIN = 'admin', 'Admin'
        USER = 'user', 'User'

    email = models.EmailField(unique=True)
    role = models.CharField(
        max_length=10,
        choices=Role.choices,
        default=Role.USER,
    )

    objects = CustomUserManager()

    REQUIRED_FIELDS = ['email']

    class Meta:
        db_table = 'users'
        ordering = ['-date_joined']

    def save(self, *args, **kwargs):
        if self.email:
            self.email = self.email.strip().lower()
        if self.is_superuser:
            self.role = self.Role.ADMIN
        super().save(*args, **kwargs)

    @property
    def is_admin_user(self) -> bool:
        """Return True if the user holds the admin role or Django superuser status."""
        return self.role == self.Role.ADMIN or self.is_superuser

    def __str__(self) -> str:
        return f'{self.username} ({self.role})'
