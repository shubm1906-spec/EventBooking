from django.urls import path

from apps.bookings.views import BookEventView

from .views import (
    EventAddSeatsView,
    EventDetailView,
    EventListCreateView,
    EventSearchView,
)

urlpatterns = [
    path('', EventListCreateView.as_view(), name='event-list-create'),
    path('search/', EventSearchView.as_view(), name='event-search'),
    path('<int:pk>/', EventDetailView.as_view(), name='event-detail'),
    path('<int:pk>/add-seats/', EventAddSeatsView.as_view(), name='event-add-seats'),
    path('<int:pk>/book/', BookEventView.as_view(), name='event-book'),
]
