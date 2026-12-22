# Movies Censeo

A MERN app for writing, browsing, editing and deleting movie reviews.

**Features**
- Accounts (register / log in); only the author can edit or delete a review
- Search by title or reviewer, filter by genre and minimum rating, sort, and paginate
- Genres/tags on every review
- Movie lookup and posters from [TMDB](https://www.themoviedb.org) (optional)
- Statistics: review count, average rating, rating distribution, top genres
- Light / dark mode

**Stack:** React 19, Vite, Tailwind CSS, DaisyUI · Express, Mongoose (MongoDB), Upstash rate limiting

## Getting started

Requires Node.js 20+, a MongoDB database and an [Upstash Redis](https://upstash.com) database.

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
| `JWT_SECRET` | **Required.** Secret used to sign login tokens (the server won't start without it) |
| `TMDB_API_KEY` | Optional. TMDB API key or read access token; enables movie search and posters |
| `PORT` | Server port (default `5001`) |
| `NODE_ENV` | `production` serves `frontend/dist` and disables the dev CORS config |
| `CORS_ORIGIN` | Comma-separated allowed origins in development (default `http://localhost:5173`) |

Generate a secret with `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`.

## API

| Method | Path | Auth | Description |
| --- | --- | --- | --- |
| GET | `/health` | | Health check (not rate limited) |
| POST | `/api/auth/register` | | Create an account (`username` 3-30 letters/numbers/`_`, `password` 8-72 chars). Returns `{ token, user }` |
| POST | `/api/auth/login` | | Log in. Returns `{ token, user }` |
| GET | `/api/auth/me` | ✔ | Current user |
| GET | `/api/movies` | | List reviews. Query: `q`, `genre`, `minRating`, `sort` (`newest`, `oldest`, `rating_desc`, `rating_asc`), `page`, `limit` (max 50, default 12). Returns `{ items, page, limit, total, totalPages }` |
| GET | `/api/movies/stats` | | `{ total, averageRating, distribution, topGenres }` |
| GET | `/api/movies/:id` | | Get one review |
| POST | `/api/movies` | ✔ | Create a review: `title`, `description`, `rating` (1-10), `opinion`; optional `genres` (max 5), `tmdbId`, `posterPath`, `releaseYear`. The reviewer name is the account's username |
| PUT | `/api/movies/:id` | ✔ owner | Update any of `title`, `description`, `rating`, `opinion`, `genres` |
| DELETE | `/api/movies/:id` | ✔ owner | Delete a review |
| GET | `/api/tmdb/search?query=` | ✔ | Search TMDB (`503` if `TMDB_API_KEY` is not set) |

Send the token as `Authorization: Bearer <token>`. Requests are rate limited per client IP (30 requests / 20 s). Invalid input returns `400` with an `errors` array.

> Reviews created before accounts existed have no owner and can't be edited or deleted through the API.

## Scripts

```bash
npm test                      # backend tests (Vitest + Supertest + in-memory MongoDB)
npm run lint --prefix frontend
npm run build                 # install + build the frontend for deployment
npm start                     # start the server (serves the built frontend in production)
```

## Deployment

Set `NODE_ENV=production` and all the environment variables above (especially `JWT_SECRET`) on your host, then use `npm run build` as the build command and `npm start` as the start command.
