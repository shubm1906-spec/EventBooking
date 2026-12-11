from django.urls import path

from .views import AdminBookingListView, CancelBookingView, MyBookingsListView

urlpatterns = [
    path('', AdminBookingListView.as_view(), name='admin-booking-list'),
    path('me/', MyBookingsListView.as_view(), name='my-bookings'),
    path('<int:pk>/cancel/', CancelBookingView.as_view(), name='cancel-booking'),
]
