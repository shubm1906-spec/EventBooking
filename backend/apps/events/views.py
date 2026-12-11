from django.shortcuts import get_object_or_404
from rest_framework import status
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.accounts.permissions import IsAdminRole

from .models import Event
from .serializers import AddSeatsSerializer, EventSerializer
from .services import (
    add_seats_to_event,
    create_event,
    get_base_events_queryset,
    search_events,
    update_event,
)


def _should_include_past(request) -> bool:
    return (
        request.query_params.get('include_past', '').lower() == 'true'
        and bool(request.user and request.user.is_authenticated and request.user.is_admin_user)
    )


class EventListCreateView(APIView):
    """List upcoming events (public) or create a new event (admin only)."""

    def get_permissions(self):
        if self.request.method == 'POST':
            return [IsAdminRole()]
        return [AllowAny()]

    def get(self, request):
        events = get_base_events_queryset(include_past=_should_include_past(request))
        serializer = EventSerializer(events, many=True)
        return Response(serializer.data, status=status.HTTP_200_OK)

    def post(self, request):
        serializer = EventSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        event = create_event(serializer.validated_data)
        return Response(EventSerializer(event).data, status=status.HTTP_201_CREATED)


class EventSearchView(APIView):
    """Search and filter events by name, venue, category, date range, and price range."""

    permission_classes = (AllowAny,)

    def get(self, request):
        events = search_events(
            request.query_params,
            include_past=_should_include_past(request),
        )
        serializer = EventSerializer(events, many=True)
        return Response(serializer.data, status=status.HTTP_200_OK)


class EventDetailView(APIView):
    """Retrieve (public), update, or delete (admin only) a specific event."""

    def get_permissions(self):
        if self.request.method in ('PUT', 'PATCH', 'DELETE'):
            return [IsAdminRole()]
        return [AllowAny()]

    def get(self, request, pk: int):
        event = get_object_or_404(Event, pk=pk)
        return Response(EventSerializer(event).data, status=status.HTTP_200_OK)

    def put(self, request, pk: int):
        event = get_object_or_404(Event, pk=pk)
        serializer = EventSerializer(event, data=request.data)
        serializer.is_valid(raise_exception=True)
        updated = update_event(pk, serializer.validated_data)
        return Response(EventSerializer(updated).data, status=status.HTTP_200_OK)

    def patch(self, request, pk: int):
        event = get_object_or_404(Event, pk=pk)
        serializer = EventSerializer(event, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        updated = update_event(pk, serializer.validated_data)
        return Response(EventSerializer(updated).data, status=status.HTTP_200_OK)

    def delete(self, request, pk: int):
        event = get_object_or_404(Event, pk=pk)
        event.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)


class EventAddSeatsView(APIView):
    """Admin-only endpoint to add seats to an existing event."""

    permission_classes = (IsAdminRole,)

    def post(self, request, pk: int):
        serializer = AddSeatsSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        event = add_seats_to_event(pk, serializer.validated_data['seats'])
        return Response(EventSerializer(event).data, status=status.HTTP_200_OK)
