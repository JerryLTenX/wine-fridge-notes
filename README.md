# Wine Fridge Notes

Wine Fridge Notes is a private household wine inventory app built with Next.js, Supabase, and TypeScript.

It is designed to help track what is in the fridge, where it lives, and when it is best to drink. The app currently supports:

- a shared household passcode gate
- manual bottle and lot entry
- photo-first bottle intake with draft review
- storage-backed bottle photos
- AI-assisted bottle guidance review and improvement
- compact mobile-first browsing on the home inventory screen

## Tech Stack

- Next.js 16
- React 19
- TypeScript
- Tailwind CSS
- Supabase Postgres and Storage
- OpenAI for photo-based bottle extraction and bottle guidance improvement

## Getting Started

### 1. Install dependencies

```bash
npm install
```

### 2. Set environment variables

Copy `.env.example` to `.env.local` and fill in the values for your own project.

Required environment variables:

```bash
HOUSEHOLD_PASSCODE=change-me
SESSION_SECRET=change-me-to-a-long-random-string
SUPABASE_URL=https://your-project-ref.supabase.co
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
SUPABASE_STORAGE_BUCKET=bottle-photos
OPENAI_API_KEY=your-openai-api-key
OPENAI_MODEL=gpt-5-mini
OPENAI_MAX_OUTPUT_TOKENS=4096
```

Notes:

- `OPENAI_API_KEY` is required for the AI-assisted flows.
- `OPENAI_MODEL` is optional and defaults to `gpt-5-mini`.
- `OPENAI_MAX_OUTPUT_TOKENS` is optional and defaults to `4096`.
- The Supabase service role key stays server-side only.

### 3. Run the app locally

```bash
npm run dev
```

Open the app at [http://localhost:3000](http://localhost:3000).

## Available Scripts

```bash
npm run dev
npm run build
npm run start
npm run lint
npm run typecheck
```

## Supabase Setup

This repo expects a Supabase project with:

- a `bottle-photos` private storage bucket
- the database schema from the included migrations
- the environment variables listed above

If you are cloning the app for your own use, create your own Supabase project and update the env vars to match it.

## What the App Does

- Browse the home fridge inventory quickly on mobile
- Add bottles manually or from photos
- Review AI-extracted bottle details before saving
- Keep bottle guidance fields visible and editable
- Manage lots, provenance, location, and bottle photos
- Improve saved bottles with AI guidance suggestions

## Deploying to Vercel

Set the same environment variables in Vercel for the environments you use:

- `HOUSEHOLD_PASSCODE`
- `SESSION_SECRET`
- `SUPABASE_URL`
- `SUPABASE_SERVICE_ROLE_KEY`
- `SUPABASE_STORAGE_BUCKET`
- `OPENAI_API_KEY`
- `OPENAI_MODEL`
- `OPENAI_MAX_OUTPUT_TOKENS`

## Notes

- This app is currently organized as a single-household private inventory.
- No user account system is implemented yet.
- No recommendation engine or consume/drink flow is included yet.
- If you want to reuse the code for your own fridge, fork the repo and swap in your own Supabase and OpenAI configuration.

