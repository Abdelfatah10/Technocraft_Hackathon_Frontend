# Voxera

Voxera is a transcription and model-evaluation dashboard built with the Next.js
Pages Router, TypeScript, Tailwind CSS, and shadcn/ui.

## Development

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) to use the dashboard.

The dashboard uses sample data. Uploaded recordings are added to a local
in-memory queue and are not sent to a transcription service.

## Backend API client

Typed API clients, request validators, and response types are available under
`lib/api`, `lib/validators`, and `types/api.ts`. They are not yet connected to
the dashboard pages. Set `NEXT_PUBLIC_API_BASE_URL` to the backend API root
(defaults to `http://localhost:9000/api/v1`) when using the clients. Requests
include credentials for the backend's cookie-based authentication.
