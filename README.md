# CineCircle API

## Run locally

Use Node 24 and a running MongoDB instance. Copy `.env.example` to `.env`, set a random `SESSION_SECRET`, then run `npm ci` and `npm run dev`. The default API port is 4000. The client forwards `/api/*` to this service and uses first-party session cookies.

On Render, set `DATABASE_CONNECTION_STRING` to the Atlas connection string for the `cinecircle` database, `SESSION_SECRET` to a stable secret, `CLIENT_URL` to the Vercel origin, and `NODE_ENV=production`. Use `npm ci` as the build command and `npm start` as the start command. Set the client’s `API_ORIGIN` to the Render origin before deploying to Vercel. Check `/api/health` through Vercel before testing accounts.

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

## Demo seed commands

Set `SEED_PASSWORD` in the local environment or the deployment environment and run `npm run seed:all`. The seven usernames above are reserved. The runner writes only demo users and follows with fixed IDs. It leaves other accounts and data in place. Share the password privately.

The optional `npm run seed:reset` accepts only `mongodb://localhost` or `mongodb://127.0.0.1` and uses a direct connection. It recreates demo accounts, removing their related data via the same cleanup list used for admin deletion. The standard seed command is appropriate for Atlas.

Shreyash adds movie and review seed functions after follows. Itisha adds list seeds after movies and reviews. Each seed function should upsert its records by fixed ID.
