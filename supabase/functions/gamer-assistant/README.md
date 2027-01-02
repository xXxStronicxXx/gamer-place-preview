# Gamer Assistant Edge Function

## Deployment snapshot

- Supabase function: `gamer-assistant`
- Status at read-only inspection (2027-01-02): active, version 1
- JWT gateway verification: enabled (`verify_jwt=true`)
- Deployed source SHA-256: `21d6e6ffb6695b0820efae1720288f0dd4df895ea725c92cd66230bc7973c26c`
- The deployed source snapshot was inspected on 2027-01-02 and its SHA-256 is recorded above. `index.ts` is now a **proposed local hardening candidate**, not an exact mirror and not deployed. It adds streamed request-size enforcement, strict numeric rank validation, safer context shape filtering, and correct newline joining.

## Required server-side secret

- `OPENAI_API_KEY` — configure only in the Supabase Edge Function secret manager.
- Optional `OPENAI_MODEL`.

Never commit real secret values. The function uses the Supabase anon key and validates the bearer token with `auth.getUser`; it does not use a service-role key.

## Security and behavior notes

- The deployed function requires the configured app Origin and POST method, validates the Supabase user JWT, caps request bodies at 12 KiB, and bounds the selected context.
- The deployed source currently coerces rank fields with `Number(...)`. The client context builder is stricter; align server-side numeric validation before any future deployment.
- The deployed v1 source used a literal backslash-n separator when combining answer chunks; the local candidate fixes this to a real newline.
- A distributed per-user rate limit is not implemented. Do not treat an in-memory counter as sufficient for a serverless deployment.

## Important

This folder is source documentation and version control only. Updating these files does **not** deploy or modify the active Supabase function. No secrets, function settings, or deployment were changed during the 2027-01-02 inspection.
