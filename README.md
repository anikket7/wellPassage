# WellPassage — AI-Assisted Rural & Tier-2/3 Telehealth Platform

**WellPassage** is a full-stack MERN telemedicine and clinical record organization platform designed for patients in underserved regions and specialist doctors. It digitizes disorganized medical PDFs/images, extracts structured clinical facts using a de-identified RAG pipeline, generates **strictly cited, non-diagnostic pre-consultation briefs**, and streamlines video consultations and prescription PDFs — available in **English, हिन्दी (Hindi), and ਪੰਜਾਬੀ (Punjabi)**.

> **Clinical Safety Principle:** WellPassage AI only extracts, organizes, and cites patient-uploaded records. It **never** diagnoses or prescribes treatment. Every AI summary and Q&A output carries: *"AI-assisted summary. Verify against source documents."*

---

## Key Capabilities
- **Patient Vault & Consents:** Drag-and-drop PDF/JPG/PNG uploads (magic-byte validated), timeline view, vitals tracking with charts, family members, time-bound revocable doctor consents, and DPDP Act 2023 JSON export & deletion controls.
- **Specialist Discovery & Booking:** Rule-based multilingual symptom-to-department suggestion helper (`English` + Hindi/Punjabi transliterations across 16 specialties), concurrency-safe slot booking, and mock / Razorpay test-mode payments.
- **Consent-Gated RAG AI Pipeline:** PII de-identification (`deidentify.service.js`), PDF/Tesseract OCR (`ocr.service.js`), structured extraction, overlapping chunk indexing, Atlas `$vectorSearch` (`chunk_vector_index`) with local cosine fallback, Zod + entity verification (`validateSummaryContent`), conflict surfacing, PDF export, and grounded Q&A.
- **Video Consultation & Prescriptions:** Pre-call waiting room device check, embedded Jitsi Meet room with low-bandwidth fallback, clinical consultation notes, structured prescription PDF generation, and verified patient reviews.
- **Admin Governance Console:** Analytics KPIs, doctor KYC approval queue, user moderation, appointments monitor, immutable audit log viewer with CSV export, and multilingual FAQ/contact inbox management.

---

## Architecture Summary

```
React 18 + Vite + Tailwind PWA (client/)
   │ REST (Axios + JWT + rotating httpOnly refresh cookie) & Socket.IO
   ▼
Express 4 + Mongoose API Server (server/)
   ├── Auth & RBAC Middleware, Zod Validation, Helmet, Rate Limiters
   ├── Central Consent Gate (consent.service.js -> getAllowedRecordIds)
   ├── RAG Pipeline (ocr -> deidentify -> extract -> chunk -> embed -> vector retrieval -> validate)
   └── MongoDB / Atlas Vector Search  |  Redis / In-memory TTL  |  Cloudinary / Local Uploads
```

See [docs/architecture.md](./docs/architecture.md) and [docs/diagrams.md](./docs/diagrams.md) for full Mermaid architecture, ER, DFD, and sequence diagrams.

---

## Quick Local Setup (< 15 Minutes)

### Prerequisites
- **Node.js** `>= 20` & `npm`
- **MongoDB** `7+` running locally on `127.0.0.1:27017` (or MongoDB Atlas `MONGO_URI`)
- *(Optional)* **Redis** on `localhost:6379` (`docker compose up -d redis`), or set `REDIS_URL=memory` for zero-daemon local fallback.
- *(Optional)* Google **Gemini API Key** (`GEMINI_API_KEY`) for live LLM mode, or set `LLM_PROVIDER=mock` for deterministic offline evaluation.

### 1. Install Dependencies
```bash
npm install
npm --prefix server install
npm --prefix client install
```

### 2. Configure Environment Variables
Copy the example env files:
```bash
cp server/.env.example server/.env
cp client/.env.example client/.env
```
Minimum local `server/.env` settings (works immediately without external API keys):
```env
NODE_ENV=development
PORT=5000
CLIENT_URL=http://localhost:5173
MONGO_URI=mongodb://127.0.0.1:27017/sehatsetu
REDIS_URL=memory
STORAGE_DRIVER=local
LLM_PROVIDER=mock
PAYMENT_PROVIDER=mock
JWT_ACCESS_SECRET=replace-with-a-long-random-access-secret-min-32-chars
JWT_REFRESH_SECRET=replace-with-a-long-random-refresh-secret-min-32-chars
```
*(Set `LLM_PROVIDER=gemini` and add `GEMINI_API_KEY=...` when using Google Gemini.)*

### 3. Seed Synthetic Demo Data
```bash
node server/scripts/seed.js
```
Evaluate seeded cited AI briefs:
```bash
node server/scripts/evalSummaries.js
```

### 4. Start Development Servers
```bash
npm run dev
```
- **Client UI:** `http://localhost:5173`
- **Server API & Health:** `http://localhost:5000/health`
- **Swagger / OpenAPI Docs:** `http://localhost:5000/api/docs`

---

## Seeded Demo Credentials (Synthetic Data Only)
Password for all demo accounts: `DemoPass123`

| Role | Email | Notes |
|---|---|---|
| **Patient** | `rajesh@sehatsetu.demo` | 3 processed records (`ready`), vitals history, active consent & AI brief |
| **Patient** | `gurpreet@sehatsetu.demo` | Synthetic patient profile |
| **Patient** | `sunita@sehatsetu.demo` | Synthetic patient profile |
| **Doctor** | `meera.cardio@sehatsetu.demo` | Verified Cardiology (`₹700`), confirmed booking with Rajesh |
| **Doctor** | `harpreet.endo@sehatsetu.demo` | Verified Endocrinology (`₹550`) |
| **Doctor** | `anjali.neuro@sehatsetu.demo` | Verified Neurology (`₹800`) |
| **Doctor** | `rajeshwar.gen@sehatsetu.demo` | Verified General Medicine (`₹350`) |
| **Admin** | `admin@sehatsetu.demo` | Platform administrator & KYC queue approver |

---

## MongoDB Atlas Vector Search Index (`chunk_vector_index`)
When deploying to MongoDB Atlas, create the vector search index on the `chunks` collection (`768` dimensions, `cosine` similarity, filter fields `patient`, `record`, `docType`):
```bash
node server/scripts/createVectorIndex.js
```
On local MongoDB (`127.0.0.1:27017`) or CI `mongodb-memory-server`, `retrieval.service.js` automatically falls back to in-process cosine similarity over consent-filtered chunks.

---

## Useful Scripts
- `npm run lint` — ESLint across `server/src` and `client/src`
- `npm --prefix server run test:coverage` — Backend Jest unit & API integration tests + coverage
- `npm --prefix client run i18n:check` — Verify `en` / `hi` / `pa` key parity
- `npm --prefix client test` — Frontend Vitest UI + `axe-core` accessibility tests
- `npm run test:e2e` — Playwright 3-flow browser E2E suite
- `npm run build` — Production Vite + PWA bundle (`client/dist`)

---

## Deployment
- **Full Stack Containerization:** [`docker-compose.yml`](./docker-compose.yml) (`--profile full`), [`server/Dockerfile`](./server/Dockerfile), [`client/Dockerfile`](./client/Dockerfile) + [`client/nginx.conf`](./client/nginx.conf).
- **Cloud PaaS Configs:** [`vercel.json`](./vercel.json) (frontend SPA rewrite + static build) and [`render.yaml`](./render.yaml) (API web service).

---

## Capstone Documentation (`/docs`)
- [SRS.md](./docs/SRS.md) — Software Requirements Specification
- [architecture.md](./docs/architecture.md) — System, Component, and Deployment Architecture
- [diagrams.md](./docs/diagrams.md) — Use Case, ER, DFD, and Sequence Diagrams
- [api.md](./docs/api.md) — REST & Socket API Reference Summary
- [ai-design.md](./docs/ai-design.md) — RAG Pipeline, Prompts, Validation & Safety
- [security-review.md](./docs/security-review.md) — Security Threat Model & DPDP Alignment
- [test-report.md](./docs/test-report.md) — Verification, Coverage, E2E & Audit Report
- [user-manual.md](./docs/user-manual.md) — Patient, Doctor & Admin Guides
- [demo-script.md](./docs/demo-script.md) — 7–10 Minute Demo Walkthrough
- [future-scope.md](./docs/future-scope.md) & [decisions.md](./docs/decisions.md)
- [presentation-outline.md](./docs/presentation-outline.md) — Viva Slide-by-Slide Outline
- [DESIGN.md](./DESIGN.md) — Regional Clinical Design Contract (colors, multi-script typography, shapes, tokens)
