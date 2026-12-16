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
4. Start the development server: `npm run dev`.

The example environment file is already configured with the Flowzen project URL and its Supabase publishable key. Publishable keys are intended for public client use; never put a Supabase secret/service-role key or Gemini API key in a `NEXT_PUBLIC_*` variable or commit credentials to Git.

The app intentionally shows empty states instead of fabricated CRM data. Protected CRM pages redirect to sign-in when Supabase is configured. Create the initial administrator account from the Supabase Dashboard; public self-registration is not enabled.

## Environment variables

| Variable | Exposure | Purpose |
| --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Browser-safe | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Browser-safe | Supabase publishable key |
| `GEMINI_API_KEY` | Server only | AI features in a later milestone |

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

Milestone 1 foundation is committed. The first Milestone 2 database implementation is live in the dedicated Flowzen Supabase project: workspace ownership and membership, profiles, configurable pipeline stages, leads and activity history, accounts and contacts, projects, tasks, document metadata, invoices, payments, and audit records. RLS is enabled on every application table. A private membership-checking layer protects workspace-scoped records, and private document storage is provisioned.

The signed-in owner account was provisioned with a Flowzen workspace and seven default pipeline stages. The Leads workspace now supports creating leads, assigning pipeline stages, listing live records, and deleting leads. No demo records are seeded.

Remaining work: full account/contact/project/task/document/finance workflows, lead detail and conversion UX, dashboard/reporting, AI features, import/export, complete automated tests, local build verification, and deployment. Do not treat the application as production-ready until those items are completed and tested.
