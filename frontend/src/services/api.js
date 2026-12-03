import axios from 'axios'

const api = axios.create({
  baseURL: 'http://localhost:5000/api',
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
})

let csrfToken = null

const fetchCsrfToken = async () => {
  const response = await axios.get(`${api.defaults.baseURL}/auth/csrf-token`, {
    withCredentials: true,
  })
  csrfToken = response.data.csrfToken
  return csrfToken
}

// Attach X-CSRF-Token automatically on state-changing requests
api.interceptors.request.use(async (config) => {
  const method = (config.method || 'get').toLowerCase()
  const needsCsrf = ['post', 'put', 'patch', 'delete'].includes(method)

  if (needsCsrf) {
    if (!csrfToken) {
      await fetchCsrfToken()
    }
    config.headers['X-CSRF-Token'] = csrfToken
  }

  return config
})

// Keep CSRF token synced across login, logout, and expired sessions
api.interceptors.response.use(
  (response) => {
    if (response.data?.csrfToken) {
      csrfToken = response.data.csrfToken
    }

    if (response.config?.url?.includes('/auth/logout')) {
      csrfToken = null
    }

    return response
  },
  async (error) => {
    const originalRequest = error.config
    const isCsrfError =
      error.response?.status === 400 &&
      error.response?.data?.message === 'Invalid or missing CSRF token'

    if (isCsrfError && originalRequest && !originalRequest._csrfRetried) {
      originalRequest._csrfRetried = true
      const freshToken = await fetchCsrfToken()
      originalRequest.headers['X-CSRF-Token'] = freshToken
      return api(originalRequest)
    }

    return Promise.reject(error)
  }
)

export default api
