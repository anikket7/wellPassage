# Changelog

All notable changes to WellPassage will be documented in this file.

## [Unreleased]

### Phase 1 - Foundation, Design System, Auth
- Added `DESIGN.md` design contract locking clinical ledger surface tokens (`#FBFBFA` / `#111313`), deep teal (`#0F6A62`), roasted ochre signal (`#9A4D12`), restrained radius scale, and multi-script typography (`Bitter`, `IBM Plex Sans`, `IBM Plex Mono`, `Noto Serif/Sans Devanagari`, `Noto Serif/Sans Gurmukhi`).
- Replaced stock brand mark with geometric `BrandMark`, removed glassmorphic blur and emerald/slate defaults across UI primitives, refined `PublicLayout`/`DashboardLayout`, and redesigned auth screens (`Login`, `Register`, `VerifyEmail`, `ForgotPassword`, `ResetPassword`) around an asymmetric clinic check-in desk layout.
- Scaffolded monorepo (`server` + `client`), ESLint, Prettier, Husky, docker-compose, GitHub Actions CI.
- Built Express 4 server base with Zod env validation, Mongoose, Redis/in-memory fallback, Pino logging with redaction and request IDs, OpenAPI/Swagger `/api/docs`, `/health`, `/ready`.
- Added `User`, `PatientProfile`, `DoctorProfile`, and `AuditLog` models.
- Implemented full authentication cycle (register, email verification, login, rotating refresh tokens, logout, forgot/reset/change password) and RBAC (`requireRole`).
- Built React 18 + Vite + Tailwind CSS medical design system with light/dark theme, accessible UI primitives, `PublicLayout`, `DashboardLayout`, `AuthContext`, Axios refresh interceptor, route guards, and auth pages.

### Phase 2 - Public Marketing Website
- Audited and redesigned `Home` and all public pages (`About`, `HowItWorks`, `Specialists`, `Pricing`, `Faq`, `Contact`, `LegalPages`) against `DESIGN.md` and `avoid-ai-design`: varied container measures, replaced gradient hero and `bg-slate-900` dark band with clinical paper and `bg-primary-900`, removed `I3`/`L6`/`SD8`/`SD9` tells, and unified typography and semantic tokens.
- Added `Faq`, `ContactMessage` models, `specialization-keywords.json` (16 specialties), and `/api/public` routes (`specializations`, `faqs`, `stats`, `contact`).
- Built lazy-loaded public marketing pages: `Home`, `About`, `HowItWorks`, `Specialists`, `Pricing`, `Faq`, `Contact`, `PrivacyPolicy`, `TermsOfService`, `MedicalDisclaimer`, `NotFound`.
- Added SEO (`react-helmet-async`, `robots.txt`, `sitemap.xml`, OG tags) and PWA basics (`manifest.webmanifest`, `vite-plugin-pwa`).

### Phase 3 - Patient Records and Consent
- Aligned `DisclaimerBanner`, `SourceLink`, `StatCard`, `RecordCard`, `FileDropzone`, and patient portal screens (`Dashboard`, `Records`, `RecordDetail`, `Timeline`, `Consents`, `Profile`) with `DESIGN.md` tokens, tabular monospace readouts, and teal/ochre Recharts styling.
- Added `MedicalRecord`, `Chunk`, `Consent`, and `Vital` models with local/Cloudinary storage service and Multer magic-byte upload validation.
- Built `/api/patients`, `/api/vitals`, `/api/records`, and `/api/consents` endpoints with central `consent.service.js` enforcement and audit logging.
- Built Patient Dashboard, Records (grid/list, filters, dropzone upload), Record Detail (PDF/image viewer, OCR/extracted tabs, metadata edit, delete), Timeline, Consents, and Profile/Family/Vitals (Recharts) pages.

### Phase 4 - Doctors, Availability, Booking, Payments
- Redesigned `DoctorCard` around the strict 5-part clinical hierarchy (name, specialization, languages, fee, next available slot) without decorative icons/badges, and aligned `SlotPicker`, `DoctorSearch`, `DoctorProfile`, `BookConsultation`, `patient/Appointments`, and `doctor/*` pages with `DESIGN.md`.
- Added `Appointment` (with partial unique slot index), `Payment`, `Notification`, and `Review` models.
- Implemented doctor search, slot computation, rule-based specialist matching (`matching.service.js`), concurrency-safe booking, validated lifecycle transitions, mock & Razorpay test-mode payment service with 4h refund policy, Socket.io real-time notifications, and 24h/1h reminder scheduling.
- Built Doctor Search, Doctor Public Profile, 5-step Booking Stepper, Patient Appointments, and Doctor Dashboard/Appointments/Availability/KYC Profile pages.

### Phase 5 - AI Pipeline (RAG)
- Aligned `PatientBrief` UI with `DESIGN.md`: eliminated `SD1` amber conflict card and uppercase table headers, applied monospace lab/date/chunk formatting, and fixed `&amp;` literal inside `CardHeader`.
- Built `llm.service.js` (Google Gemini + deterministic mock mode, 3x exponential backoff retries, usage logging), `deidentify.service.js`, `ocr.service.js` (`pdf-parse` + `sharp`/`tesseract.js`), `chunking.service.js`, `extraction.service.js`, `embedding.service.js`, `retrieval.service.js` (consent-filtered `$vectorSearch` + cosine fallback), and `summary.service.js` (post-generation Zod + citation + medication/lab validation, PDF export via `pdfkit`, Q&A).
- Added BullMQ queues/workers (`ingestion`, `summary`), `/api/summaries` routes, `scripts/createVectorIndex.js`, `scripts/seed.js`, and `scripts/evalSummaries.js`.
- Built Doctor `PatientBrief` page with `DisclaimerBanner`, `SourceLink` drawer, severity-styled abnormal findings, medications table, feedback flagging, PDF export, and Q&A chat.

### Phase 6 - Video Consultation, Prescriptions, Reviews
- Aligned `WaitingRoom`, `ConsultationRoom`, and `Prescriptions` screens with `DESIGN.md` tokens, neutral video containers, print-ready clinic typography, and tabular dosage/duration columns.
- Added `Prescription` model, `pdf.service.js`, `prescription.service.js`, `review.service.js`, and `/api/consultations`, `/api/prescriptions`, `/api/reviews` routes.
- Built `WaitingRoom` (camera/mic check, Socket.io presence, audio-only mode), `ConsultationRoom` (Jitsi Meet embed, low-bandwidth fallback toggle, collapsible AI brief, autosaving clinical notes, prescription modal, complete & follow-up flow), `PrescriptionsList`/`PrescriptionDetail` (PDF download + print), and post-consultation Review modal.

### Phase 7 - Multilingual, Voice, Accessibility
- Aligned `VoiceInputButton` with `DESIGN.md` tokens (replacing `animate-pulse` with high-contrast recording ring) and updated `nav.register` CTA across `en`/`hi`/`pa` locales to action-specific `"Create Account"`.
- Completed `en`, `hi`, and `pa` i18n bundles with parity check script (`npm run i18n:check`) and profile language persistence (`PUT /api/auth/language`).
- Added `VoiceInputButton` (Web Speech API `en-IN`, `hi-IN`, `pa-IN` with graceful unsupported fallback) and debounced live specialist suggestions on `DoctorSearch` and `BookConsultation`.
- Added larger-text & low-bandwidth toggles in dashboard user menu and automated `axe-core` accessibility tests.

### Phase 8 - Admin Console and Analytics
- Aligned `admin/*` pages (`Dashboard`, `DoctorQueue`, `Users`, `Appointments`, `AuditLogs`, `ContentManager`) with `DESIGN.md` tokens, tabular monospace timestamps/IDs, and teal/ochre Recharts series; removed `I3` worn icon glyphs in `DoctorQueue`; added account status filtering in `Users`, `actor`/`patient` filtering in `AuditLogs`, and inline FAQ editing in `ContentManager`.
- Built `/api/admin` routes (KPI stats, Recharts series, AI pipeline metrics, doctor verification queue with license document preview and approval/rejection email, user activation toggle, appointments overview, append-only audit log viewer with CSV export, FAQ CRUD, contact message inbox).
- Added DPDP Act 2023 patient data export (`GET /api/patients/me/export`) and account anonymization/deletion (`DELETE /api/patients/me/account`) flows.
- Built Admin Dashboard, DoctorQueue, Users, Appointments, AuditLogs, and ContentManager pages.

### Phase 9 - Testing, Performance, Hardening
- Aligned `ErrorBoundary` and `OfflineBanner` with `DESIGN.md` semantic typography and roasted ochre caution banner styling alongside verified `403`/`404`/`500` error pages.
- Added comprehensive service unit/integration tests raising server `services/` coverage above 74% statements / 78% lines across 9 Jest test suites (42 tests).
- Added client `ErrorBoundary`, `OfflineBanner`, `403` and `500` error pages, and `Cache-Control` headers on public API endpoints.
- Configured Playwright E2E suite (`playwright.config.js`, `e2e/flows.spec.js`) covering patient booking/payment, doctor brief/Q&A, and admin verification flows.
- Completed `docs/security-review.md` with production `npm audit --omit=dev` findings and runtime mitigations.

### Phase 10 - Deployment and Documentation
- Verified `docker-compose.yml`, `server/Dockerfile`, `client/Dockerfile`, `client/nginx.conf`, `vercel.json`, `render.yaml`, `.github/workflows/ci.yml`, and `.env.example` templates with zero committed secrets.
- Linked `DESIGN.md` in `README.md` and updated `docs/test-report.md` and `docs/decisions.md` with final post-redesign coverage, `evalSummaries.js`, Playwright E2E, and whole-client `avoid-ai-design` scan (`96` files, `0` findings) results.

### Phase 10 - Deployment Configs and Documentation
- Added `server/Dockerfile`, `client/Dockerfile`, `client/nginx.conf`, `vercel.json`, `render.yaml`, and updated `docker-compose.yml` (`full` profile) and GitHub Actions CI.
- Completed capstone documentation deliverables across `docs/` (`SRS.md`, `architecture.md`, `diagrams.md`, `api.md`, `ai-design.md`, `test-report.md`, `user-manual.md`, `demo-script.md`, `future-scope.md`, `presentation-outline.md`) and root `README.md`.
