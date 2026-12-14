const API_BASE_URL = (import.meta.env.VITE_API_URL || 'http://localhost:5000').replace(/\/+$/, '')

export function apiUrl(path) {
  return `${API_BASE_URL}${path.startsWith('/') ? path : `/${path}`}`
}

export function productImageUrl(path) {
  if (typeof path !== 'string' || !path) {
    return ''
  }
  return path.startsWith('/uploads/') ? apiUrl(path) : path
}
