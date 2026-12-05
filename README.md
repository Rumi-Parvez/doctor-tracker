# Doctor Tracker — Web App

A responsive, green-themed healthcare platform built with Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS 4, TanStack Query, and Recharts. It provides public doctor discovery and a reviewed health library, plus separate admin, doctor, and patient workspaces.

## Getting started

```bash
npm install
cp .env.example .env.local
npm run dev      # http://localhost:3000
```

The app expects the API at `http://localhost:5000/api/v1` by default. Set `NEXT_PUBLIC_API_URL` in `.env.local` to change it. Start the backend from `../doctor-tracker-server` first.
Better Auth runs in the Express backend. Set `NEXT_PUBLIC_AUTH_URL` to the backend origin (default `http://localhost:5000`).

### Scripts

| Command | Description |
|---|---|
| `npm run dev` | Start the development server |
| `npm run build` | Production build |
| `npm start` | Serve the production build |
| `npm run lint` | ESLint |

## Routes

**Public**

- `/` — landing page with care pillars, featured doctors, and latest articles
- `/doctors`, `/doctors/[id]` — doctor discovery and public profile
- `/articles`, `/articles/[slug]` — reviewed health library and article reader
- `/login`, `/register` — Better Auth password and Google sign-in; sign-up supports patient and doctor roles

**Admin** (`/admin/*`)

- `dashboard` — KPIs, registration trend, patients per doctor, specializations, activity feed
- `doctors`, `doctors/[id]` — create, edit, archive, inspect assignments/followers/articles
- `patients`, `patients/[id]` — create, edit, archive, assign doctors, update care status
- `users` — role and account-status management
- `articles` — moderation queue with preview, approve/reject/unpublish/delete
- `categories` — article category CRUD
- `activities` — filterable audit trail
- `settings` — admin profile and password

**Doctor** (`/doctor/*`)

- `dashboard` — caseload, follow-ups, article performance, charts
- `patients`, `patients/[id]` — assigned patients and care-status updates with history
- `articles` — draft, edit, submit, preview, delete
- `profile` — public profile and password

**Patient** (`/patient/*`)

- `dashboard` — care team, following feed, care timeline, recommendations
- `doctors` — search and follow specialists
- `following` — manage followed doctors
- `articles` — personal feed and full library
- `profile` — personal details and password

## Design

- Primary teal-green `#0F766E` on mint/white surfaces with lime accents
- Custom primitives in `src/components/ui-kit.tsx` (cards, tables, modals, tabs, pagination, badges, skeletons, empty states)
- Role-aware `DashboardShell` with responsive sidebar and top bar
- Sonner toasts, TanStack Query caching, React Hook Form + Zod validation
- Loading, empty, and error states on every data view; confirmation dialogs for destructive actions

Google sign-in requires valid Google OAuth credentials in the backend `.env`. Add `http://localhost:5000/api/auth/callback/google` as an authorized redirect URI in Google Cloud Console.
