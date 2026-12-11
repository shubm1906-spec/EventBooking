from rest_framework import status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.accounts.permissions import IsAdminRole

from .models import Booking
from .serializers import BookingCreateSerializer, BookingSerializer
from .services import book_tickets, cancel_booking


class BookEventView(APIView):
    """Create a ticket booking for a specific event (authenticated users)."""

    permission_classes = (IsAuthenticated,)

    def post(self, request, pk: int):
        serializer = BookingCreateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        booking = book_tickets(
            user=request.user,
            event_id=pk,
            tickets=serializer.validated_data['tickets'],
        )
        return Response(BookingSerializer(booking).data, status=status.HTTP_201_CREATED)


class MyBookingsListView(APIView):
    """List all bookings belonging to the authenticated user."""

    permission_classes = (IsAuthenticated,)

    def get(self, request):
        bookings = (
            Booking.objects.filter(user=request.user)
            .select_related('event', 'user')
            .order_by('-booking_date')
        )
        return Response(BookingSerializer(bookings, many=True).data, status=status.HTTP_200_OK)


class CancelBookingView(APIView):
    """Cancel an existing booking owned by the authenticated user."""

    permission_classes = (IsAuthenticated,)

    def post(self, request, pk: int):
        booking = cancel_booking(user=request.user, booking_id=pk)
        return Response(BookingSerializer(booking).data, status=status.HTTP_200_OK)


class AdminBookingListView(APIView):
    """Admin-only view listing all platform bookings."""

    permission_classes = (IsAdminRole,)

    def get(self, request):
        bookings = Booking.objects.all().select_related('event', 'user').order_by('-booking_date')
        return Response(BookingSerializer(bookings, many=True).data, status=status.HTTP_200_OK)
