const allowedOrigin = Deno.env.get("GAMER_PLACE_ALLOWED_ORIGIN") ?? "";
const clientId = Deno.env.get("TWITCH_CLIENT_ID") ?? "";
const clientSecret = Deno.env.get("TWITCH_CLIENT_SECRET") ?? "";

let cachedToken = "";
let tokenExpiresAt = 0;

const corsHeaders = (origin: string) => ({
  "Access-Control-Allow-Origin": origin === allowedOrigin ? origin : "null",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Vary": "Origin",
});

function json(data: unknown, status: number, headers: HeadersInit = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", ...headers },
  });
}

async function getAccessToken(): Promise<string> {
  if (cachedToken && Date.now() < tokenExpiresAt - 60_000) return cachedToken;
  const response = await fetch("https://id.twitch.tv/oauth2/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    signal: AbortSignal.timeout(10_000),
    body: new URLSearchParams({
      client_id: clientId,
      client_secret: clientSecret,
      grant_type: "client_credentials",
    }),
  });
  if (!response.ok) throw new Error("IGDB_AUTH_FAILED");
  const payload = await response.json();
  if (typeof payload.access_token !== "string" || !Number.isFinite(payload.expires_in)) {
    throw new Error("IGDB_AUTH_INVALID_RESPONSE");
  }
  cachedToken = payload.access_token;
  tokenExpiresAt = Date.now() + payload.expires_in * 1000;
  return cachedToken;
}

async function readLimitedJson(request: Request, maxBytes: number): Promise<unknown> {
  const reader = request.body?.getReader();
  if (!reader) throw new Error("EMPTY_BODY");
  const chunks: Uint8Array[] = [];
  let total = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      total += value.byteLength;
      if (total > maxBytes) {
        await reader.cancel();
        throw new Error("REQUEST_TOO_LARGE");
      }
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }
  const bytes = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return JSON.parse(new TextDecoder().decode(bytes));
}

async function readLimitedText(response: Response, maxBytes: number): Promise<string> {
  const reader = response.body?.getReader();
  if (!reader) return "";
  const chunks: Uint8Array[] = [];
  let total = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      total += value.byteLength;
      if (total > maxBytes) {
        await reader.cancel();
        throw new Error("PROVIDER_RESPONSE_TOO_LARGE");
      }
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }
  const bytes = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return new TextDecoder().decode(bytes);
}

Deno.serve(async (request) => {
  const origin = request.headers.get("origin") ?? "";
  const cors = corsHeaders(origin);

  if (request.method === "OPTIONS") {
    if (!allowedOrigin || origin !== allowedOrigin) return new Response(null, { status: 403 });
    return new Response("ok", { headers: cors });
  }
  if (request.method !== "POST") return json({ error: "METHOD_NOT_ALLOWED" }, 405, cors);
  if (!allowedOrigin || origin !== allowedOrigin) return json({ error: "ORIGIN_NOT_ALLOWED" }, 403, cors);
  if (!request.headers.get("authorization")?.startsWith("Bearer ")) {
    return json({ error: "AUTH_REQUIRED" }, 401, cors);
  }
  if (!clientId || !clientSecret) return json({ error: "SERVER_NOT_CONFIGURED" }, 503, cors);

  let query: string;
  try {
    const body = await readLimitedJson(request, 2048);
    query = body && typeof body === "object" && "query" in body && typeof body.query === "string"\n      ? body.query.trim()\n      : "";
  } catch (error) {
    if (error instanceof Error && error.message === "REQUEST_TOO_LARGE") {
      return json({ error: "REQUEST_TOO_LARGE" }, 413, cors);
    }
    return json({ error: "INVALID_JSON" }, 400, cors);
  }
  if (!query || query.length > 80) return json({ error: "INVALID_QUERY" }, 400, cors);

  try {
    const token = await getAccessToken();
    const igdbResponse = await fetch("https://api.igdb.com/v4/games", {
      method: "POST",
      headers: {
        "Client-ID": clientId,
        "Authorization": `Bearer ${token}`,
        "Content-Type": "text/plain",
      },
      signal: AbortSignal.timeout(10_000),
      body: `search "${query.replace(/["\\\\]/g, " ")}"; fields id,name,summary,first_release_date,platforms; limit 10;`,
    });
    if (!igdbResponse.ok) {
      if (igdbResponse.status === 401) {
        cachedToken = "";
        tokenExpiresAt = 0;
      }
      return json({ error: "CATALOG_PROVIDER_ERROR" }, 502, cors);
    }
    const records = JSON.parse(await readLimitedText(igdbResponse, 256 * 1024));
    if (!Array.isArray(records)) return json({ error: "INVALID_PROVIDER_RESPONSE" }, 502, cors);

    const games = records
      .filter((record) =>
        record &&
        typeof record === "object" &&
        Number.isSafeInteger(record.id) &&
        record.id > 0 &&
        typeof record.name === "string" &&
        record.name.trim().length > 0
      )
      .map((record) => ({
        source: "igdb",
        externalId: record.id,
        name: record.name.trim().slice(0, 160),
        summary: typeof record.summary === "string" ? record.summary.trim().slice(0, 1200) : "",
        firstReleaseDate: Number.isSafeInteger(record.first_release_date) && record.first_release_date > 0
          ? record.first_release_date
          : null,
        platforms: Array.isArray(record.platforms)
          ? [...new Set(record.platforms.filter((id: unknown) => Number.isSafeInteger(id) && (id as number) > 0))]
          : [],
      }));
    return json({ games }, 200, cors);
  } catch {
    return json({ error: "CATALOG_UNAVAILABLE" }, 502, cors);
  }
});
