from datetime import date, time, timedelta
from decimal import Decimal

import pytest
from django.utils import timezone

from apps.events.models import Event


def future_date(days=10):
    return timezone.localdate() + timedelta(days=days)


def past_date(days=5):
    return timezone.localdate() - timedelta(days=days)


@pytest.fixture
def upcoming_event(db):
    return Event.objects.create(
        event_code='CONC-2027-01',
        name='Midnight Synth Concert',
        description='Live electronic concert',
        venue='Grand Arena, Bengaluru',
        category=Event.Category.CONCERT,
        event_date=future_date(15),
        event_time=time(19, 30),
        ticket_price=Decimal('1500.00'),
        total_seats=100,
        available_seats=100,
    )


@pytest.fixture
def second_upcoming_event(db):
    return Event.objects.create(
        event_code='CONF-2027-02',
        name='Cloud Architecture Summit',
        description='Tech conference for engineers',
        venue='Tech Hub, Pune',
        category=Event.Category.CONFERENCE,
        event_date=future_date(30),
        event_time=time(10, 0),
        ticket_price=Decimal('2500.00'),
        total_seats=200,
        available_seats=200,
    )


@pytest.fixture
def past_event(db):
    return Event.objects.create(
        event_code='PAST-2026-01',
        name='Retro Music Night',
        description='Already happened',
        venue='Old Hall',
        category=Event.Category.CONCERT,
        event_date=past_date(3),
        event_time=time(18, 0),
        ticket_price=Decimal('800.00'),
        total_seats=50,
        available_seats=20,
    )


@pytest.mark.django_db
class TestEventsAPI:
    def test_admin_can_create_event(self, admin_client):
        payload = {
            'event_code': 'SPRT-101',
            'name': 'City Marathon Finale',
            'description': 'Annual championship event',
            'venue': 'National Stadium',
            'category': 'Sports',
            'event_date': future_date(20).isoformat(),
            'event_time': '16:00:00',
            'ticket_price': '499.50',
            'total_seats': 150,
        }
        response = admin_client.post('/api/events/', payload, format='json')

        assert response.status_code == 201
        assert response.data['event_code'] == 'SPRT-101'
        assert response.data['total_seats'] == 150
        assert response.data['available_seats'] == 150

    def test_regular_user_cannot_create_event(self, auth_client):
        payload = {
            'event_code': 'SPRT-102',
            'name': 'Unauthorized Event',
            'venue': 'Somewhere',
            'category': 'Other',
            'event_date': future_date(10).isoformat(),
            'event_time': '12:00:00',
            'ticket_price': '100.00',
            'total_seats': 20,
        }
        response = auth_client.post('/api/events/', payload, format='json')
        assert response.status_code == 403

    def test_unauthenticated_user_cannot_create_event(self, api_client):
        response = api_client.post('/api/events/', {}, format='json')
        assert response.status_code == 401

    def test_duplicate_event_code_rejected(self, admin_client, upcoming_event):
        payload = {
            'event_code': upcoming_event.event_code.lower(),
            'name': 'Another Event',
            'venue': 'Venue B',
            'category': 'Concert',
            'event_date': future_date(12).isoformat(),
            'event_time': '20:00:00',
            'ticket_price': '500.00',
            'total_seats': 50,
        }
        response = admin_client.post('/api/events/', payload, format='json')
        assert response.status_code == 400
        assert 'event_code' in response.data

    def test_negative_price_or_seats_or_past_date_rejected(self, admin_client):
        bad_payload = {
            'event_code': 'BAD-001',
            'name': 'Invalid Event',
            'venue': 'Hall',
            'category': 'Other',
            'event_date': past_date(2).isoformat(),
            'event_time': '10:00:00',
            'ticket_price': '-50.00',
            'total_seats': -10,
        }
        response = admin_client.post('/api/events/', bad_payload, format='json')
        assert response.status_code == 400
        assert 'ticket_price' in response.data
        assert 'total_seats' in response.data
        assert 'event_date' in response.data

    def test_list_upcoming_events_excludes_past_events(
        self, api_client, upcoming_event, second_upcoming_event, past_event
    ):
        response = api_client.get('/api/events/')
        assert response.status_code == 200
        codes = [item['event_code'] for item in response.data]
        assert upcoming_event.event_code in codes
        assert second_upcoming_event.event_code in codes
        assert past_event.event_code not in codes

    def test_search_and_filter_events(
        self, api_client, upcoming_event, second_upcoming_event, past_event
    ):
        res_name = api_client.get('/api/events/search/?name=Synth')
        assert res_name.status_code == 200
        assert [e['event_code'] for e in res_name.data] == [upcoming_event.event_code]

        res_venue = api_client.get('/api/events/search/?venue=Pune')
        assert res_venue.status_code == 200
        assert [e['event_code'] for e in res_venue.data] == [second_upcoming_event.event_code]

        res_cat = api_client.get('/api/events/search/?category=Conference')
        assert res_cat.status_code == 200
        assert [e['event_code'] for e in res_cat.data] == [second_upcoming_event.event_code]

        res_price = api_client.get('/api/events/search/?min_price=2000&max_price=3000')
        assert res_price.status_code == 200
        assert [e['event_code'] for e in res_price.data] == [second_upcoming_event.event_code]

        start = future_date(10).isoformat()
        end = future_date(20).isoformat()
        res_date = api_client.get(f'/api/events/search/?start_date={start}&end_date={end}')
        assert res_date.status_code == 200
        assert [e['event_code'] for e in res_date.data] == [upcoming_event.event_code]

    def test_admin_can_update_event_preserving_booking_consistency(
        self, admin_client, upcoming_event
    ):
        # Simulate 30 seats already booked
        upcoming_event.available_seats = 70
        upcoming_event.save()

        # Reducing total_seats below 30 booked seats must fail
        fail_res = admin_client.put(
            f'/api/events/{upcoming_event.id}/',
            {
                'event_code': upcoming_event.event_code,
                'name': upcoming_event.name,
                'description': upcoming_event.description,
                'venue': upcoming_event.venue,
                'category': upcoming_event.category,
                'event_date': upcoming_event.event_date.isoformat(),
                'event_time': upcoming_event.event_time.strftime('%H:%M:%S'),
                'ticket_price': '1600.00',
                'total_seats': 20,
            },
            format='json',
        )
        assert fail_res.status_code == 400

        # Increasing total_seats to 120 must adjust available_seats to 90 (120 - 30 booked)
        ok_res = admin_client.put(
            f'/api/events/{upcoming_event.id}/',
            {
                'event_code': upcoming_event.event_code,
                'name': 'Midnight Synth Concert Deluxe',
                'description': upcoming_event.description,
                'venue': upcoming_event.venue,
                'category': upcoming_event.category,
                'event_date': upcoming_event.event_date.isoformat(),
                'event_time': upcoming_event.event_time.strftime('%H:%M:%S'),
                'ticket_price': '1600.00',
                'total_seats': 120,
            },
            format='json',
        )
        assert ok_res.status_code == 200
        assert ok_res.data['name'] == 'Midnight Synth Concert Deluxe'
        assert ok_res.data['total_seats'] == 120
        assert ok_res.data['available_seats'] == 90

    def test_admin_can_delete_event_and_user_cannot(
        self, auth_client, admin_client, upcoming_event
    ):
        forbidden = auth_client.delete(f'/api/events/{upcoming_event.id}/')
        assert forbidden.status_code == 403

        deleted = admin_client.delete(f'/api/events/{upcoming_event.id}/')
        assert deleted.status_code == 204
        assert not Event.objects.filter(id=upcoming_event.id).exists()

    def test_admin_can_add_seats_and_rejects_invalid_seat_counts(
        self, auth_client, admin_client, upcoming_event
    ):
        forbidden = auth_client.post(
            f'/api/events/{upcoming_event.id}/add-seats/',
            {'seats': 25},
            format='json',
        )
        assert forbidden.status_code == 403

        bad_res = admin_client.post(
            f'/api/events/{upcoming_event.id}/add-seats/',
            {'seats': 0},
            format='json',
        )
        assert bad_res.status_code == 400

        ok_res = admin_client.post(
            f'/api/events/{upcoming_event.id}/add-seats/',
            {'seats': 50},
            format='json',
        )
        assert ok_res.status_code == 200
        assert ok_res.data['total_seats'] == 150
        assert ok_res.data['available_seats'] == 150
