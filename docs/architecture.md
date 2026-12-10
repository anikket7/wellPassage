# System Architecture — WellPassage

## 1. High-Level System Architecture

```mermaid
flowchart TB
  Client["React 18 + Vite PWA\n(Tailwind, TanStack Query, i18next, Socket.io-client)"]
  API["Express 4 REST + Socket.io Server\n(Zod, JWT/RBAC, Helmet, Pino)"]
  Mongo["MongoDB Atlas / MongoDB\n(Users, Records, Appointments, Consents, Chunks + Vector Index)"]
  Redis["Redis + BullMQ\n(Refresh Token Store, Cache, Ingestion & Summary Queues)"]
  Storage["File Storage\n(Cloudinary or Local Disk)"]
  Gemini["Google Gemini API\n(Extraction, Summary, Q&A, 768-d Embeddings)"]
  Jitsi["Jitsi Meet External API\n(Video / Audio Consultations)"]
  Payment["Payment Provider\n(Mock or Razorpay Test Mode)"]

  Client <-->|HTTPS / WSS| API
  Client <-->|Iframe / WebRTC| Jitsi
  API <--> Mongo
  API <--> Redis
  API <--> Storage
  API <-->|De-identified text only| Gemini
  API <--> Payment
```

## 2. Backend Component Layers

- **Routes (`server/src/routes/`)**: Thin HTTP definitions ordered `rateLimit -> validate -> authenticate -> requireRole -> asyncHandler(controller/service)`.
- **Middlewares (`server/src/middlewares/`)**: Request ID, Pino HTTP redaction, Zod validation, JWT authentication, RBAC + approved-doctor checks, Multer + magic-byte upload verification, centralized error formatter.
- **Services (`server/src/services/`)**: Domain logic (`auth`, `patient`, `doctor`, `record`, `consent`, `appointment`, `payment`, `matching`, `deidentify`, `ocr`, `chunking`, `extraction`, `embedding`, `retrieval`, `summary`, `pdf`, `prescription`, `review`, `notification`, `reminder`, `audit`, `admin`).
- **Workers & Queues (`server/src/queues/`, `server/src/workers/`)**: Asynchronous `ingestion` and `summary` BullMQ workers with inline fallback when Redis runs in memory mode.

## 3. Deployment Architecture

```mermaid
flowchart LR
  User["Patient / Doctor / Admin Browser"] --> Vercel["Vercel (React Static SPA + PWA SW)"]
  Vercel -->|"REST & Socket.io"| Render["Render / Railway (Node 20 Express Container)"]
  Render --> Atlas["MongoDB Atlas + Vector Search"]
  Render --> Upstash["Upstash Redis"]
  Render --> Cloud["Cloudinary Media Storage"]
  Render --> SMTP["SMTP (Brevo / Mailtrap)"]
  Render --> LLM["Gemini API"]
```
