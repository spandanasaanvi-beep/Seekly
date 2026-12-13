import { createAuthClient } from 'better-auth/react'

const configuredApiUrl = import.meta.env.VITE_API_URL?.trim()
if (import.meta.env.PROD && !configuredApiUrl) {
  throw new Error('VITE_API_URL is required in production')
}
const apiBaseURL = configuredApiUrl?.replace(/\/$/, '') || (import.meta.env.DEV ? 'http://127.0.0.1:8787' : window.location.origin)

export const authClient = createAuthClient({
  baseURL: apiBaseURL,
  fetchOptions: {
    credentials: 'include',
  },
})
