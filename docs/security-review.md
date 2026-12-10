# Security & Privacy Review (`WellPassage`)

## 1. Threat Model & Mitigations (Section 6 Checklist)

| # | Requirement / Threat | Implemented Control | Status |
|---|---|---|---|
| 1 | Password & token security | `bcryptjs` cost 12; `select: false` & `toJSON` strip hashes; email verification required before uploads & booking; password policy 8+ chars (letter + number). | Verified |
| 2 | Role-based access control | `authenticate` + `requireRole(...)` on every protected route; `requireApprovedDoctor` ensures only `approved` doctors appear in search, accept appointments, or view briefs. | Verified |
| 3 | Patient consent enforcement | Centralized `consent.service.js` (`getAllowedRecordIds(doctorId, patientId)`) gates doctor record reads, AI summary generation/viewing, vector search, and Q&A. Revocation takes effect immediately. | Verified |
| 4 | Immutable audit logging | Append-only `AuditLog` model (`createdAt` immutable, no mutation/delete routes) captures auth, login failures, record views, brief generation/export/Q&A, consent grants/revocations, prescriptions, doctor verification, user status changes, and payments. | Verified |
| 5 | Rate limiting | `express-rate-limit`: auth 10/15m/IP, API 200/15m, AI endpoints 20/hr/user, contact form 5/hr/IP. | Verified |
| 6 | File upload hardening | Multer 10 MB cap, max 10 files/req, MIME allowlist (`pdf`, `jpg`, `png`), magic-byte signature verification (`detectMagicMime`), filename sanitization. | Verified |
| 7 | LLM PII de-identification | `deidentify.service.js` replaces names, phones, emails, addresses/PINs, 12-digit IDs, and patient IDs before external LLM calls while keeping clinical values intact. | Verified |
| 8 | HTTP & cookie hardening | `helmet` with CSP allowing Jitsi & Razorpay origins, `cors` allowlist, `express-mongo-sanitize`, `hpp`, `httpOnly` + `sameSite` refresh cookies (`secure` + HTTPS redirect in production). | Verified |
| 9 | Sensitive log redaction | Pino redacts `authorization`, `cookie`, `set-cookie`, passwords, tokens, `ocrText`, `extractedData`, and summary `content`. | Verified |
| 10 | DPDP Act 2023 alignment | `GET /api/patients/me/export` downloads full JSON bundle; `DELETE /api/patients/me/account` deletes stored files/chunks, revokes consents, and anonymizes user PII. | Verified |
| 11 | Request traceability | `requestIdMiddleware` attaches `X-Request-Id` on every request and log line. | Verified |

## 2. Dependency Audit Notes

- Verified `npm --prefix server audit --omit=dev` and `npm --prefix client audit --omit=dev` during Phase 9 hardening:
  - **Server (`5` production advisories: `3` moderate, `2` high)**: `glob`/`minimatch` (via `swagger-jsdoc`), `nodemailer <=10.1.3` (`^6.10.0` installed), and `zod <4.6.6` (`^3.24.1` installed). Major-version upgrades (`nodemailer@10`, `zod@4`) are breaking updates and are deferred; runtime exposure is mitigated via bounded JSON request payloads (`limit: '2mb'`), explicit Zod string `.max(...)` constraints, and SMTP transport isolation.
  - **Client (`7` production advisories: `2` moderate, `5` high)**: `i18next <26.3.4`, `react-router 6.0.0 - 7.18.2`, `ws` (transitive via `socket.io-client`), and `zod <4.6.6`. Breaking major upgrades (`i18next@27`, `react-router-dom@7`, `zod@4`, `socket.io-client` downgrade) are deferred; client exposure is mitigated by no SSR hydration (`BrowserRouter` CSR only), strict allowlisted API origins, and `httpOnly` refresh cookies.
