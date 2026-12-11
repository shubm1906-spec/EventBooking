import api from './api'

export const bookingService = {
  async bookEvent(eventId, tickets) {
    const response = await api.post(`/events/${eventId}/book/`, { tickets })
    return response.data
  },

  async getMyBookings() {
    const response = await api.get('/bookings/me/')
    return response.data
  },

  async cancelBooking(bookingId) {
    const response = await api.post(`/bookings/${bookingId}/cancel/`, {})
    return response.data
  },

  async getAllBookings() {
    const response = await api.get('/bookings/')
    return response.data
  },
}
