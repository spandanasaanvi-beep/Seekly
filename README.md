# Seekly

Seekly is a responsive lost-and-found web application with a React/Vite frontend, Hono API preview, Drizzle database schema, and Supabase migration.

## Start the frontend

```powershell
cd C:\Users\Sailaja\Desktop\Seekly
npm install
npm run dev -- --host 127.0.0.1
```

Open the URL printed by Vite, normally `http://localhost:5173`.

## Start the API preview

```powershell
cd C:\Users\Sailaja\Desktop\Seekly
npm install --prefix apps/api
npm run dev:api
```

The API listens on `http://localhost:8787`.

## External configuration

Copy `.env.example` to `.env` and configure credentials before enabling live services. The project does not contain or invent credentials.

- Supabase: `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `DATABASE_URL`
- Authentication: `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL`
- Email: `EMAIL_PROVIDER`, `EMAIL_API_KEY`, `EMAIL_FROM`
- AI vision: `AI_VISION_PROVIDER`, `AI_VISION_API_KEY`
- Analytics: `VITE_GA_MEASUREMENT_ID`

Apply the migrations incrementally in a Supabase SQL editor:

1. `packages/database/migrations_improved/0000_tranquil_mercury.sql`
2. `packages/database/migrations_improved/0001_material_kingpin.sql`
3. `supabase/migrations/002_seekly_hardening.sql`

For Drizzle-managed environments, set `DATABASE_URL` and run `npm run db:generate` only for schema development; do not reset or drop existing tables. The complete Drizzle tables are in `packages/database/schema.ts`.
