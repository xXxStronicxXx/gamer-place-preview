import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const source = await readFile(new URL("../supabase/functions/gamer-assistant/index.ts", import.meta.url), "utf8");

test("Gamer Assistant server validates a real Supabase user token", () => {
  assert.match(source, /authorization\?\.startsWith\("Bearer "\)/);
  assert.match(source, /authClient\.auth\.getUser\(token\)/);
  assert.match(source, /requestOrigin !== appOrigin/);
});

test("Gamer Assistant server bounds request bodies while streaming", () => {
  assert.match(source, /request\.body\?\.getReader\(\)/);
  assert.match(source, /total > maxBytes/);
  assert.match(source, /readBoundedBody\(request, 12000\)/);
});

test("Gamer Assistant server rejects numeric strings instead of coercing rank fields", () => {
  assert.match(source, /Number\.isSafeInteger\(value\)/);
  assert.match(source, /level: boundedInteger\(rank\.level, 1, 1, 70\)/);
  assert.doesNotMatch(source, /Number\(rank\.(?:level|prestige|totalXp|progress|xpToNextLevel)\)/);
});

test("Gamer Assistant server joins output text with real newline separators", () => {
  assert.match(source, /\.join\("\\n"\)\.trim\(\)/);
});

test("Gamer Assistant server keeps its OpenAI key server-side", () => {
  assert.match(source, /Deno\.env\.get\("OPENAI_API_KEY"\)/);
  assert.doesNotMatch(source, /SUPABASE_SERVICE_ROLE_KEY|service_role/i);
});
