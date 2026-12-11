from datetime import datetime
from decimal import Decimal

from django.utils import timezone
from rest_framework import serializers

from .models import Event


class EventSerializer(serializers.ModelSerializer):
    """Serializer for Event creation, update, and public representation."""

    available_seats = serializers.IntegerField(required=False, min_value=0)
    total_seats = serializers.IntegerField(min_value=0)
    ticket_price = serializers.DecimalField(
        max_digits=10,
        decimal_places=2,
        min_value=Decimal('0.00'),
    )
    has_started = serializers.BooleanField(read_only=True)
    is_sold_out = serializers.SerializerMethodField()

    class Meta:
        model = Event
        fields = (
            'id',
            'event_code',
            'name',
            'description',
            'venue',
            'category',
            'event_date',
            'event_time',
            'ticket_price',
            'total_seats',
            'available_seats',
            'has_started',
            'is_sold_out',
            'created_at',
            'updated_at',
        )
        read_only_fields = ('id', 'has_started', 'is_sold_out', 'created_at', 'updated_at')

    def get_is_sold_out(self, obj: Event) -> bool:
        return obj.available_seats == 0

    def validate_event_code(self, value: str) -> str:
        cleaned = value.strip()
        if not cleaned:
            raise serializers.ValidationError('Event code cannot be empty.')
        qs = Event.objects.filter(event_code__iexact=cleaned)
        if self.instance is not None:
            qs = qs.exclude(pk=self.instance.pk)
        if qs.exists():
            raise serializers.ValidationError('An event with this event code already exists.')
        return cleaned

    def validate_event_date(self, value):
        date_changed = self.instance is None or value != self.instance.event_date
        if date_changed and value < timezone.localdate():
            raise serializers.ValidationError('Event date cannot be in the past.')
        return value

    def validate(self, attrs: dict) -> dict:
        event_date = attrs.get('event_date', getattr(self.instance, 'event_date', None))
        event_time = attrs.get('event_time', getattr(self.instance, 'event_time', None))
        total_seats = attrs.get('total_seats', getattr(self.instance, 'total_seats', None))
        available_seats = attrs.get('available_seats')

        if event_date is not None and event_time is not None:
            naive_dt = datetime.combine(event_date, event_time)
            start_dt = timezone.make_aware(naive_dt, timezone.get_current_timezone())
            date_changed = (
                self.instance is None
                or event_date != self.instance.event_date
                or event_time != self.instance.event_time
            )
            if date_changed and start_dt <= timezone.now():
                raise serializers.ValidationError(
                    {'event_date': 'Event date and time must be in the future.'}
                )

        if available_seats is not None and total_seats is not None:
            if available_seats > total_seats:
                raise serializers.ValidationError(
                    {'available_seats': 'Available seats cannot exceed total seats.'}
                )

        return attrs


class AddSeatsSerializer(serializers.Serializer):
    """Validates payloads for adding seats to an existing event."""

    seats = serializers.IntegerField(min_value=1)
