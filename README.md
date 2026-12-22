# Movies Censeo

A MERN app for writing, browsing, editing and deleting movie reviews.

- **Frontend:** React 19, Vite, Tailwind CSS, DaisyUI
- **Backend:** Express, Mongoose (MongoDB), Upstash rate limiting

## Getting started

Requires Node.js 20+ and a MongoDB database and an [Upstash Redis](https://upstash.com) database.

```bash
npm install --prefix backend
npm install --prefix frontend
cp backend/.env.example backend/.env   # then fill in the values
```

Run both servers in separate terminals:

```bash
npm run dev --prefix backend    # http://localhost:5001
npm run dev --prefix frontend   # http://localhost:5173
```

## Environment variables (`backend/.env`)

| Variable | Description |
| --- | --- |
| `MONGO_URI` | MongoDB connection string |
| `UPSTASH_REDIS_REST_URL` / `UPSTASH_REDIS_REST_TOKEN` | Upstash Redis credentials for the rate limiter |
| `PORT` | Server port (default `5001`) |
| `NODE_ENV` | `production` serves `frontend/dist` and disables the dev CORS config |
| `CORS_ORIGIN` | Comma-separated allowed origins in development (default `http://localhost:5173`) |

## API

| Method | Path | Description |
| --- | --- | --- |
| GET | `/health` | Health check (not rate limited) |
| GET | `/api/movies` | List reviews, newest first |
| GET | `/api/movies/:id` | Get one review |
| POST | `/api/movies` | Create a review (`title`, `description`, `rating` 1-10, `name`, `opinion`) |
| PUT | `/api/movies/:id` | Update `title`, `description`, `rating`, `opinion` (any subset; `name` can't change) |
| DELETE | `/api/movies/:id` | Delete a review |

Requests are rate limited per client IP (10 requests / 20 s). Invalid input returns `400` with an `errors` array.

## Scripts

```bash
npm test                      # backend tests (Vitest + Supertest + in-memory MongoDB)
npm run lint --prefix frontend
npm run build                 # install + build the frontend for deployment
npm start                     # start the server (serves the built frontend in production)
```
