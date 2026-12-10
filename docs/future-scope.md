# Future Scope — WellPassage

As defined in the project scope ([PLAN.md](../PLAN.md#12-out-of-scope-mention-as-future-scope-only)), the following capabilities are intentionally excluded from the current v1.0 capstone release and mapped as post-capstone enhancements.

## 1. National Digital Health Integration (ABDM / ABHA)
- **Current state:** Doctor registration captures NMC/State Council registration numbers and stores identity documents locally or in Cloudinary for manual admin KYC approval. Patient profiles hold synthetic local demographics.
- **Future scope:** Direct integration with Ayushman Bharat Digital Mission (ABDM) Health ID (ABHA) verification APIs, Healthcare Professionals Registry (HPR) automatic license lookup, and Health Information Exchange and Consent Manager (HIE-CM) webhook flows.

## 2. Healthcare Interoperability Standards (HL7 / FHIR R4)
- **Current state:** Extracted clinical facts and prescriptions are persisted in structured MongoDB schemas (`MedicalRecord.extractedData`, `Summary.content`, `Prescription`) with JSON/PDF export.
- **Future scope:** Mapping internal schemas to HL7 FHIR R4 `Patient`, `DocumentReference`, `Observation`, `MedicationRequest`, and `Composition` bundles to enable bi-directional record exchange with external hospital EHRs.

## 3. Legally Binding Digital Signatures & e-Sign
- **Current state:** Prescriptions include the doctor's typed signature block, registration number, consultation timestamp, and an electronic consultation stamp on the generated PDF.
- **Future scope:** Aadhaar eSign / PKI X.509 cryptographic signing on generated prescription PDFs for full Telemedicine Practice Guidelines compliance across regulated drug schedules.

## 4. Native Mobile Applications
- **Current state:** Mobile-first Progressive Web App (PWA) with bottom tab navigation, offline banner, and responsive layouts (`manifest.webmanifest` + Vite PWA plugin).
- **Future scope:** Dedicated React Native / Flutter Android and iOS clients with native push notifications (FCM/APNs), background document scanning, and offline encrypted cache.

## 5. E-Pharmacy, Lab Ordering & Insurance Workflows
- **Current state:** Prescriptions list medications cleanly for patient download/printing and follow-up instructions.
- **Future scope:** Partner pharmacy API handoff for medicine fulfillment, diagnostic lab test booking directly from doctor orders, and cashless/reimbursement TPA insurance claim packets.

## 6. Custom WebRTC Infrastructure & Live Payments
- **Current state:** Video consultations use Jitsi Meet rooms bound to HMAC-verified consultation tokens, alongside Razorpay Test Mode / mock payment gateway integration.
- **Future scope:** Self-hosted LiveKit / mediasoup WebRTC SFU with adaptive bitrate, bandwidth-aware audio fallback, and KYC-verified live production payment settlement.

## 7. Multilingual OCR & Clinical Entity Normalization
- **Current state:** Tesseract OCR runs English (`eng`) + PDF text extraction, and LLM extraction operates verbatim in English with UI translations in English, Hindi, and Punjabi (`en`, `hi`, `pa`).
- **Future scope:** Multi-script OCR (`hin` + `pan` + handwriting models) and read-only SNOMED-CT / LOINC code normalization tags (still strictly non-diagnostic and verified against original documents).
