import axios from 'axios'

//axios instance pointing at the backend API root
const http = axios.create({ baseURL: '/api' })

//Satellites and Alerts API
export const api = {
  satellites: {
    getAll: () => http.get('/satellites').then(r => r.data),
    getById: (id) => http.get(`/satellites/${id}`).then(r => r.data),
    create: (body) => http.post('/satellites', body).then(r => r.data),
    update: (id, body) => http.put(`/satellites/${id}`, body).then(r => r.data),
    delete: (id) => http.delete(`/satellites/${id}`),

    // Simulation triggers
    //These endpoints ask the backend to emit events into the normal RabbitMQ consumer flow
    simulateConjunction: (id, details) =>
      http.post(`/satellites/${id}/simulate/conjunction`, { details }).then(r => r.data),
    simulateSignalLost: (id) =>
      http.post(`/satellites/${id}/simulate/signal-lost`).then(r => r.data),
  },

  alerts: {
    getAll: () => http.get('/alerts').then(r => r.data),
    getUnacknowledged: () => http.get('/alerts/unacknowledged').then(r => r.data),
    acknowledge: (id) => http.put(`/alerts/${id}/acknowledge`).then(r => r.data),
    delete: (id) => http.delete(`/alerts/${id}`),
  },
}
