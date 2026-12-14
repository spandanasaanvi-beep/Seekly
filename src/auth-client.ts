import { createAuthClient } from 'better-auth/react'
import { getApiBaseURL } from './api'

const apiBaseURL = getApiBaseURL()

export const authClient = createAuthClient({
  baseURL: apiBaseURL,
  fetchOptions: {
    credentials: 'include',
  },
})
