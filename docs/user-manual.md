# User Manual — WellPassage

This guide covers workflows for **Patients**, **Doctors**, and **Admins** across WellPassage's multilingual web application (`English`, `हिन्दी`, `ਪੰਜਾਬੀ`).

---

## 1. Getting Started & Accessibility Controls
- **Language Switcher:** Available in the top navigation bar across public and dashboard portals (`en` / `hi` / `pa`). Changes apply immediately and persist via `PUT /api/auth/language`.
- **Theme, Larger Text & Low-Bandwidth Modes:** Available from the top bar and user dropdown menu in the dashboard layout (`DashboardLayout.jsx`) for readability and slower rural networks.
- **Voice Input:** Supported on symptom entry and record notes via the microphone button (`VoiceInputButton`, Web Speech API when available in the browser).

> _[Screenshot Placeholder: Public landing page with language selector and role login shortcuts]_

---

## 2. Patient Guide

### 2.1 Registration & Verification
1. Visit `/register`, select **I am a Patient**, enter your full name, email, and password (`>= 8` chars), and click **Create Account**.
2. Open the verification link sent to your inbox (in local development without SMTP, copy the link logged in the server console).

### 2.2 Uploading & Organizing Medical Records
1. Navigate to **Records** (`/patient/records`) and click **Upload Records**.
2. Drag-and-drop or pick PDF, JPG, or PNG files (up to 10 MB each). WellPassage validates file magic bytes before storage.
3. Choose the record type (`Prescription`, `Lab Report`, `Imaging`, `Discharge Summary`, `Vaccination`, `Other`), record date, optional tags (e.g., `diabetes`), or a family member profile.
4. Click **Upload**. Records transition through `uploaded` -> `processing` -> `ready` as OCR, PII de-identification, structured extraction, and vector chunking complete.
5. Visit **Timeline** (`/patient/timeline`) for a chronological health view or click any record to view extracted medications, lab flags, and raw file download.

> _[Screenshot Placeholder: Patient Records grid view with status badges and Upload dialog]_

### 2.3 Logging Vitals & Managing Consents
1. Open **Profile & Vitals** (`/patient/profile`) to record Blood Pressure, Blood Sugar, Weight, Heart Rate, or SpO2 and inspect trend charts.
2. Scroll down to **Privacy & DPDP Controls** on `/patient/profile` to download a full JSON copy of your account data (`Export My Data`) or schedule account deletion with a 7-day grace window.
3. Open **Consents** (`/patient/consents`) to view active doctor grants and revoke consent for any doctor at any time.

### 2.4 Finding a Specialist & Booking a Consultation
1. Navigate to **Find Doctors** (`/patient/doctors`).
2. Optionally type or speak your symptoms (English, Hindi, or Punjabi transliteration such as *"seene mein dard"* or *"high sugar"*) to receive top 3 **Suggested Specialists**. You decide who to book.
3. Filter verified specialists by specialty, language, or max fee, then click **Book**.
4. Complete the 4-step consultation booking stepper:
   - **Step 1:** Pick date & available slot (`aria-pressed` slot selector).
   - **Step 2:** Select mode (`Video` / `Audio`) and enter your primary reason & symptoms.
   - **Step 3:** Choose consent scope (`All records` or `Selected records only`) and expiration duration (default 30 days).
   - **Step 4:** Review summary and click **Pay & Book** (Razorpay test mode or offline mock gateway).

> _[Screenshot Placeholder: 4-step consultation booking stepper with consent selection]_

### 2.5 Joining a Consultation, Prescriptions & Reviews
1. Open **Appointments** (`/patient/appointments`) and click **Join Waiting Room** when your consultation approaches.
2. Complete device/audio readiness checks in the **Waiting Room** (`/consult/:appointmentId/wait`), then enter the embedded **Jitsi Meet** room (`/consult/:appointmentId`).
3. After completion, view or print/download your structured PDF **Prescriptions** (`/patient/prescriptions`) and submit a 1–5 star rating/review from **Appointments**.

---

## 3. Doctor Guide

### 3.1 Registration, KYC Verification & Availability
1. Register at `/register` using **I am a Doctor**, then complete your specialty, license number (`NMC`/`State Council`), consultation fee, qualifications, languages, and KYC documents under **Profile & KYC** (`/doctor/profile`).
2. Configure weekly recurring slots and specific time-off dates under **Availability** (`/doctor/availability`).

> _[Screenshot Placeholder: Doctor Profile & KYC submission screen showing verification badge]_

### 3.2 Managing Appointments & Reviewing the Cited AI Patient Brief
1. From **Dashboard** (`/doctor/dashboard`) or **Appointments** (`/doctor/appointments`), confirm or cancel pending booking requests.
2. Click **Patient Brief** (`/doctor/appointments/:id/brief`) to inspect the consent-gated clinical brief:
   - Always check the top `DisclaimerBanner`: *"AI-assisted summary. Verify against source documents."*
   - Inspect structured sections: **Chief Complaint**, **Current Medications**, **Abnormal Findings**, **Past History**, **Timeline**, **Conflicts** (cross-record dosage discrepancies), and **Missing Info**.
   - Click any `[source]` badge (`SourceLink`) to jump directly to the cited record page and original document.
   - Export a printable **Summary PDF** if needed.
3. Use the **Record Q&A** box on the right/bottom to ask specific questions (e.g., *"What is HbA1c?"*). Answers cite `[chunk:<id>]` or state *"Not found in the patient's records."*

> _[Screenshot Placeholder: Doctor Patient Brief screen with highlighted Abnormal Findings, Conflict warning, and Record Q&A panel]_

### 3.3 Running the Consultation & Issuing a Prescription PDF
1. Open the consultation room from **Appointments**, save clinical consultation notes, and issue a structured **Prescription** (diagnosis/notes, medicines with dose/frequency/duration/instructions, lab orders, follow-up date).
2. Click **Issue Prescription** to generate a downloadable PDF and notify the patient automatically.

---

## 4. Admin Guide
1. Log in as an Admin and open **Overview** (`/admin/dashboard`) to monitor platform KPIs, verified vs. pending doctors, monthly appointment trends, and AI disclaimer notices.
2. Review pending doctor KYC applications and documents under **Doctor Queue** (`/admin/doctors`) and click **Approve** or **Reject** (with reason).
3. Manage active/suspended accounts in **Users** (`/admin/users`), monitor bookings in **Appointments** (`/admin/appointments`), filter traceable consent/access trails in **Audit Logs** (`/admin/audit-logs`), and curate multilingual FAQs or reply to contact messages in **FAQs & Inbox** (`/admin/content`).

> _[Screenshot Placeholder: Admin Audit Logs and Doctor KYC Queue dashboard]_
