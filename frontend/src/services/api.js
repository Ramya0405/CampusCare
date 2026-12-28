const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8001'

async function request(path, options = {}) {
  const token = sessionStorage.getItem('adminToken')

  const headers = {
    'Content-Type': 'application/json',
    ...options.headers,
  }

  if (token && path !== '/auth/login') {
    headers.Authorization = `Bearer ${token}`
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers,
  })

  const data = await response.json().catch(() => ({}))

  if (response.status === 401 && path !== '/auth/login') {
    sessionStorage.removeItem('adminToken')
  }

  if (!response.ok) {
    throw new Error(data.detail || data.message || `Request failed: ${response.status}`)
  }

  return data
}

export const api = {
  login: (username, password) =>
    request('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ username, password }),
    }),

  setToken: (token) => sessionStorage.setItem('adminToken', token),

  logout: () => sessionStorage.removeItem('adminToken'),

  isAuthenticated: () => Boolean(sessionStorage.getItem('adminToken')),

  getTickets: (filters = {}) => {
    const params = new URLSearchParams()

    Object.entries(filters).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== '') {
        params.set(key, value)
      }
    })

    return request(`/tickets?${params.toString()}`)
  },

  getTicket: (ticketId) =>
    request(`/tickets/${encodeURIComponent(ticketId)}`),

  getTicketHistory: (ticketId) =>
    request(`/tickets/${encodeURIComponent(ticketId)}/history`),

  createTicket: (ticket) =>
    request('/tickets', {
      method: 'POST',
      body: JSON.stringify(ticket),
    }),

  updateTicketStatus: (ticketId, payload) =>
    request(`/tickets/${encodeURIComponent(ticketId)}/status`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
}
