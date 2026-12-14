import { config as loadEnv } from 'dotenv'
import { fileURLToPath } from 'node:url'

const rootEnvPath = fileURLToPath(new URL('../../../.env', import.meta.url))
const srcEnvPath = fileURLToPath(new URL('../../../src/.env', import.meta.url))

export function loadSeeklyEnv() {
  if (process.env.NODE_ENV !== 'production') {
    loadEnv({ path: rootEnvPath, override: false })
    loadEnv({ path: srcEnvPath, override: false })
  }
}
