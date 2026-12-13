import { serve } from '@hono/node-server'
import { app } from './app.js'

const port = Number(process.env.PORT ?? 8787)
const hostname = '0.0.0.0'

console.log(`Seekly API available on ${hostname}:${port}`)

serve({ fetch: app.fetch, port, hostname })
