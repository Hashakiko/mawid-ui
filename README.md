# Mawid UI

Public portfolio copy of the Mawid frontend.

This repository intentionally contains only the UI layer. The backend API application, database migrations, Docker setup, worker processes, environment variables, test artifacts, deployment scripts, and private operational details were purposely removed before publication.

The small `src/shared` module contains frontend-facing TypeScript types and constants needed for the UI to compile. It does not include server implementation, database code, credentials, or infrastructure.

## Run Locally

```bash
npm install
npm run dev
```

## Scope

- Vite/React frontend
- Landing page
- Booking flow UI
- Owner dashboard screens
- Bilingual/RTL interface assets
- Static frontend assets

## Not Included

- Backend/API server
- Database schema or migrations
- `.env` files or secrets
- Docker/deployment configuration
- Worker jobs or notification services
- Production runtime infrastructure

Copyright retained by the author. This source is provided for portfolio review only; no permission is granted to copy, redistribute, or use it commercially.
