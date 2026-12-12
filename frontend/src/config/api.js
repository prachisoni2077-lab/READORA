import axios from 'axios'

export const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8000'
).replace(/\/+$/, '')

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
})

apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    const request = error?.config ?? {}
    const method = request.method?.toUpperCase() ?? 'UNKNOWN'
    const url = request.url
      ? new URL(request.url, request.baseURL ?? API_BASE_URL).href
      : API_BASE_URL

    if (error?.response) {
      console.error('[Readora API] HTTP request failed', {
        method,
        url,
        status: error.response.status,
        detail: error.response.data?.detail ?? error.response.data,
      })
    } else {
      console.error('[Readora API] Request received no HTTP response', {
        method,
        url,
        code: error?.code,
        message: error?.message,
      })
    }

    return Promise.reject(error)
  },
)

export function getApiErrorMessage(error, fallback) {
  const response = error?.response
  if (response) {
    const detail = response.data?.detail
    if (typeof detail === 'string') {
      return `Request failed (${response.status}): ${detail}`
    }
    return `Request failed (${response.status}). ${fallback}`
  }

  if (error?.code === 'ERR_NETWORK') {
    return `No response from Readora at ${API_BASE_URL}. Check the backend, CORS for this frontend origin, and VITE_API_BASE_URL.`
  }

  return fallback
}
