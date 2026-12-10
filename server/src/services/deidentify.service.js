export function deidentifyText(text = '', { patientName = '', patientId = '' } = {}) {
  let out = String(text || '');

  // Emails
  out = out.replace(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g, '[REDACTED_EMAIL]');

  // 12-digit Aadhaar-like numbers (with optional spaces or hyphens)
  out = out.replace(/\b\d{4}[\s-]?\d{4}[\s-]?\d{4}\b/g, '[REDACTED_ID]');

  // Indian / international phone numbers (10 digits or +91 prefixed)
  out = out.replace(/(?:\+91[\s-]?)?[6-9]\d{4}[\s-]?\d{5}\b/g, '[REDACTED_PHONE]');

  // 6-digit PIN codes preceded by PIN / Pincode / comma
  out = out.replace(/\b(?:pin\s*(?:code)?[:\s-]*)?\b\d{6}\b/gi, (match, offset, full) => {
    const before = full.slice(Math.max(0, offset - 20), offset).toLowerCase();
    if (/(pin|address|road|street|nagar|colony|sector|dist)/.test(before) || /^pin/i.test(match)) {
      return '[REDACTED_PIN]';
    }
    return match;
  });

  // Labeled Patient Name / Address lines
  out = out.replace(/(patient\s*name\s*[:-]\s*)([^\n,;]+)/gi, '$1[REDACTED_NAME]');
  out = out.replace(/(address\s*[:-]\s*)([^\n]+)/gi, '$1[REDACTED_ADDRESS]');

  if (patientName && patientName.trim().length >= 2) {
    const parts = patientName
      .trim()
      .split(/\s+/)
      .filter((p) => p.length >= 3);
    for (const part of parts) {
      const escaped = part.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      out = out.replace(new RegExp(`\\b${escaped}\\b`, 'gi'), '[REDACTED_NAME]');
    }
  }

  if (patientId) {
    const escapedId = String(patientId).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    out = out.replace(new RegExp(escapedId, 'g'), '[REDACTED_PATIENT_ID]');
  }

  return out;
}
