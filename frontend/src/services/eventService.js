import api from './api'

export const eventService = {
  async getUpcomingEvents(params = {}) {
    const response = await api.get('/events/', { params })
    return response.data
  },

  async searchEvents(filters = {}) {
    const cleanParams = Object.fromEntries(
      Object.entries(filters).filter(([, v]) => v !== '' && v !== null && v !== undefined)
    )
    const response = await api.get('/events/search/', { params: cleanParams })
    return response.data
  },

  async getEventById(id) {
    const response = await api.get(`/events/${id}/`)
    return response.data
  },

  async createEvent(payload) {
    const response = await api.post('/events/', payload)
    return response.data
  },

  async updateEvent(id, payload) {
    const response = await api.put(`/events/${id}/`, payload)
    return response.data
  },

  async deleteEvent(id) {
    await api.delete(`/events/${id}/`)
  },

  async addSeats(id, seats) {
    const response = await api.post(`/events/${id}/add-seats/`, { seats })
    return response.data
  },
}
