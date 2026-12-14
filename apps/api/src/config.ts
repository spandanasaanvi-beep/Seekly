export function isSupportedSupabasePublishableKey(value: string | undefined): boolean {
  return Boolean(value?.startsWith('sb_publishable_'))
}

export function isSupportedSupabaseSecretKey(value: string | undefined): boolean {
  return Boolean(value?.startsWith('sb_secret_') || value?.startsWith('eyJ'))
}

export function isSupabaseConfigured(env: NodeJS.ProcessEnv): boolean {
  return Boolean(
    env.SUPABASE_URL &&
    isSupportedSupabaseSecretKey(env.SUPABASE_SERVICE_ROLE_KEY),
  )
}
