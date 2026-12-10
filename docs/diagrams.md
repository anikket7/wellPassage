# UML & Data Flow Diagrams — WellPassage

## 1. Entity-Relationship (ER) Diagram

```mermaid
erDiagram
  USER ||--o| PATIENT_PROFILE : has
  USER ||--o| DOCTOR_PROFILE : has
  USER ||--o{ MEDICAL_RECORD : owns
  MEDICAL_RECORD ||--o{ CHUNK : split_into
  USER ||--o{ CONSENT : grants
  USER ||--o{ APPOINTMENT : books
  APPOINTMENT ||--o| PAYMENT : paid_by
  APPOINTMENT ||--o| SUMMARY : summarized_in
  APPOINTMENT ||--o{ PRESCRIPTION : issues
  APPOINTMENT ||--o| REVIEW : rated_by
  USER ||--o{ VITAL : tracks
  USER ||--o{ AUDIT_LOG : triggers
```

## 2. Data Flow Diagram — Level 0 (Context)

```mermaid
flowchart LR
  Patient((Patient)) -->|"Records, Bookings, Consent, Vitals"| Core["WellPassage Platform"]
  Core -->|"Slot Availability, Prescriptions PDF, Notifications"| Patient
  Doctor((Specialist Doctor)) -->|"Availability, Clinical Notes, Prescriptions"| Core
  Core -->|"Cited AI Brief, Q&A, Consented Records"| Doctor
  Admin((Admin)) -->|"Doctor Verification, Moderation, FAQ Updates"| Core
  Core -->|"Analytics, AI Metrics, Audit Logs"| Admin
```

## 3. Data Flow Diagram — Level 1

```mermaid
flowchart TB
  P((Patient)) -->|Upload PDF/Image| P1["1.0 Record Ingestion & OCR"]
  P1 -->|De-identified Chunks + Embeddings| DB_Chunks[(Chunks & Records DB)]
  P -->|Book & Share Scope| P2["2.0 Booking, Payment & Consent"]
  P2 -->|Consent + Appointment| DB_Appt[(Appointments & Consents DB)]
  P2 -->|Trigger on Confirm| P3["3.0 Consent-Filtered RAG Brief"]
  DB_Chunks -->|Allowed Record IDs Only| P3
  DB_Appt --> P3
  P3 -->|Cited Brief + ValidationReport| D((Doctor))
  D -->|Notes & Rx| P4["4.0 Consultation & Prescription PDF"]
  P4 -->|PDF + Notification| P
```

## 4. Sequence Diagram (a): Upload & AI Processing

```mermaid
sequenceDiagram
  participant P as Patient
  participant API as Records API
  participant S as Storage (Local/Cloudinary)
  participant W as Ingestion Worker
  participant G as Gemini / Mock LLM
  participant DB as MongoDB

  P->>API: POST /api/records (multipart PDF/PNG)
  API->>API: Verify JWT + Email + Magic Bytes
  API->>S: Store file
  API->>DB: Save MedicalRecord (status=uploaded)
  API-->>P: 201 Created
  W->>DB: Set status=processing
  W->>S: Read buffer
  W->>W: OCR (pdf-parse / sharp+tesseract) & De-identify PII
  W->>G: Extract verbatim JSON (Section 8.1)
  W->>W: Chunk text (~550 chars, 80 overlap)
  W->>G: Batch embed chunks (768-d)
  W->>DB: Insert Chunks + update MedicalRecord (status=processed)
```

## 5. Sequence Diagram (b): Booking & Payment

```mermaid
sequenceDiagram
  participant P as Patient
  participant API as Appointments & Payments API
  participant DB as MongoDB
  participant Pay as Razorpay Test / Mock
  participant N as Notification + Reminder

  P->>API: POST /api/appointments (slot, reason, consent scope)
  API->>DB: Insert Appointment (partial unique index) + Consent
  P->>API: POST /api/payments/order
  API->>Pay: Create order
  P->>API: POST /api/payments/verify
  API->>DB: Mark paymentStatus=paid
  Note over API,N: Doctor confirms -> schedules 24h & 1h reminders + notifies patient
```

## 6. Sequence Diagram (c): Brief Generation & Consultation

```mermaid
sequenceDiagram
  participant D as Doctor
  participant API as Summaries & Consult API
  participant C as Consent Service
  participant R as Retrieval + LLM
  participant J as Jitsi Meet

  D->>API: GET /api/summaries/appointment/:id
  API->>C: getAllowedRecordIds(doctorId, patientId)
  C-->>API: Consented recordIds
  API->>R: Vector search + Summarize + Post-gen Validate
  API-->>D: Ready Brief + Chunk Sources
  D->>API: GET /api/consultations/:id/room
  API-->>D: roomId (time-window verified)
  D->>J: Join Jitsi call & issue Prescription PDF
```
