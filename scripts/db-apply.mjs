// Apply SQL to Supabase via the Management API using the personal access token.
// This is the same endpoint the Supabase MCP wraps; handy for applying
// migrations/seeds from the CLI before the MCP is connected.
//
//   node scripts/db-apply.mjs <path-to-file.sql>
//   node scripts/db-apply.mjs --query "select 1;"
//
// Reads SUPABASE_PROJECT_REF and SUPABASE_ACCESS_TOKEN from the environment,
// falling back to .env.local.

import { readFileSync } from "node:fs";

function loadEnvLocal(path = ".env.local") {
  const out = {};
  try {
    for (const line of readFileSync(path, "utf8").split(/\r?\n/)) {
      const m = line.match(/^([A-Za-z0-9_]+)=(.*)$/);
      if (m) out[m[1]] = m[2].trim().split(/\s+/)[0]; // first token; drop trailing comments
    }
  } catch {
    /* no .env.local — rely on process.env */
  }
  return out;
}

const env = loadEnvLocal();
const ref = process.env.SUPABASE_PROJECT_REF || env.SUPABASE_PROJECT_REF;
const token = process.env.SUPABASE_ACCESS_TOKEN || env.SUPABASE_ACCESS_TOKEN;

if (!ref || !token) {
  console.error("Missing SUPABASE_PROJECT_REF or SUPABASE_ACCESS_TOKEN.");
  process.exit(1);
}

const arg = process.argv[2];
if (!arg) {
  console.error("Usage: node scripts/db-apply.mjs <file.sql> | --query \"<sql>\"");
  process.exit(1);
}

const query =
  arg === "--query" ? process.argv[3] ?? "" : readFileSync(arg, "utf8");

if (!query.trim()) {
  console.error("Nothing to run.");
  process.exit(1);
}

const res = await fetch(
  `https://api.supabase.com/v1/projects/${ref}/database/query`,
  {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ query }),
  }
);

const text = await res.text();
console.log("HTTP", res.status);
console.log(text.slice(0, 6000));
if (!res.ok) process.exit(1);
