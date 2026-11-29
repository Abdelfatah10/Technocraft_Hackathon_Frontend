# Frontend

The frontend is a Next.js Pages Router application for signing in, uploading and reviewing audio, monitoring processing jobs, and viewing dashboard and analytics data. It communicates with the backend over the `/api/v1` REST API.

## Requirements

- Node.js 20.9 or newer
- The backend API running and reachable from the browser

## Setup

From this directory, install dependencies:

```powershell
npm install
```

Create `.env.local`:

```dotenv
NEXT_PUBLIC_API_BASE_URL=http://localhost:9000/api/v1
```

The API base URL defaults to `http://localhost:9000/api/v1` if the variable is omitted. This value is exposed to the browser, so do not put credentials or secrets in `NEXT_PUBLIC_*` variables.

Run the development server:

```powershell
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). Set the backend's `FRONTEND_URL` to this origin for credentialed CORS requests.

## Pages

| Path | Purpose |
| --- | --- |
| `/` and `/login` | Sign-in |
| `/dashboard` | Overview and processing metrics |
| `/upload` | Upload an audio recording |
| `/audios` | Browse, filter, and manage recordings |
| `/audio/[id]` | Play audio, inspect transcript and analysis, and view chunks |
| `/jobs` and `/jobs/[id]` | Monitor background jobs |
| `/analytics` | Audio and classification analytics |
| `/users` | User management |
| `/logs` | Audit and system logs |

## Application structure

- `pages/`: Next.js pages and route-specific screens.
- `components/`: shared workspace layout, navigation, charts, job UI, Wilaya map, and reusable UI components.
- `lib/api/`: typed API clients and shared request/response handling.
- `lib/validators/`: Zod schemas for parsing and validating client input.
- `types/api.ts`: shared API and domain types.
- `styles/`: global Tailwind CSS and theme styles.

The app uses React and TypeScript, Tailwind CSS, shadcn/ui-style components built on Radix UI, Recharts, and TanStack Table. Forms use React Hook Form with Zod validation.

## API and authentication

`NEXT_PUBLIC_API_BASE_URL` sets the API root. The shared client in `lib/api/client.ts` includes browser credentials on requests so the backend can use its cookie-based authentication. Audio uploads use `XMLHttpRequest` to report upload progress; the other requests use `fetch`.

The client parses the common API response envelope and raises `ApiError` for unsuccessful or malformed responses. Update the typed API functions and `types/api.ts` when backend response shapes change.

## Scripts

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start the development server |
| `npm run build` | Create a production build |
| `npm start` | Serve the production build |
| `npm run lint` | Run ESLint |
| `npx tsc --noEmit` | Run the TypeScript type check |

Build before starting production:

```powershell
npm run build
npm start
```
