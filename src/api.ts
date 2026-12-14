export function getApiBaseURL() {
  if (import.meta.env.DEV) {
    return window.location.origin
  }

  const configured = import.meta.env.VITE_API_URL?.trim()
  return configured?.replace(/\/$/, '') || window.location.origin
}
