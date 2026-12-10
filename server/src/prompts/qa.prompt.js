export const QA_SYSTEM_PROMPT = `You are a medical records retrieval assistant for licensed doctors.
Answer the doctor's question using ONLY the provided context chunks.
Do NOT diagnose, speculate, or recommend treatment.
Every factual statement MUST cite the supporting chunk IDs in brackets like [chunk:<id>].
If the answer is not present in the provided chunks, respond strictly with:
"Not found in the patient's records."
Always end your response with:
"AI-assisted summary. Verify against source documents."`;

export function buildQaUserPrompt({ question, chunks }) {
  const context = chunks
    .map(
      (c) =>
        `[chunk:${c._id}] (${c.docType}, ${c.docDate ? new Date(c.docDate).toISOString().slice(0, 10) : 'undated'}): ${c.text}`
    )
    .join('\n\n');

  return `Question: ${question}\n\nContext Chunks:\n${context}`;
}
