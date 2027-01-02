# Gamer Assistant Edge Function

## Deployment snapshot

- Supabase function: `gamer-assistant`
- Status at read-only inspection (2027-01-02): active, version 1
- JWT gateway verification: enabled (`verify_jwt=true`)
- Deployed source SHA-256: `21d6e6ffb6695b0820efae1720288f0dd4df895ea725c92cd66230bc7973c26c`
- `index.ts` is a repository mirror of the deployed function source inspected on 2027-01-02. Its header comment is changed to identify it as a mirror; function logic is otherwise retained.

## Required server-side secret

- `OPENAI_API_KEY` — configure only in the Supabase Edge Function secret manager.
- Optional `OPENAI_MODEL`.

Never commit real secret values. The function uses the Supabase anon key and validates the bearer token with `auth.getUser`; it does not use a service-role key.

## Security and behavior notes

- The deployed function requires the configured app Origin and POST method, validates the Supabase user JWT, caps request bodies at 12 KiB, and bounds the selected context.
- The deployed source currently coerces rank fields with `Number(...)`. The client context builder is stricter; align server-side numeric validation before any future deployment.
- Review the output text joining behavior in the deployed source before future changes.
- A distributed per-user rate limit is not implemented. Do not treat an in-memory counter as sufficient for a serverless deployment.

## Important

This folder is source documentation and version control only. Updating these files does **not** deploy or modify the active Supabase function. No secrets, function settings, or deployment were changed during the 2027-01-02 inspection.
