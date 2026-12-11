from concurrent.futures import ThreadPoolExecutor
from datetime import time, timedelta
from decimal import Decimal

import pytest
from django.db import connections
from django.utils import timezone
from rest_framework.test import APIClient
from rest_framework_simplejwt.tokens import RefreshToken

from apps.bookings.models import Booking
from apps.events.models import Event


def create_future_event(*, code='BOOK-EVT-1', price='1200.00', total_seats=10, available_seats=10):
    return Event.objects.create(
        event_code=code,
        name='Live Orchestra Night',
        description='Symphony concert',
        venue='Music Academy',
        category=Event.Category.CONCERT,
        event_date=timezone.localdate() + timedelta(days=7),
        event_time=time(19, 0),
        ticket_price=Decimal(price),
        total_seats=total_seats,
        available_seats=available_seats,
    )


def create_past_event(*, code='PAST-EVT-1'):
    return Event.objects.create(
        event_code=code,
        name='Past Comedy Show',
        description='Already started',
        venue='Comedy Club',
        category=Event.Category.THEATRE,
        event_date=timezone.localdate() - timedelta(days=1),
        event_time=time(18, 0),
        ticket_price=Decimal('500.00'),
        total_seats=20,
        available_seats=10,
    )


@pytest.mark.django_db
class TestBookingsAPI:
    def test_unauthenticated_booking_rejected(self, api_client):
        event = create_future_event()
        res = api_client.post(f'/api/events/{event.id}/book/', {'tickets': 1}, format='json')
        assert res.status_code == 401

    def test_book_single_ticket_success(self, auth_client, regular_user):
        event = create_future_event(price='750.00', total_seats=10, available_seats=10)
        res = auth_client.post(f'/api/events/{event.id}/book/', {'tickets': 1}, format='json')

        assert res.status_code == 201
        assert res.data['tickets'] == 1
        assert Decimal(res.data['ticket_price_at_booking']) == Decimal('750.00')
        assert Decimal(res.data['total_price']) == Decimal('750.00')
        assert res.data['status'] == 'confirmed'

        event.refresh_from_db()
        assert event.available_seats == 9

    def test_book_multiple_tickets_and_price_snapshot(self, auth_client, regular_user):
        event = create_future_event(price='500.00', total_seats=20, available_seats=20)
        res = auth_client.post(f'/api/events/{event.id}/book/', {'tickets': 4}, format='json')

        assert res.status_code == 201
        assert Decimal(res.data['total_price']) == Decimal('2000.00')
        event.refresh_from_db()
        assert event.available_seats == 16

        # Even if event price changes later, existing booking retains booking-time price
        event.ticket_price = Decimal('999.00')
        event.save()
        booking = Booking.objects.get(id=res.data['id'])
        assert booking.ticket_price_at_booking == Decimal('500.00')
        assert booking.total_price == Decimal('2000.00')

    @pytest.mark.parametrize('invalid_tickets', [0, -1, -5, 2.5, '2.5', 'abc', True])
    def test_invalid_ticket_quantities_rejected(self, auth_client, invalid_tickets):
        event = create_future_event()
        res = auth_client.post(
            f'/api/events/{event.id}/book/',
            {'tickets': invalid_tickets},
            format='json',
        )
        assert res.status_code == 400
        event.refresh_from_db()
        assert event.available_seats == 10

    def test_insufficient_seats_rejected(self, auth_client):
        event = create_future_event(total_seats=5, available_seats=3)
        res = auth_client.post(f'/api/events/{event.id}/book/', {'tickets': 4}, format='json')

        assert res.status_code == 400
        event.refresh_from_db()
        assert event.available_seats == 3
        assert Booking.objects.count() == 0

    def test_past_event_booking_rejected(self, auth_client):
        past_event = create_past_event()
        res = auth_client.post(f'/api/events/{past_event.id}/book/', {'tickets': 1}, format='json')

        assert res.status_code == 400
        past_event.refresh_from_db()
        assert past_event.available_seats == 10

    def test_get_my_bookings_returns_only_authenticated_users_bookings(
        self, auth_client, regular_user, another_user
    ):
        event = create_future_event()
        Booking.objects.create(
            user=regular_user,
            event=event,
            tickets=2,
            ticket_price_at_booking=event.ticket_price,
            total_price=event.ticket_price * 2,
        )
        Booking.objects.create(
            user=another_user,
            event=event,
            tickets=1,
            ticket_price_at_booking=event.ticket_price,
            total_price=event.ticket_price,
        )

        res = auth_client.get('/api/bookings/me/')
        assert res.status_code == 200
        assert len(res.data) == 1
        assert res.data[0]['tickets'] == 2
        assert res.data[0]['event']['event_code'] == event.event_code

    def test_successful_cancellation_restores_seats(self, auth_client, regular_user):
        event = create_future_event(total_seats=10, available_seats=10)
        book_res = auth_client.post(f'/api/events/{event.id}/book/', {'tickets': 3}, format='json')
        booking_id = book_res.data['id']

        event.refresh_from_db()
        assert event.available_seats == 7

        cancel_res = auth_client.post(f'/api/bookings/{booking_id}/cancel/', {}, format='json')
        assert cancel_res.status_code == 200
        assert cancel_res.data['status'] == 'cancelled'

        event.refresh_from_db()
        assert event.available_seats == 10

    def test_double_cancellation_rejected(self, auth_client):
        event = create_future_event(total_seats=10, available_seats=10)
        book_res = auth_client.post(f'/api/events/{event.id}/book/', {'tickets': 2}, format='json')
        booking_id = book_res.data['id']

        first = auth_client.post(f'/api/bookings/{booking_id}/cancel/', {}, format='json')
        assert first.status_code == 200

        second = auth_client.post(f'/api/bookings/{booking_id}/cancel/', {}, format='json')
        assert second.status_code == 400
        event.refresh_from_db()
        assert event.available_seats == 10

    def test_cannot_cancel_another_users_booking(self, auth_client, another_user):
        event = create_future_event(total_seats=10, available_seats=8)
        others_booking = Booking.objects.create(
            user=another_user,
            event=event,
            tickets=2,
            ticket_price_at_booking=event.ticket_price,
            total_price=event.ticket_price * 2,
        )

        res = auth_client.post(f'/api/bookings/{others_booking.id}/cancel/', {}, format='json')
        assert res.status_code == 403
        others_booking.refresh_from_db()
        assert others_booking.status == Booking.Status.CONFIRMED
        event.refresh_from_db()
        assert event.available_seats == 8

    def test_cancellation_after_event_start_rejected(self, auth_client, regular_user):
        past_event = create_past_event()
        booking = Booking.objects.create(
            user=regular_user,
            event=past_event,
            tickets=2,
            ticket_price_at_booking=past_event.ticket_price,
            total_price=past_event.ticket_price * 2,
        )

        res = auth_client.post(f'/api/bookings/{booking.id}/cancel/', {}, format='json')
        assert res.status_code == 400
        booking.refresh_from_db()
        assert booking.status == Booking.Status.CONFIRMED

    def test_admin_can_list_all_bookings_regular_user_forbidden(
        self, auth_client, admin_client, regular_user, another_user
    ):
        event = create_future_event()
        Booking.objects.create(
            user=regular_user,
            event=event,
            tickets=1,
            ticket_price_at_booking=event.ticket_price,
            total_price=event.ticket_price,
        )
        Booking.objects.create(
            user=another_user,
            event=event,
            tickets=2,
            ticket_price_at_booking=event.ticket_price,
            total_price=event.ticket_price * 2,
        )

        assert auth_client.get('/api/bookings/').status_code == 403
        admin_res = admin_client.get('/api/bookings/')
        assert admin_res.status_code == 200
        assert len(admin_res.data) == 2


@pytest.mark.django_db(transaction=True)
class TestConcurrentBookingSafety:
    def test_concurrent_bookings_prevent_overselling(self, regular_user, another_user):
        event = create_future_event(code='CONC-LOCK-1', total_seats=5, available_seats=5)
        token_a = str(RefreshToken.for_user(regular_user).access_token)
        token_b = str(RefreshToken.for_user(another_user).access_token)

        def attempt_book(token):
            connections.close_all()
            client = APIClient()
            client.credentials(HTTP_AUTHORIZATION=f'Bearer {token}')
            try:
                res = client.post(
                    f'/api/events/{event.id}/book/',
                    {'tickets': 1},
                    format='json',
                )
                return res.status_code
            finally:
                connections.close_all()

        tokens = [token_a if i % 2 == 0 else token_b for i in range(10)]
        with ThreadPoolExecutor(max_workers=10) as executor:
            statuses = list(executor.map(attempt_book, tokens))

        assert statuses.count(201) == 5
        assert statuses.count(400) == 5

        event.refresh_from_db()
        assert event.available_seats == 0
        assert Booking.objects.filter(event=event, status=Booking.Status.CONFIRMED).count() == 5
