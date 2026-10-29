import axios from 'axios'

/**
 * Client-side Axios instance for use in browser components.
 * Makes requests to Next.js API proxy routes (no baseURL), which handle
 * JWT auth forwarding from the NextAuth session.
 * 
 * Example: api.get('/api/users') → calls /api/users on the frontend
 *   which proxies to the backend with Bearer token attached.
 */
const apiClient = axios.create({
  // No baseURL — use relative paths to frontend proxy routes
  withCredentials: true,
})

export default apiClient
