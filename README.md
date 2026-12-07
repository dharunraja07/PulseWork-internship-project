# PulseWorks AI

## Requirements
- Node.js (LTS)
- MongoDB Community Server running locally, or a MongoDB Atlas connection string

## 1. Start MongoDB
For local MongoDB, make sure the MongoDB service is running. The backend connects by default to:

`mongodb://127.0.0.1:27017/pulseworks`

The database and collections are created automatically when the first records are saved.

For MongoDB Atlas, set `MONGO_URI` in your terminal before starting the backend. Do not commit your Atlas password or connection string to Git.

## 2. Start the backend
Open a terminal:

```bash
cd backend
npm install
npm run dev
```

You should see `MongoDB connected to database: pulseworks` and `API running at http://localhost:3000`.

## 3. Start the frontend
Open another terminal:

```bash
cd frontend
npm install
npm run dev
```

Open the local URL printed by Vite.

## API routes
- `GET/POST /api/tasks`
- `GET/PUT/DELETE /api/tasks/:id`
- `GET/POST /api/workspaces`
- `GET /api/tasks?workspaceId=<id>` (workspace members only)
- `POST /api/tasks/wsTask` (creates a task in a workspace the user belongs to)
- Workspace task detail, update, delete, AI summary, and attachment requests use the same `workspaceId` query parameter.
- `GET/POST /api/users`
- `GET/PUT/DELETE /api/users/:id`
- `POST /api/auth/register`
- `POST /api/auth/login`
- `GET /api/health`

## Database collections
- `users`: user profiles and hashed login passwords
- `tasks`: task records
- `workspaces`: workspace records
- `wsUserMaps`: user-to-workspace memberships

The code uses Promise `.then()` and `.catch()` for asynchronous operations. No `async`, `await`, or `.finally()` is used in the updated database and authentication flows.
