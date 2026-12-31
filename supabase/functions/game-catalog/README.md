# IGDB metadata Edge Function (prepared, not deployed)

This folder contains a server-side metadata proxy only. It intentionally does not request or return cover, artwork, screenshot, logo, or image URL fields.

## Required secrets

Set these only in the Supabase Edge Function secret manager:

- `TWITCH_CLIENT_ID`
- `TWITCH_CLIENT_SECRET`
- `GAMER_PLACE_ALLOWED_ORIGIN` — exact public origin, e.g. the deployed GitHub Pages origin (no path, no trailing slash).

Never commit real values or a populated `.env` file.

## Security model

- Supabase gateway JWT verification remains enabled (`verify_jwt = true`).
- Requests must carry a valid Supabase user JWT and come from the exact configured browser origin.
- Only POST requests with a short search query are accepted.
- The function obtains and caches a Twitch app access token server-side.
- IGDB fields are allow-listed; image fields are not queried or returned.
- Request bodies are streamed and capped at 2 KiB; upstream responses are capped at 256 KiB.
- Twitch and IGDB requests have a 10-second timeout.\n- Provider errors are returned without leaking upstream response bodies or credentials.\n- A distributed per-user request quota is still required before public production use; in-memory limits would not be reliable across serverless instances.
- The current function has no distributed cache or quota store. Add both before enabling public search at scale.
- CORS is not authentication. The JWT gateway check remains required.

## Not yet live

No Supabase project has been linked, configured, changed, or deployed by this preparation. Before deployment, the project owner must review the exact project, verify the current Twitch/IGDB agreement and attribution, set secrets in the dashboard, and approve deployment. The browser app is not yet wired to call this endpoint.
