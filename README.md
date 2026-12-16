# Flowzen CRM

Flowzen is a business development CRM being built as a clean, production-oriented application. This repository is the source of truth for the project.

## Stack

- Next.js 16 App Router and TypeScript
- React 19
- Tailwind CSS 4
- Supabase Auth, PostgreSQL and Storage
- Server-side Gemini integration (planned)

## Requirements

- Node.js 22 or newer
- npm 10 or newer

## Local setup

1. Clone this repository.
2. Install dependencies: `npm install`.
3. Copy `.env.example` to `.env.local`.
4. Add the Supabase project URL and publishable key to `.env.local`.
5. Start the development server: `npm run dev`.

The app intentionally shows empty states instead of fabricated CRM data. Authentication and live data require valid Supabase credentials.

## Environment variables

| Variable | Exposure | Purpose |
| --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Browser-safe | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Browser-safe | Supabase publishable key |
| `GEMINI_API_KEY` | Server only | AI features in a later milestone |

Never put a Supabase secret/service-role key or Gemini API key in a `NEXT_PUBLIC_*` variable or commit credentials to Git.

## Milestones

1. Foundation, design system, navigation and authentication wiring
2. Database schema, RLS, lead management and pipeline
3. Lead conversion, accounts, contacts and projects
4. Tasks, calendar and follow-ups
5. Documents, invoices and payments
6. AI-assisted workflows
7. Dashboard, reports and data import/export
8. Security, QA, performance and deployment

## Current status

Milestone 1 scaffold is in progress. Supabase project binding and database changes are intentionally pending confirmation; no schema has been created or modified.
