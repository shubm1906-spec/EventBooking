from rest_framework import serializers

from apps.events.models import Event

from .models import Booking


class StrictWholeNumberField(serializers.Field):
    """Accepts only whole integers (rejects booleans, floats, decimal strings, and < min_value)."""

    def __init__(self, *, min_value: int = 1, **kwargs):
        self.min_value = min_value
        super().__init__(**kwargs)

    def to_internal_value(self, data):
        if isinstance(data, bool):
            raise serializers.ValidationError('A valid whole number is required.')
        if isinstance(data, float):
            raise serializers.ValidationError('Ticket quantity must be a whole number.')
        if isinstance(data, str):
            stripped = data.strip()
            if not stripped or (stripped.startswith('-') and not stripped[1:].isdigit()) or (
                not stripped.startswith('-') and not stripped.isdigit()
            ):
                raise serializers.ValidationError('Ticket quantity must be a whole number.')
            value = int(stripped)
        elif isinstance(data, int):
            value = data
        else:
            raise serializers.ValidationError('Ticket quantity must be a whole number.')

        if value < self.min_value:
            raise serializers.ValidationError(
                f'Minimum ticket quantity is {self.min_value}.'
            )
        return value

    def to_representation(self, value):
        return int(value)


class BookingCreateSerializer(serializers.Serializer):
    """Validates ticket quantity when creating a booking."""

    tickets = StrictWholeNumberField(min_value=1)


class BookingEventSummarySerializer(serializers.ModelSerializer):
    """Compact event representation embedded in booking responses."""

    has_started = serializers.BooleanField(read_only=True)

    class Meta:
        model = Event
        fields = (
            'id',
            'event_code',
            'name',
            'venue',
            'category',
            'event_date',
            'event_time',
            'has_started',
        )


class BookingSerializer(serializers.ModelSerializer):
    """Serializes booking records with event summary and user metadata."""

    event = BookingEventSummarySerializer(read_only=True)
    username = serializers.CharField(source='user.username', read_only=True)
    user_email = serializers.EmailField(source='user.email', read_only=True)

    class Meta:
        model = Booking
        fields = (
            'id',
            'user',
            'username',
            'user_email',
            'event',
            'tickets',
            'ticket_price_at_booking',
            'total_price',
            'booking_date',
            'status',
        )
        read_only_fields = fields
