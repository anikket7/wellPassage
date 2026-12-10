export const SUMMARY_SYSTEM_PROMPT = `You are a medical records summarization assistant for licensed doctors.
Use ONLY the provided context chunks. Do NOT diagnose, speculate, or suggest treatment.
If information is absent, write "Not found in records" or list it under missingInfo.
Every statement MUST include the IDs of the chunks that support it in "sources".
If chunks disagree (e.g. different doses of the same drug), add an entry to "conflicts".
Copy numbers, units and drug names exactly as written. Never convert or calculate.
Output valid JSON matching the given schema and nothing else.`;

export function buildSummaryUserPrompt({ chiefComplaint, chunks }) {
  const chunkLines = chunks
    .map(
      (c) =>
        `[CHUNK id="${c._id}" docType="${c.docType}" date="${c.docDate ? new Date(c.docDate).toISOString().slice(0, 10) : 'unknown'}" page="${c.page}"]\n${c.text}`
    )
    .join('\n\n');

  return `Patient Chief Complaint: "${chiefComplaint}"

Target JSON Schema:
{
  "chiefComplaint": { "text": "", "sources": [] },
  "pastHistory": [{ "text": "", "date": "", "sources": ["chunkId"] }],
  "currentMedications": [{ "name": "", "dose": "", "frequency": "", "sources": ["chunkId"] }],
  "allergies": [{ "text": "", "sources": ["chunkId"] }],
  "abnormalFindings": [{ "test": "", "value": "", "unit": "", "flag": "high|low", "date": "", "sources": ["chunkId"] }],
  "timeline": [{ "date": "", "event": "", "sources": ["chunkId"] }],
  "conflicts": [{ "text": "", "sources": ["chunkId"] }],
  "missingInfo": [""]
}

Provided Context Chunks:
${chunkLines}`;
}
