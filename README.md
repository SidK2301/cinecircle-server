# CineCircle API

## Run locally

Use Node 24 and a running MongoDB instance. Copy `.env.example` to `.env`, set a random `SESSION_SECRET` and your `TMDB_API_KEY`, then run `npm ci` and `npm run dev`. The default API port is 4000. The client forwards `/api/*` to this service and uses first-party session cookies.

On Render, set `DATABASE_CONNECTION_STRING` to the Atlas connection string for the `cinecircle` database, `SESSION_SECRET` to a stable secret, `CLIENT_URL` to the Vercel origin, `TMDB_API_KEY` to the team's TMDB key, and `NODE_ENV=production`. Use `npm ci` as the build command and `npm start` as the start command. Set the client’s `API_ORIGIN` to the Render origin before deploying to Vercel. Check `/api/health` through Vercel before testing accounts.

## Phase 1 API contract

All entity IDs are strings. User IDs are UUIDs. Movie IDs are TMDB IDs represented as strings. Role values are `MEMBER`, `CURATOR`, and `ADMIN`. Requests use JSON and failures return `{ "message": "…" }`.

| Method and path | Input | Success |
|---|---|---|
| GET `/api/health` | None | 200, `{ database, readyState }` when connected, 503 otherwise |
| POST `/api/users/signup` | `{ username, password, role }` with Member or Curator role | 201, session user and cookie |
| POST `/api/users/signin` | `{ username, password }` | 200, session user and cookie |
| POST `/api/users/signout` | None | 204, cookie cleared |
| POST `/api/users/profile` | Session cookie | 200, session user |
| GET `/api/users/:uid` | Optional session cookie | 200, public profile or owner profile |
| PUT `/api/users/:uid` | Owner session and editable profile fields | 200, updated owner profile |

The session user shape is `{ _id, username, role, firstName, lastName }`. Public profiles add ISO `createdAt` and public role fields (`favoriteGenres`, `specialty`, and `bio` as applicable). Owner profiles also include `email` and `phone`. Passwords and Admin permissions are private. Signup normalizes usernames to lowercase. User updates accept only editable profile fields. The database stores only the user ID in the session, plus session metadata.

Use `requireUser` before protected handlers and chain `requireRole(...roles)` for role-specific routes. Use `req.user.id` for identity and `req.user.role` for authorization. Missing authentication yields 401, forbidden access 403, and absent profiles 404. Verify requests with `requests.http`.

## Team integration

| Component | Props | Owner |
|---|---|---|
| `UserReviews` | `{ uid: string }` | Shreyash |
| `UserWatchlist` | `{ uid: string }` | Shreyash |
| `UserLists` | `{ uid: string }` | Itisha |
| `MovieLists` | `{ movieId: string }` | Itisha |

Each component fetches its own data. The auth contract above is implemented. Agree on the exact payloads for the follow, review, watchlist, list, feed and moderation routes before those features are integrated.

### Reserved seed identities

| Username | Role | Fixed ID |
|---|---|---|
| demo_admin | ADMIN | 12db8db2-0027-4e81-b369-1eab954ed401 |
| demo_member1 | MEMBER | 12db8db2-0027-4e81-b369-1eab954ed411 |
| demo_member2 | MEMBER | 12db8db2-0027-4e81-b369-1eab954ed412 |
| demo_member3 | MEMBER | 12db8db2-0027-4e81-b369-1eab954ed413 |
| demo_curator1 | CURATOR | 12db8db2-0027-4e81-b369-1eab954ed421 |
| demo_curator2 | CURATOR | 12db8db2-0027-4e81-b369-1eab954ed422 |
| demo_curator3 | CURATOR | 12db8db2-0027-4e81-b369-1eab954ed423 |

These identities are for Phase 2. Seed scripts upsert by fixed ID and read the password from `SEED_PASSWORD`.

## Follow API

| Method and path | Access | Success |
|---|---|---|
| GET `/api/users/:uid/followers` | Public, active profile | 200, session-user-shaped summaries |
| GET `/api/users/:uid/following` | Public, active profile | 200, session-user-shaped summaries |
| POST `/api/users/:uid/follow` | Signed in, active target | 204 |
| DELETE `/api/users/:uid/follow` | Signed in | 204 |

Follow and unfollow are idempotent. Self-follow returns 400. `deleteFollowsByUser(uid)` removes incoming and outgoing relationships.

## Admin user API

| Method and path | Input | Success |
|---|---|---|
| GET `/api/admin/users` | Admin session | 200, array of session user summaries plus `status` |
| PUT `/api/admin/users/:uid/role` | Admin session and `{ role }` with `MEMBER` or `CURATOR` | 200, updated user summary plus `status` |
| DELETE `/api/admin/users/:uid` | Admin session | 204, including repeated deletes |

The Admin role is managed by the seed runner. Admins cannot delete their own account. Deletion marks the account as `deleting`, runs all functions in `cleanup/userCleanup.js`, and removes the user record after cleanup succeeds. Teammates add idempotent cleanup functions accepting a user ID. Retrying a failed delete reruns cleanup.

## Movies, reviews and watchlist API

Owner: Shreyash. Search and details pages call TMDB from the client (`services/tmdb.ts` in the client repo). This API stores what users create, plus a local copy of each movie they touch. The server reads `TMDB_API_KEY` (the same key as the client) to fill that copy from TMDB itself, so stored movie details never depend on what a client sends.

**Status:** the Movie and Review models and the helpers below are implemented. Every route in the table is **planned** and lands in a later PR from the `shreyash/movies-reviews-watchlist` branch; until then, mock against these shapes.

### Shapes

| Name | Shape |
|---|---|
| Movie summary | `{ _id, title, posterPath, releaseDate, genres }`. `_id` is the TMDB ID string, `posterPath` is a TMDB image path or `null`, `releaseDate` is `YYYY-MM-DD` or `null`. |
| Movie snapshot (input, optional) | `{ title?, posterPath?, releaseDate?, genres? }`, sent by the client from TMDB data. It is a fallback only: the server stores TMDB's own data when it can reach TMDB. When it cannot, the snapshot is used only to create a movie that is not stored yet (`title` required), never to change a stored one. |
| Review | `{ _id, rating, text, createdAt, updatedAt, userId, movieId, author?, movie? }`. `rating` is a whole number from 1 to 10 and `text` is 1–2000 characters. `author` is a session-user summary and `movie` is a movie summary; each route below says which it includes. |
| Rating stats | `{ [movieId]: { average, count } }`. `average` is rounded to one decimal place. Only reviews by active accounts count; movies with none are left out. |
| Admin review | A review whose `author` is the session-user summary plus `status` (`active` or `deleting`), or `null` if the account no longer exists, with `movie` included. |
| Watchlist item | `{ movieId, movie, addedAt }`, where `movie` is a movie summary. |

### Routes

| Method and path | Access | Input | Success | Status |
|---|---|---|---|---|
| GET `/api/movies/ratings?ids=603,27205` | Public | Up to 50 TMDB IDs | 200, rating stats | Planned |
| GET `/api/movies/:movieId/reviews` | Public | None | 200, reviews with `author`, newest first | Planned |
| POST `/api/movies/:movieId/reviews` | Signed in | `{ rating, text, movie: snapshot }` | 201, review with `author` and `movie` | Planned |
| PUT `/api/reviews/:rid` | Author or Admin | `{ rating?, text? }` | 200, review with `author` and `movie` | Planned |
| DELETE `/api/reviews/:rid` | Author or Admin | None | 204 | Planned |
| GET `/api/users/:uid/reviews` | Public, active profile | None | 200, reviews with `movie`, newest first | Planned |
| GET `/api/users/:uid/watchlist` | Public, active profile | None | 200, watchlist items, newest first | Planned |
| POST `/api/users/:uid/watchlist` | Signed in as `:uid` | `{ movieId, movie: snapshot }` | 201 when added, 200 when already saved; the item | Planned |
| DELETE `/api/users/:uid/watchlist/:movieId` | Signed in as `:uid` | None | 204, including when already removed | Planned |
| GET `/api/admin/reviews` | Admin | None | 200, the newest 200 admin reviews | Planned |

Errors use `{ message }`: 400 for an invalid movie ID, rating, text or snapshot; 404 when TMDB has no such movie, or when it cannot be verified and no snapshot title was sent; 401 when signed out; 403 when editing someone else's review or watchlist; 404 for a missing review or profile; 409 when the user has already reviewed the movie (edit the existing review instead). Each user has one review per movie. Public review lists, the Home feed and rating stats leave out reviews whose author is being deleted; the feed filters them out before applying its limit.

### Shared server helpers

Reuse these rather than querying the collections directly:

| Helper | Use |
|---|---|
| `parseMovieInput(movieId, snapshot)` and `await upsertMovie(parsed)` in `Movies/dao.js` | Validate the optional snapshot (null when invalid, so return 400), then make sure the Movie is stored. `upsertMovie` uses TMDB data, refreshed at most weekly; it returns `null` when the movie can't be found or verified (return 404). Partial snapshots never blank stored fields. Call them whenever a user reviews, saves or lists a movie. |
| `toMovieSummary(movie)` in `Movies/dao.js` | Movie summary JSON. |
| `findLatestReviews(limit)` in `Reviews/dao.js` | The latest `limit` reviews by active accounts, with `author` and `movie` populated, for the Home feed. |
| `findReviewsByUser(uid)` in `Reviews/dao.js` | A user's reviews with `movie` populated. |
| `findRatingStats(movieIds)` in `Reviews/dao.js` | Rating stats for several movies, active accounts only. |
| `toReviewJson(review)` and `toAdminReviewJson(review)` in `Reviews/dao.js` | Review JSON and admin review JSON. |

**Deletion hooks:** `deleteReviewsByUser(uid)` is implemented in `Reviews/dao.js`. Registering it in `cleanup/userCleanup.js` is **planned**, as is `deleteWatchlistByUser(uid)`, which arrives with the watchlist model.

## Demo seed commands

Set `SEED_PASSWORD` in the local environment or the deployment environment and run `npm run seed:all`. The seven usernames above are reserved. The runner writes only demo users and follows with fixed IDs. It leaves other accounts and data in place. Share the password privately.

The optional `npm run seed:reset` accepts only `mongodb://localhost` or `mongodb://127.0.0.1` and uses a direct connection. It recreates demo accounts, removing their related data via the same cleanup list used for admin deletion. The standard seed command is appropriate for Atlas.

Shreyash adds movie and review seed functions after follows. Itisha adds list seeds after movies and reviews. Each seed function should upsert its records by fixed ID.
