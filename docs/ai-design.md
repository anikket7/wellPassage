# AI Pipeline & Guardrails Design — WellPassage

> **Core Safety Rule:** WellPassage AI **never** diagnoses conditions, recommends treatments, or adjusts medications. It strictly extracts, structures, and summarizes patient-uploaded records with chunk-level source citations. Every AI artifact carries: *"AI-assisted summary. Verify against source documents."*

## 1. End-to-End RAG Architecture

```
Upload (PDF/PNG/JPG) ─▶ Magic-byte & 10MB validation ─▶ Storage (Cloudinary / local)
   │
   ▼
Async Queue (BullMQ / inline fallback in ingestion.worker.js)
   ├─ 1. Text Extraction (ocr.service.js): PDFParse v2 text extraction, fallback to sharp + tesseract.js OCR
   ├─ 2. De-identification (deidentify.service.js): Strips name, email, phone, Aadhaar-like IDs, PIN, address
   ├─ 3. Structured Extraction (extraction.service.js): JSON extraction via llm.service.js (temp 0.0)
   ├─ 4. Chunking (chunking.service.js): 550-char chunks with 80-char overlap preserving page numbers
   └─ 5. Embedding (embedding.service.js): 768-dim embeddings stored in Chunk collection (`embedding`)

Doctor Opens Patient Brief / Asks Q&A
   ├─ 1. Consent Gate (consent.service.js): `getAllowedRecordIds(doctorId, patientId)` + audit log
   ├─ 2. Retrieval (retrieval.service.js): Atlas `$vectorSearch` on `chunk_vector_index` (cosine, topK=8..16)
   │      with pre-filter `{ patient, record: { $in: allowedIds } }`, or in-process cosine fallback
   ├─ 3. Synthesis (summary.service.js): JSON brief (temp 0.1) or cited Q&A with `[chunk:<id>]` markers
   └─ 4. Deterministic Validation (`validateSummaryContent`): Zod schema + source ID & entity verification
```

## 2. PII De-identification (`server/src/services/deidentify.service.js`)
Before any document text is transmitted to an external LLM (`GEMINI_API_KEY` via `@google/generative-ai`), `deidentifyText()` masks personally identifiable tokens while keeping clinical values untouched:
- Email addresses -> `[REDACTED_EMAIL]`
- 12-digit Aadhaar-like IDs -> `[REDACTED_ID]`
- 10-digit / `+91`-prefixed Indian phone numbers -> `[REDACTED_PHONE]`
- Contextual 6-digit postal PIN codes -> `[REDACTED_PIN]`
- Labeled `Patient Name:` and `Address:` lines -> `[REDACTED_NAME]`, `[REDACTED_ADDRESS]`
- Explicit tokens of the patient's known name (`patientName` parts >= 3 chars) and `patientId` -> `[REDACTED_NAME]`, `[REDACTED_PATIENT_ID]`

Note: Original unredacted PDFs/images remain readable only to the owning patient and explicitly consented doctors via signed/authenticated file routes.

## 3. Prompt Specifications

### 3.1 Extraction Prompt (`server/src/prompts/extraction.prompt.js`)
- System role instructs extraction from de-identified text **only**, verbatim value retention (no unit conversions or calculations), `null`/`[]` for absent fields, and strict non-inference.
- Output JSON schema: `documentType`, `documentDate`, `providerName`, `diagnoses`, `medications`, `labValues`, `procedures`, `allergies`, `notes`.

### 3.2 Brief Summary Prompt (`server/src/prompts/summary.prompt.js`)
- System role instructs summarization for licensed doctors using **only** provided chunks (`temperature: 0.1`), explicit `"Not found in records"` / `missingInfo` when absent, mandatory `"sources": ["chunkId"]` on every claim, explicit `"conflicts"` detection when doses or facts disagree across records, and verbatim numbers/units/drug names.

### 3.3 Grounded Q&A Prompt (`server/src/prompts/qa.prompt.js`)
- Retrieves top 8 consent-filtered chunks (`retrieveConsentedChunks`).
- Forces inline bracket citations `[chunk:<id>]`, returns strictly `"Not found in the patient's records."` when unsupported, and ends with *"AI-assisted summary. Verify against source documents."*

## 4. Deterministic Post-Generation Validation (`validateSummaryContent`)
Implemented in deterministic JavaScript + Zod inside [`summary.service.js`](../server/src/services/summary.service.js) (never trusting raw LLM output blindly):
1. **Schema Check (`summaryContentSchema`)**: Validates exact structure; on malformed JSON, `generateSummaryForAppointment` retries once before failing cleanly.
2. **Source ID Whitelist**: Every `sources` ID must belong to the current patient's retrieved chunk set; foreign/hallucinated IDs are stripped and counted in `validationReport.invalidSourceIdsRemoved`. Items left with zero valid sources are dropped (`no_valid_sources`).
3. **Clinical Fact Grounding**: Every medication name in `currentMedications` and every `test` + `value` pair in `abnormalFindings` is normalized and verified against its cited chunk text or the record's verified `extractedData`. Mismatches are dropped and logged in `validationReport.unverifiedClaimsFlagged`.
4. **Timeline Normalization**: Timeline events are deduplicated by `(date, normalized event)` and sorted ascending by date.

## 5. Vector Search & Local / Mock Providers
- **Atlas Vector Index**: `chunk_vector_index` on `chunks` (`embedding`: 768 dimensions, `cosine` similarity, pre-filtered on `patient`, `record`, and `docType`). Created via `node server/scripts/createVectorIndex.js`.
- **Resilient Fallbacks**:
  - `retrieval.service.js`: Executes `$vectorSearch` aggregation first and falls back transparently to in-process cosine similarity over consent-filtered `Chunk` documents on local MongoDB or test environments.
  - `llm.service.js`: Uses Google Gemini when `GEMINI_API_KEY` is configured (`LLM_PROVIDER=gemini`) and provides a deterministic `mock` extractor, brief builder, FNV-1a 768-dim normalized embedding generator, and Q&A responder when `LLM_PROVIDER=mock` or in offline dev/CI.

## 6. Evaluation Method & Observed Results
Evaluation script: `node server/scripts/evalSummaries.js` (reads ready `Summary` documents produced from `seed.js` synthetic clinical records and audits every cited item against the owning patient's `Chunk` collection):
- **Citation validity rate** (`validCitations / totalItems`): Checked across all sections (`pastHistory`, `currentMedications`, `allergies`, `abnormalFindings`, `timeline`, `conflicts`); fails build if `< 95%`.
- **Field coverage rate**: Measures presence across 5 core clinical dimensions (`chiefComplaint`, `pastHistory`, `currentMedications`, `abnormalFindings`, `timeline`).
- Observed run results are recorded in [test-report.md](./test-report.md) after final verification.

## 7. Limitations & Ethical Considerations
- **No Clinical Judgment**: Outputs are strictly extractive; clinicians must inspect linked source documents (`SourceLink`) before prescribing or modifying care.
- **OCR Quality Sensitivity**: Blurry camera photos or handwritten vernacular prescriptions yield lower `ocrConfidence`, surfaced directly as source caveats rather than guessed text.
- **Consent & Zero-Leakage Guarantee**: Cross-patient or unconsented chunk leakage is structurally impossible in retrieval because `getAllowedRecordIds(doctorId, patientId)` resolves allowed record IDs before any embedding comparison executes.
