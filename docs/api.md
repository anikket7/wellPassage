# REST API Reference Summary — WellPassage

Interactive OpenAPI 3 documentation is served live at **`GET /api/docs`** when the server is running.

All responses follow the envelope:
```json
{
  "success": true,
  "message": "Optional message",
  "data": {},
  "meta": { "page": 1, "limit": 20, "total": 100, "pages": 5 }
}
```

## Endpoint Groups

| Group | Base Path | Key Endpoints |
|---|---|---|
| Health | `/` | `GET /health`, `GET /ready` |
| Auth | `/api/auth` | `POST /register`, `POST /login`, `POST /refresh`, `POST /logout`, `GET /me`, `POST /verify-email`, `POST /resend-verification`, `POST /forgot-password`, `POST /reset-password`, `PUT /change-password`, `PUT /language` |
| Public | `/api/public` | `GET /specializations`, `GET /faqs`, `GET /stats`, `POST /contact` |
| Patients | `/api/patients` | `GET/PUT /me/profile`, `POST/PUT/DELETE /me/family-members`, `GET /me/dashboard`, `GET /me/export`, `DELETE /me/account` |
| Vitals | `/api/vitals` | `POST /`, `GET /`, `DELETE /:id` |
| Records | `/api/records` | `POST /`, `GET /`, `GET /timeline`, `GET /:id`, `GET /:id/file`, `GET /:id/status`, `PATCH /:id`, `DELETE /:id`, `POST /:id/reprocess`, `GET /patient/:patientId` |
| Consents | `/api/consents` | `POST /`, `GET /`, `DELETE /:id` |
| Doctors | `/api/doctors` | `GET /`, `POST /match`, `GET /:id`, `GET /:id/slots`, `GET /:id/reviews`, `GET/PUT /me/profile`, `POST /me/documents`, `PUT /me/availability`, `POST/DELETE /me/time-off`, `GET /me/dashboard` |
| Appointments | `/api/appointments` | `POST /`, `GET /`, `GET /:id`, `PATCH /:id/confirm`, `PATCH /:id/cancel`, `PATCH /:id/complete`, `PATCH /:id/no-show`, `PATCH /:id/reschedule`, `PATCH /:id/notes`, `POST /:id/follow-up` |
| Payments | `/api/payments` | `POST /order`, `POST /verify`, `POST /webhook` |
| Summaries | `/api/summaries` | `GET /appointment/:id`, `POST /appointment/:id/regenerate`, `GET /appointment/:id/export`, `POST /:id/feedback`, `POST /patient/:patientId/ask` |
| Consultations | `/api/consultations` | `GET /:appointmentId/room`, `POST /:appointmentId/join-event` |
| Prescriptions | `/api/prescriptions` | `POST /`, `GET /`, `GET /:id`, `GET /:id/pdf` |
| Reviews | `/api/reviews` | `POST /`, `GET /doctor/:doctorId` |
| Notifications | `/api/notifications` | `GET /`, `PATCH /:id/read`, `PATCH /read-all` |
| Admin | `/api/admin` | `GET /doctors`, `GET /doctors/:id`, `PATCH /doctors/:id/verify`, `GET /users`, `PATCH /users/:id/status`, `GET /appointments`, `GET /audit-logs`, `GET /stats`, `GET /ai-metrics`, `GET/POST/PUT/DELETE /faqs`, `GET/PATCH /contact-messages` |
