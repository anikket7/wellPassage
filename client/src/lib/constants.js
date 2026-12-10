export const APP_NAME = import.meta.env.VITE_APP_NAME || 'WellPassage';

export const AI_DISCLAIMER = 'AI-assisted summary. Verify against source documents.';

export const ROLE_HOME_PATH = {
  patient: '/patient/dashboard',
  doctor: '/doctor/dashboard',
  admin: '/admin/dashboard',
};

export const APPOINTMENT_STATUS_BADGES = {
  pending: { label: 'Pending', variant: 'warning' },
  confirmed: { label: 'Confirmed', variant: 'info' },
  completed: { label: 'Completed', variant: 'success' },
  cancelled: { label: 'Cancelled', variant: 'danger' },
  no_show: { label: 'No Show', variant: 'neutral' },
};

export const RECORD_STATUS_BADGES = {
  uploaded: { label: 'Uploaded', variant: 'neutral' },
  processing: { label: 'Analyzing...', variant: 'info' },
  processed: { label: 'Ready', variant: 'success' },
  failed: { label: 'Needs Retry', variant: 'danger' },
};
