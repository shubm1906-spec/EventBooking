import api from './api'

export const authService = {
  async login(credentials) {
    const response = await api.post('/auth/login', credentials)
    return response.data
  },

  async loginAdmin(credentials) {
    const response = await api.post('/auth/admin/login', credentials)
    return response.data
  },

  async register(payload) {
    const response = await api.post('/auth/register', payload)
    return response.data
  },

  async logout(refresh) {
    if (!refresh) return
    await api.post('/auth/logout', { refresh })
  },

  async getMe() {
    const response = await api.get('/auth/me')
    return response.data
  },
}
