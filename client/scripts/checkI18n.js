import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const localesDir = path.resolve(__dirname, '../src/i18n/locales');
const languages = ['en', 'hi', 'pa'];

function flattenKeys(obj, prefix = '') {
  const keys = [];
  for (const [k, v] of Object.entries(obj)) {
    const full = prefix ? `${prefix}.${k}` : k;
    if (v && typeof v === 'object' && !Array.isArray(v)) {
      keys.push(...flattenKeys(v, full));
    } else {
      keys.push([full, v]);
    }
  }
  return keys;
}

const maps = {};
for (const lang of languages) {
  const raw = fs.readFileSync(path.join(localesDir, `${lang}.json`), 'utf8');
  maps[lang] = new Map(flattenKeys(JSON.parse(raw)));
}

const baseKeys = Array.from(maps.en.keys());
let hasError = false;

for (const lang of ['hi', 'pa']) {
  const missing = baseKeys.filter((k) => !maps[lang].has(k) || !String(maps[lang].get(k)).trim());
  const extra = Array.from(maps[lang].keys()).filter((k) => !maps.en.has(k));
  if (missing.length) {
    console.error(`[${lang}] Missing or empty keys:`, missing);
    hasError = true;
  }
  if (extra.length) {
    console.error(`[${lang}] Extra keys not in en.json:`, extra);
    hasError = true;
  }
}

if (hasError) {
  process.exit(1);
}
console.log(`i18n parity check passed (${baseKeys.length} keys across en, hi, pa).`);
