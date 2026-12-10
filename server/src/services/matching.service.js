import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const specializationKeywords = JSON.parse(
  fs.readFileSync(path.join(__dirname, '../data/specialization-keywords.json'), 'utf8')
);

export function suggestSpecializations(complaintText = '') {
  const normalized = String(complaintText).toLowerCase().trim();
  if (!normalized) {
    return [
      {
        specialization: 'General Medicine',
        score: 0,
        matchedKeywords: [],
        description: specializationKeywords['General Medicine']?.description || '',
      },
    ];
  }

  const tokens = normalized
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter(Boolean);
  const tokenSet = new Set(tokens);

  const scored = [];
  for (const [specialization, config] of Object.entries(specializationKeywords)) {
    const matchedKeywords = [];
    let score = 0;

    for (const kw of config.keywords || []) {
      const kwLower = kw.toLowerCase();
      if (kwLower.includes(' ')) {
        if (normalized.includes(kwLower)) {
          score += 2;
          matchedKeywords.push(kw);
        }
      } else if (tokenSet.has(kwLower) || normalized.includes(kwLower)) {
        score += tokenSet.has(kwLower) ? 2 : 1;
        matchedKeywords.push(kw);
      }
    }

    if (score > 0) {
      scored.push({
        specialization,
        score,
        matchedKeywords,
        description: config.description || '',
      });
    }
  }

  scored.sort((a, b) => b.score - a.score || a.specialization.localeCompare(b.specialization));

  if (!scored.length) {
    return [
      {
        specialization: 'General Medicine',
        score: 0,
        matchedKeywords: [],
        description: specializationKeywords['General Medicine']?.description || '',
      },
    ];
  }

  return scored.slice(0, 3);
}
