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

## Deployment configuration

The Vercel deployment serves the frontend; it does not serve the Express API. The frontend is configured to call the deployed Render API at `https://pulsework-ai-se4p.onrender.com` in production and `http://localhost:3000` in development. If `VITE_API_URL` is set in the Vercel project, make sure it is `https://pulsework-ai-se4p.onrender.com` (without `/api`) and redeploy the frontend.

The backend allows requests from the deployed Vercel frontend and localhost. Set `CLIENT_URL` on the backend host if using another frontend domain. The backend also requires `MONGO_URL` and `JWT_SECRET` to be configured in its deployment environment.

## API routes
- `GET/POST /api/tasks`
- `GET/PUT/DELETE /api/tasks/:id`
- `GET/POST /api/workspaces`
- `GET /api/workspaces/:workspaceId/members` and admin-only `POST /api/workspaces/:workspaceId/members` (add an existing user by email)
- `GET /api/tasks?workspaceId=<id>` (workspace members only)
- `POST /api/tasks/wsTask` (creates a task in a workspace the user belongs to)
- Workspace task detail, update, delete, AI summary, and attachment requests use the same `workspaceId` query parameter.
- Workspace task lists receive live create, update, delete, and attachment changes through authenticated Socket.IO rooms; the REST API remains the persistence path.
- Open a workspace at `/workspaces/:workspaceId` to manage its members and collaborate on its task board.
- New tasks can be created in any workspace the current user belongs to by selecting its destination in the task form.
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
