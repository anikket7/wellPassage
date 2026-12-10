# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

- **Patients & family caregivers** in Tier-2 and Tier-3 Indian cities who collect prescriptions, lab slips, and discharge summaries across multiple clinics and need trusted remote access to specialists, often on mobile screens or low-bandwidth connections in English, हिन्दी (Hindi), or ਪੰਜਾਬੀ (Punjabi).
- **Verified medical specialists** across 16 departments reviewing a patient's longitudinal history before and during remote consultations.
- **Clinic/platform administrators** overseeing specialist KYC verification, account moderation, appointment operations, and append-only clinical access audit logs.

## Product Purpose

WellPassage turns fragmented paper and PDF medical records into an explicit-consent health vault and a cited pre-consultation clinical brief so remote video/audio consultations start informed—without requiring patients to travel hours to metro hospitals or re-explain years of history.

## Positioning

- **Assistive, non-diagnostic clinical AI:** Extracts labs, medications, diagnoses, allergies, and dosage conflicts strictly grounded in patient-uploaded source chunks (`[chunk:...]` citations), never diagnosing or recommending treatments.
- **Consent-gated architecture:** Doctors only view records authorized for that consultation window (`consent.service.js`), and patients can revoke access, export data JSON, or anonymize accounts at any time.
- **Multilingual & low-bandwidth ready:** Built equally across English (Latin), Hindi (Devanagari), and Punjabi (Gurmukhi) with a dedicated low-bandwidth audio fallback and reduced-motion mode.

## Operating Context

- Desktop clinical desk browsers for doctors and admins reviewing records, briefs, audit tables, and charts.
- Mobile smartphones (`390px`–`430px`) for patients uploading clinic photos, checking vitals, booking slots, joining Jitsi video/audio rooms, and printing/downloading PDF prescriptions.

## Capabilities and Constraints

- Express 4 + MongoDB + React 18 Vite PWA (`client/` + `server/`).
- Mandatory AI safety disclaimer (`"AI-assisted summary. Verify against source documents."`) and source citations on every AI view.
- Out of scope in this capstone build (future scope only): live ABDM/ABHA verification, HL7/FHIR sync, live-money payments, autonomous clinical diagnosis.

## Brand Commitments

- **Name & Mark:** `WellPassage` with a clean text-based typographic `BrandMark` wordmark.
- **Voice:** Calm, plain-spoken, trustworthy regional clinic—never corporate SaaS hype or generic tech slogans.

## Evidence on Hand

- Seeded synthetic capstone demonstration records, mock/Gemini RAG briefs, prescription PDF generator, and multilingual locale bundles (`en`, `hi`, `pa`). No real patient records or unverified clinical claims are used.

## Accessibility & Inclusion

- WCAG AA contrast across light/dark modes (`>= 4.5:1` body and placeholder contrast), balanced multi-script typography, `>= 36–44px` touch targets, keyboard navigation, large-text mode (`112.5%`), and `prefers-reduced-motion` + `.low-bandwidth` support.

*(Inferred and synthesized directly from `PLAN.md`, `README.md`, `DESIGN.md`, and the verified repository codebase during Impeccable project initialization.)*
