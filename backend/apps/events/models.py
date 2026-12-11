from datetime import datetime
from decimal import Decimal

from django.core.exceptions import ValidationError
from django.core.validators import MinValueValidator
from django.db import models
from django.db.models import F, Q
from django.utils import timezone


class Event(models.Model):
    """Represents a ticketed event with seat inventory and pricing."""

    class Category(models.TextChoices):
        CONCERT = 'Concert', 'Concert'
        CONFERENCE = 'Conference', 'Conference'
        SPORTS = 'Sports', 'Sports'
        THEATRE = 'Theatre', 'Theatre'
        OTHER = 'Other', 'Other'

    event_code = models.CharField(max_length=50, unique=True)
    name = models.CharField(max_length=255)
    description = models.TextField(blank=True, default='')
    venue = models.CharField(max_length=255)
    category = models.CharField(
        max_length=30,
        choices=Category.choices,
        default=Category.OTHER,
    )
    event_date = models.DateField()
    event_time = models.TimeField()
    ticket_price = models.DecimalField(
        max_digits=10,
        decimal_places=2,
        validators=[MinValueValidator(Decimal('0.00'))],
    )
    total_seats = models.PositiveIntegerField()
    available_seats = models.PositiveIntegerField()
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'events'
        ordering = ['event_date', 'event_time']
        constraints = [
            models.CheckConstraint(
                condition=Q(ticket_price__gte=Decimal('0.00')),
                name='event_ticket_price_non_negative',
            ),
            models.CheckConstraint(
                condition=Q(total_seats__gte=0),
                name='event_total_seats_non_negative',
            ),
            models.CheckConstraint(
                condition=Q(available_seats__gte=0),
                name='event_available_seats_non_negative',
            ),
            models.CheckConstraint(
                condition=Q(available_seats__lte=F('total_seats')),
                name='event_available_lte_total_seats',
            ),
        ]

    def clean(self):
        super().clean()
        if self.available_seats is not None and self.total_seats is not None:
            if self.available_seats > self.total_seats:
                raise ValidationError(
                    {'available_seats': 'Available seats cannot exceed total seats.'}
                )

    @property
    def start_datetime(self) -> datetime:
        """Return timezone-aware datetime combining event_date and event_time."""
        naive_dt = datetime.combine(self.event_date, self.event_time)
        if timezone.is_naive(naive_dt):
            return timezone.make_aware(naive_dt, timezone.get_current_timezone())
        return naive_dt

    @property
    def has_started(self) -> bool:
        """Return True if the event start date/time has already passed."""
        return timezone.now() >= self.start_datetime

    def __str__(self) -> str:
        return f'{self.event_code} - {self.name}'
