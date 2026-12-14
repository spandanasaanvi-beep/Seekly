import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import fs from 'node:fs'
import path from 'node:path'
import { parse } from 'dotenv'

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const root = process.cwd()
  const values: Record<string, string> = {}
  const srcEnvPath = path.resolve(root, 'src/.env')
  if (fs.existsSync(srcEnvPath)) {
    Object.assign(values, parse(fs.readFileSync(srcEnvPath, 'utf8')))
  }
  const rootEnvPath = path.resolve(root, '.env')
  if (fs.existsSync(rootEnvPath)) {
    Object.assign(values, parse(fs.readFileSync(rootEnvPath, 'utf8')))
  }
  const modeEnvPath = path.resolve(root, `.env.${mode}`)
  if (fs.existsSync(modeEnvPath)) {
    Object.assign(values, parse(fs.readFileSync(modeEnvPath, 'utf8')))
  }

  const frontendDefines: Record<string, string> = {}
  for (const key of Object.keys(values).filter(key => key.startsWith('VITE_'))) {
    frontendDefines[`import.meta.env.${key}`] = JSON.stringify(values[key])
  }

  return {
    plugins: [react()],
    define: frontendDefines,
    server: {
      proxy: {
        '/api': {
          target: 'http://127.0.0.1:8787',
          changeOrigin: true,
        },
      },
    },
  }
})
