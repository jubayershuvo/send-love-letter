#!/usr/bin/env node
/**
 * Copies the timed lyrics from your ORIGINAL HTML project into this Next.js app.
 *
 * Usage (run from the Next.js project root):
 *   node scripts/extract-lyrics.mjs path/to/surprise-two-henna.vercel.app/assets/index-7HaHvbnf.js
 *
 * It writes one file per song to  public/lyrics/<track-id>.json
 * (anyone, give-me-your-forever, intentions, adore-you), which the player
 * loads automatically.
 */
import fs from "node:fs";
import path from "node:path";

const auto = process.argv.includes("--auto");

/** Find the bundle: given path, or any assets/index-*.js inside ./old-html */
function findBundle() {
  const arg = process.argv[2];
  if (arg && !arg.startsWith("--") && fs.existsSync(arg)) return arg;
  const root = path.join(process.cwd(), "old-html");
  if (!fs.existsSync(root)) return null;
  const stack = [root];
  while (stack.length) {
    const dir = stack.pop();
    for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, e.name);
      if (e.isDirectory()) stack.push(full);
      else if (/^index-.*\.js$/.test(e.name)) return full;
    }
  }
  return null;
}

const src = findBundle();
if (!src) {
  if (auto) process.exit(0); // nothing to do, stay silent
  console.error("Put your HTML project folder inside ./old-html  (or pass the path to assets/index-XXXX.js)");
  process.exit(1);
}

const code = fs.readFileSync(src, "utf8");
const outDir = path.join(process.cwd(), "public", "lyrics");
fs.mkdirSync(outDir, { recursive: true });

/** Return the index just after the bracket that closes the one at `start` (string-aware). */
function matchBracket(s, start) {
  let depth = 0;
  let quote = null;
  for (let i = start; i < s.length; i++) {
    const c = s[i];
    if (quote) {
      if (c === "\\") i++;
      else if (c === quote) quote = null;
    } else if (c === '"' || c === "'" || c === "`") quote = c;
    else if (c === "[") depth++;
    else if (c === "]" && --depth === 0) return i + 1;
  }
  throw new Error("Unbalanced brackets");
}

let found = 0;
const re = /id:\s*"([^"]+)"\s*,\s*title:[^]*?lyrics:\s*\[/g;
let m;
while ((m = re.exec(code))) {
  const id = m[1];
  const start = m.index + m[0].length - 1;
  const end = matchBracket(code, start);
  const lines = new Function(`return ${code.slice(start, end)}`)();
  if (!Array.isArray(lines) || !lines.length) continue;
  fs.writeFileSync(path.join(outDir, `${id}.json`), JSON.stringify(lines, null, 2));
  console.log(`✓ ${id}: ${lines.length} lines`);
  found++;
  re.lastIndex = end;
}

if (!found) {
  if (auto) process.exit(0);
  console.error("No lyrics found. Make sure you pointed at the assets/index-*.js file.");
  process.exit(1);
}
