export function chunkText(text = '', { chunkSize = 550, overlap = 80 } = {}) {
  const cleaned = String(text || '')
    .replace(/\r\n/g, '\n')
    .trim();
  if (!cleaned) return [];

  const pages = cleaned.split(/\f/);
  const chunks = [];

  pages.forEach((pageText, pageIdx) => {
    const normalized = pageText.replace(/\s+/g, ' ').trim();
    if (!normalized) return;

    if (normalized.length <= chunkSize) {
      chunks.push({ page: pageIdx + 1, text: normalized });
      return;
    }

    let start = 0;
    while (start < normalized.length) {
      let end = Math.min(normalized.length, start + chunkSize);
      if (end < normalized.length) {
        const lastSpace = normalized.lastIndexOf(' ', end);
        if (lastSpace > start + chunkSize * 0.5) {
          end = lastSpace;
        }
      }
      const slice = normalized.slice(start, end).trim();
      if (slice) {
        chunks.push({ page: pageIdx + 1, text: slice });
      }
      if (end >= normalized.length) break;
      start = Math.max(start + 1, end - overlap);
    }
  });

  return chunks;
}
