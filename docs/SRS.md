# Software Requirements Specification (SRS) — WellPassage

## 1. Purpose & Scope

**WellPassage** is an AI-powered remote healthcare platform designed to connect patients in Tier-2 and Tier-3 cities with verified super-specialists while keeping fragmented prescriptions, lab reports, and discharge summaries organized in a longitudinal, consent-controlled digital vault.

### Core Non-Negotiable Principles
1. AI only extracts, organizes, and summarizes records. It **never** diagnoses or recommends treatment.
2. Every AI output displays *"AI-assisted summary. Verify against source documents."* and cites source chunks.
3. Explicit patient consent gates all doctor access to records, and every sensitive access is audit-logged.
4. All repository sample data is synthetic.

## 2. User Classes & Characteristics

1. **Patient / Caregiver (`patient`)**: Uploads medical documents (PDF/JPG/PNG) for self or family members, tracks vitals, grants/revokes record consent, discovers specialists, books & pays for consultations, joins video/audio calls, downloads prescription PDFs, and submits reviews.
2. **Specialist Doctor (`doctor`)**: Submits medical license credentials for verification, configures weekly availability & time-off, reviews cited AI pre-consultation briefs and asks RAG Q&A questions, conducts consultations, authors clinical notes, and issues digital prescription PDFs.
3. **Platform Administrator (`admin`)**: Reviews and approves/rejects doctor verification applications, manages users, inspects platform/AI metrics, manages FAQs and contact messages, and audits immutable logs.

## 3. Functional Requirements

- **FR-1 Authentication & RBAC**: Registration (`patient`, `doctor`), email verification, JWT access (15m) + rotating httpOnly refresh tokens in Redis, forgot/reset/change password, role-based access enforcement (`401`/`403`).
- **FR-2 Medical Record Vault & OCR**: Multi-file upload (up to 10 files, 10 MB cap, MIME + magic-byte verification), local/Cloudinary storage, `pdf-parse` + `sharp`/`tesseract.js` OCR, chronological timeline, metadata editing, and deletion (removing files + vector chunks).
- **FR-3 Consent Management**: Granular (`all` or selected `records`) consent with expiration and instant revocation enforced centrally by `consent.service.js`.
- **FR-4 Specialist Discovery & Rule-Based Matching**: Filterable verified doctor directory + keyword-based symptom-to-department suggestion across 16 specializations (`matching.service.js`).
- **FR-5 Slot Computation, Booking & Payments**: Availability + time-off slot generation, concurrency-safe booking (MongoDB partial unique index), mock & Razorpay test-mode payments, 4-hour full cancellation refund policy, and 24h/1h reminders.
- **FR-6 RAG Pre-Consultation Brief & Q&A**: PII de-identification (`deidentify.service.js`), verbatim JSON extraction, semantic chunking, 768-d embeddings, consent-filtered `$vectorSearch` / cosine retrieval, post-generation Zod + citation + medication/lab validation (`summary.service.js`), PDF export, clinician feedback flagging, and cited Q&A.
- **FR-7 Teleconsultation, Prescriptions & Reviews**: Time-windowed Jitsi Meet room + waiting room presence via Socket.io, audio-only fallback, doctor-authored prescription PDF (`pdfkit`), follow-up linking, and post-completion reviews updating doctor ratings.
- **FR-8 Multilingual, Voice & Accessibility**: Full `en`, `hi`, `pa` localization, Web Speech API (`en-IN`, `hi-IN`, `pa-IN`) voice input, larger-text & low-bandwidth modes, keyboard/ARIA compliance.
- **FR-9 Admin & DPDP Compliance**: Verification queue, analytics charts, AI pipeline metrics, immutable CSV-exportable audit logs, patient JSON data export, and account anonymization/deletion.

## 4. Non-Functional Requirements

- **NFR-1 Security**: `bcryptjs` (cost 12), Helmet CSP, CORS allowlist, `express-mongo-sanitize`, `hpp`, rate limiting (`10/15m` auth, `200/15m` API, `20/hr` AI, `5/hr` contact), Pino redaction, X-Request-Id tracing.
- **NFR-2 Performance & Offline Resilience**: Route-level code splitting, PWA Workbox app-shell caching, gzip compression, paginated API queries, low-bandwidth audio fallback.
- **NFR-3 Reliability**: BullMQ exponential backoff retries for AI jobs; LLM outages mark summaries `failed` cleanly without crashing requests.
- **NFR-4 Accessibility**: WCAG 2.1 AA landmarks, `:focus-visible`, skip links, screen-reader error announcements, verified via `axe-core`.

## 5. Assumptions & Constraints

- Payments operate in test/mock mode; real clinical ABDM/ABHA verification and live-money settlement are out of scope.
- Video conferencing embeds Jitsi Meet (`meet.jit.si`) without building a custom WebRTC SFU.
