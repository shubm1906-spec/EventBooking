from django.contrib import admin

from .models import Event


@admin.register(Event)
class EventAdmin(admin.ModelAdmin):
    list_display = (
        'id',
        'event_code',
        'name',
        'category',
        'venue',
        'event_date',
        'event_time',
        'ticket_price',
        'available_seats',
        'total_seats',
    )
    list_filter = ('category', 'event_date')
    search_fields = ('event_code', 'name', 'venue')
