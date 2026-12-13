import { createAuthClient } from 'better-auth/react'

const apiBaseURL = (import.meta.env.VITE_API_URL || 'http://127.0.0.1:8787').replace(/\/$/, '')

export const authClient = createAuthClient({
  baseURL: apiBaseURL,
  fetchOptions: {
    credentials: 'include',
  },
})
