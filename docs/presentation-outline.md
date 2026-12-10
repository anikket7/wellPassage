# Final Viva Presentation Outline — WellPassage

Suggested 12-slide deck structure (~10 minutes + Q&A).

---

## Slide 1: Title & Team
- **Project:** WellPassage — Multilingual Telehealth & Consent-Gated Clinical Record Summarization Platform
- **Stack:** MongoDB (Atlas Vector Search), Express.js, React + Vite + Tailwind, Node.js (`MERN`) + Jitsi + Gemini / Deterministic Mock AI

## Slide 2: Problem Statement
- Rural and Tier-2/3 patients frequently carry fragmented paper prescriptions, WhatsApp lab scans, and regional-language complaints to remote consultations.
- Doctors lose critical consultation minutes hunting through disorganized files; patients struggle with language barriers and repeating medical histories.

## Slide 3: Objectives & Non-Negotiable AI Safety Boundaries
1. Digitize and structure patient-uploaded PDFs/images reliably (OCR + JSON extraction).
2. Protect privacy via PII de-identification, explicit patient-controlled consents, and immutable audit logs.
3. Empower doctors with a cited, strictly non-diagnostic pre-consultation brief and grounded Q&A.
4. Bridge language access with English, Hindi, and Punjabi (`en`, `hi`, `pa`) UI + voice entry.

## Slide 4: System Architecture Overview
- Show the 4-layer diagram from [architecture.md](./architecture.md): React PWA Client -> Express REST + Socket.IO API -> AI & Async Workers (PDF/OCR, De-ID, Gemini/Mock, Vector Retrieval) -> MongoDB / Redis / Cloudinary.

## Slide 5: Role-Based Portals & Core Workflows
- **Patient:** Vault upload (magic-byte verified), chronological timeline, vitals tracker, rule-based symptom-to-specialist helper, 4-step booking + consent scope, DPDP export/deletion.
- **Doctor:** Admin KYC approval, availability management, cited AI Brief + Q&A, Jitsi video consult, structured Prescription PDF.
- **Admin:** Analytics dashboard, KYC verification queue, user moderation, traceable Audit Logs, multilingual FAQ/Contact management.

## Slide 6: Consent & Security Architecture
- Explain `getAllowedRecordIds(doctorId, patientId)` gating ALL record downloads, AI brief generation, and RAG Q&A before embedding similarity runs.
- Highlights from [security-review.md](./security-review.md): JWT + hashed refresh cookie rotation & reuse detection, RBAC, Helmet, Mongo sanitize, magic-byte file checks, and DPDP Act 2023 export/deletion grace window.

## Slide 7: RAG Pipeline & Anti-Hallucination Safeguards
- Pipeline stages: `PDFParse` / Tesseract OCR -> Regex + patient-aware PII `deidentifyText()` -> temp-0.0 JSON extraction -> 550-char overlapping chunks -> 768-dim cosine retrieval (`$vectorSearch` / local fallback).
- **4-Stage Deterministic Guardrail (`validateSummaryContent`):** Zod validation -> source chunk whitelist -> normalized string verification of medications/labs against cited sources -> timeline deduplication & conflict surfacing.

## Slide 8: Live Demo Walkthrough
- Brief checkpoint covering our 3 core journeys: Patient discovery & booking -> Doctor cited brief (`HbA1c 8.4%`, `Metformin` conflict, grounded Q&A) -> Admin verification & audit trail.

## Slide 9: Engineering Verification & Results
- Cite exact figures from [test-report.md](./test-report.md): backend Jest unit + integration coverage, frontend Vitest + `axe-core` accessibility tests, Playwright 3-flow E2E results, i18n parity check (`i18n:check`), and `evalSummaries.js` citation validity & field coverage scores.

## Slide 10: Key Challenges & Design Decisions
- Documented in [decisions.md](./decisions.md): deterministic offline Redis/SMTP/LLM/vector fallbacks for reproducible capstone evaluation; partial unique Mongo index to eliminate double-booked slots; strict `formatDate` locale option normalization.

## Slide 11: Known Limitations & Out-of-Scope Boundaries
- OCR confidence drops on handwritten vernacular prescriptions; AI intentionally avoids clinical judgment/diagnosis; test-mode payments and unsigned electronic prescription stamps only.

## Slide 12: Future Scope & Q&A
- ABDM / ABHA & HPR integration, HL7 FHIR R4 interoperability, Aadhaar e-Sign PDF signatures, native mobile apps, and multi-script vernacular OCR ([future-scope.md](./future-scope.md)).
