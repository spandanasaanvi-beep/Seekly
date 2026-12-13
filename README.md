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

Apply `supabase/migrations/001_initial.sql` in the Supabase SQL editor. The complete Drizzle tables are in `packages/database/schema.ts`.
