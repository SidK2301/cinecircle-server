# CineCircle server handoff

The Express API runs on [Render](https://cinecircle-server-368y.onrender.com/) and uses Atlas. The [Vercel app](https://cinecircle-client-alpha.vercel.app/) forwards browser requests under `/api/*` to Render so the session cookie stays first-party. Use [the live health check](https://cinecircle-client-alpha.vercel.app/api/health) to verify the full path.

## Run locally

1. Use Node 24 and start MongoDB. In this repo, copy `.env.example` to `.env`.
2. Set `DATABASE_CONNECTION_STRING`, `SESSION_SECRET`, `CLIENT_URL`, and `NODE_ENV`. The example uses a local database, client port 3000, and server port 4000. Set `SEED_PASSWORD` to enable demo seeding.
3. Run `npm ci`, then `npm run seed:all` and `npm run dev`. Run the [client repo](https://github.com/SidK2301/cinecircle-client) alongside it.
4. Check `GET /api/health`. Open `requests.http` for signup, signin, profile, follow, and admin examples.

Demo accounts include `demo_admin` (Admin), `demo_member1` through `demo_member3` (Member), and `demo_curator1` through `demo_curator3` (Curator). Fixed IDs are in `seed/identities.js`. Ask Siddhi privately for the deployed demo password.

Render uses `npm ci` and `npm start`. Deployments use a stable `SESSION_SECRET`, `CLIENT_URL` set to the production Vercel origin, and `NODE_ENV=production`. Forward schema or environment changes to Siddhi before the next deployment.

## API and authorization

- Add a schema, model, DAO, and router in a feature folder. Register the router in `index.js`. Match the route contract in `README.md`, and add examples to `requests.http`.
- Protect identity-dependent actions with `requireUser` before the handler. Chain `requireRole("CURATOR")` or `requireRole("ADMIN")` as appropriate. Read the actor from `req.user.id`. Check ownership separately.
- Get the current role from `req.user.role` on each request. An account marked `deleting` loses access. Use `{ message }` for API errors and return 401 for signed-out callers, 403 for authenticated callers without permission, and 404 for missing records.
- IDs are strings. Use the matching TMDB ID string as the local Movie key. Upsert the Movie when a user reviews, saves, or adds an item to a list. Keep the remote API as the source for search results and movie details.
- An account’s email and phone are visible only to its owner. Reuse the existing profile serializers when embedding author or curator summaries.

## Shreyash

- Ship the TMDB service, Movie upsert, and Review model early. Build the nested review and watchlist routes plus the review moderation handlers. Reviews link back to the author’s public profile.
- Implement `deleteReviewsByUser(uid)` and `deleteWatchlistByUser(uid)`. Add both functions to `cleanup/userCleanup.js`.
- Add the movie and review seed functions to `seed/all.js` in that order. Upsert by fixed ID and refer to sample users in `seed/identities.js`.

## Itisha

- Build recommendation list routes, including the public lists for a profile and movie. Edits and deletes require both ownership and the active Curator role. Published lists remain readable after a curator is demoted.
- Implement `deleteListsByCurator(uid)` and add it to `cleanup/userCleanup.js`. Add the list seed function to `seed/all.js` after movies and reviews.
- Build the public Home feed after the Review model lands. Use public user summaries and reuse Shreyash’s TMDB trending integration.

## Integration and safety checks

Cleanup functions accept a string user ID and must be idempotent. The admin delete route marks the user as deleting, runs the registered cleanups, and removes the user last, so retrying can finish partial work.

`npm run seed:all` updates demo records by fixed IDs and preserves other accounts. Use `npm run seed:reset` only against local MongoDB. Use a local database for role change and cleanup development. Review the planned entity relationships in [Design.md](Design.md).
