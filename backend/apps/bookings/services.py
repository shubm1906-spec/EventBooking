from decimal import Decimal

from django.db import transaction
from django.shortcuts import get_object_or_404
from rest_framework.exceptions import PermissionDenied, ValidationError

from apps.events.models import Event

from .models import Booking


def book_tickets(*, user, event_id: int, tickets: int) -> Booking:
    """
    Create a confirmed booking atomically under a database row lock on Event
    so concurrent requests cannot oversell available seats.
    """
    with transaction.atomic():
        event = get_object_or_404(Event.objects.select_for_update(), pk=event_id)

        if event.has_started:
            raise ValidationError(
                {'detail': 'Past or already started events cannot be booked.'}
            )

        if event.available_seats < tickets:
            raise ValidationError(
                {
                    'tickets': (
                        f'Insufficient seats available. Requested {tickets}, '
                        f'only {event.available_seats} remaining.'
                    )
                }
            )

        event.available_seats -= tickets
        event.save(update_fields=['available_seats', 'updated_at'])

        unit_price = event.ticket_price
        total_price = (unit_price * tickets).quantize(Decimal('0.01'))

        return Booking.objects.create(
            user=user,
            event=event,
            tickets=tickets,
            ticket_price_at_booking=unit_price,
            total_price=total_price,
            status=Booking.Status.CONFIRMED,
        )


def cancel_booking(*, user, booking_id: int) -> Booking:
    """
    Cancel a confirmed booking atomically, verifying ownership and event start time,
    and return the booked seats back to the event.
    """
    with transaction.atomic():
        booking = get_object_or_404(
            Booking.objects.select_for_update().select_related('event'),
            pk=booking_id,
        )

        if booking.user_id != user.id:
            raise PermissionDenied('You can only cancel your own bookings.')

        event = Event.objects.select_for_update().get(pk=booking.event_id)

        if booking.status == Booking.Status.CANCELLED:
            raise ValidationError({'detail': 'This booking has already been cancelled.'})

        if event.has_started:
            raise ValidationError(
                {'detail': 'Bookings cannot be cancelled after the event has started.'}
            )

        booking.status = Booking.Status.CANCELLED
        booking.save(update_fields=['status'])

        event.available_seats += booking.tickets
        event.save(update_fields=['available_seats', 'updated_at'])

        return booking
