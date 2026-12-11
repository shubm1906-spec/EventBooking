from decimal import Decimal

from django.conf import settings
from django.core.validators import MinValueValidator
from django.db import models
from django.db.models import Q


class Booking(models.Model):
    """Represents a user's ticket booking for an event, capturing price at booking time."""

    class Status(models.TextChoices):
        CONFIRMED = 'confirmed', 'Confirmed'
        CANCELLED = 'cancelled', 'Cancelled'

    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='bookings',
    )
    event = models.ForeignKey(
        'events.Event',
        on_delete=models.CASCADE,
        related_name='bookings',
    )
    tickets = models.PositiveIntegerField(validators=[MinValueValidator(1)])
    ticket_price_at_booking = models.DecimalField(
        max_digits=10,
        decimal_places=2,
        validators=[MinValueValidator(Decimal('0.00'))],
    )
    total_price = models.DecimalField(
        max_digits=12,
        decimal_places=2,
        validators=[MinValueValidator(Decimal('0.00'))],
    )
    booking_date = models.DateTimeField(auto_now_add=True)
    status = models.CharField(
        max_length=15,
        choices=Status.choices,
        default=Status.CONFIRMED,
    )

    class Meta:
        db_table = 'bookings'
        ordering = ['-booking_date']
        constraints = [
            models.CheckConstraint(
                condition=Q(tickets__gte=1),
                name='booking_tickets_min_one',
            ),
            models.CheckConstraint(
                condition=Q(ticket_price_at_booking__gte=Decimal('0.00')),
                name='booking_unit_price_non_negative',
            ),
            models.CheckConstraint(
                condition=Q(total_price__gte=Decimal('0.00')),
                name='booking_total_price_non_negative',
            ),
        ]

    def __str__(self) -> str:
        return f'Booking #{self.pk} - {self.user.username} - {self.event.event_code} ({self.status})'
