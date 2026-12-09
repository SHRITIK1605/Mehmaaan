# Mehmaaan

Web check-in portal for small homestays and rentals. Live at https://mehmaaan.vercel.app

Stack: Vite + React 19 + TypeScript + Tailwind 4 + react-router 7. `api/` holds Vercel serverless functions (early-access signups go to the Supabase table `early_access` via `SUPABASE_URL` + `SUPABASE_PUBLISHABLE_KEY` (insert-only RLS); `SHEETS_WEBHOOK` + `scripts/early-access.gs` is an optional Google Sheet fallback).

## Run locally

```
npm ci
npm run dev      # http://localhost:5173
npm run build
```

## Deploying

The Vercel project `mehmaan` is connected to this repo.

- Pushing to any branch other than `main` creates a **preview** deployment (its own URL; the live site is untouched).
- Merging into `main` deploys to **production** (mehmaaan.vercel.app). Only merge to `main` when a release is approved.
