from datetime import date
from decimal import Decimal, InvalidOperation

from django.db import transaction
from django.db.models import Q, QuerySet
from django.shortcuts import get_object_or_404
from django.utils import timezone
from rest_framework.exceptions import ValidationError

from .models import Event


def get_base_events_queryset(*, include_past: bool = False) -> QuerySet[Event]:
    """Return upcoming events by default, or all events when include_past=True."""
    qs = Event.objects.all()
    if include_past:
        return qs

    now = timezone.localtime(timezone.now())
    today = now.date()
    current_time = now.time()
    return qs.filter(
        Q(event_date__gt=today) | Q(event_date=today, event_time__gte=current_time)
    )


def search_events(params: dict, *, include_past: bool = False) -> QuerySet[Event]:
    """Filter events by name, venue, category, date range, price range, or general query."""
    qs = get_base_events_queryset(include_past=include_past)

    q = (params.get('q') or '').strip()
    if q:
        qs = qs.filter(
            Q(name__icontains=q)
            | Q(venue__icontains=q)
            | Q(event_code__icontains=q)
            | Q(description__icontains=q)
        )

    name = (params.get('name') or '').strip()
    if name:
        qs = qs.filter(name__icontains=name)

    venue = (params.get('venue') or '').strip()
    if venue:
        qs = qs.filter(venue__icontains=venue)

    category = (params.get('category') or '').strip()
    if category:
        qs = qs.filter(category__iexact=category)

    start_date_raw = (params.get('start_date') or '').strip()
    if start_date_raw:
        try:
            start_date = date.fromisoformat(start_date_raw)
        except ValueError as exc:
            raise ValidationError({'start_date': 'Invalid date format. Use YYYY-MM-DD.'}) from exc
        qs = qs.filter(event_date__gte=start_date)

    end_date_raw = (params.get('end_date') or '').strip()
    if end_date_raw:
        try:
            end_date = date.fromisoformat(end_date_raw)
        except ValueError as exc:
            raise ValidationError({'end_date': 'Invalid date format. Use YYYY-MM-DD.'}) from exc
        qs = qs.filter(event_date__lte=end_date)

    min_price_raw = (params.get('min_price') or '').strip()
    if min_price_raw:
        try:
            min_price = Decimal(min_price_raw)
        except InvalidOperation as exc:
            raise ValidationError({'min_price': 'Invalid minimum price.'}) from exc
        qs = qs.filter(ticket_price__gte=min_price)

    max_price_raw = (params.get('max_price') or '').strip()
    if max_price_raw:
        try:
            max_price = Decimal(max_price_raw)
        except InvalidOperation as exc:
            raise ValidationError({'max_price': 'Invalid maximum price.'}) from exc
        qs = qs.filter(ticket_price__lte=max_price)

    return qs


def create_event(validated_data: dict) -> Event:
    """Create an event, initializing available_seats to total_seats if omitted."""
    data = dict(validated_data)
    if 'available_seats' not in data:
        data['available_seats'] = data['total_seats']
    return Event.objects.create(**data)


def update_event(event_id: int, validated_data: dict) -> Event:
    """Update event details while preserving seat/booking consistency under row lock."""
    with transaction.atomic():
        event = get_object_or_404(Event.objects.select_for_update(), pk=event_id)
        booked_seats = event.total_seats - event.available_seats

        new_total = validated_data.get('total_seats', event.total_seats)
        if new_total < booked_seats:
            raise ValidationError(
                {
                    'total_seats': (
                        f'Total seats cannot be less than already booked seats ({booked_seats}).'
                    )
                }
            )

        data = dict(validated_data)
        if 'total_seats' in data and 'available_seats' not in data:
            data['available_seats'] = new_total - booked_seats
        elif 'available_seats' in data:
            max_available = new_total - booked_seats
            if data['available_seats'] > max_available:
                raise ValidationError(
                    {
                        'available_seats': (
                            f'Available seats cannot exceed {max_available} given {booked_seats} booked seats.'
                        )
                    }
                )

        for attr, value in data.items():
            setattr(event, attr, value)
        event.save()
        return event


def add_seats_to_event(event_id: int, seats: int) -> Event:
    """Safely increment total_seats and available_seats inside an atomic transaction."""
    with transaction.atomic():
        event = get_object_or_404(Event.objects.select_for_update(), pk=event_id)
        event.total_seats += seats
        event.available_seats += seats
        event.save(update_fields=['total_seats', 'available_seats', 'updated_at'])
        return event
