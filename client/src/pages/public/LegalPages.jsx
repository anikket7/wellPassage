import { Link } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import { APP_NAME } from '@/lib/constants';
import { Card } from '@/components/ui/Card';
import { buttonVariants } from '@/components/ui/Button';
import { DisclaimerBanner } from '@/components/shared/DisclaimerBanner';

export function PrivacyPolicy() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 lg:px-8 space-y-6">
      <Helmet>
        <title>Privacy Policy | {APP_NAME}</title>
      </Helmet>
      <h1 className="font-display text-3xl font-bold text-ink">Privacy Policy</h1>
      <Card className="space-y-4 text-sm text-ink-muted leading-relaxed">
        <p>
          {APP_NAME} follows Digital Personal Data Protection (DPDP Act 2023) principles: explicit
          purpose limitation, consent-based sharing, and user data portability &amp; erasure.
        </p>
        <h2 className="font-display text-base font-semibold text-ink">1. Consent &amp; Access</h2>
        <p>
          Doctors only see medical records explicitly authorized during appointment booking.
          Patients can revoke consent at any time, and every sensitive access is recorded in an
          immutable audit log.
        </p>
        <h2 className="font-display text-base font-semibold text-ink">2. De-Identification</h2>
        <p>
          Before sending document excerpts to an LLM for summarization, personal identifiers (names,
          phones, emails, addresses, and 12-digit IDs) are replaced with placeholders.
        </p>
        <h2 className="font-display text-base font-semibold text-ink">3. Export &amp; Deletion</h2>
        <p>
          You can download your profile, records metadata, and appointment history or permanently
          delete and anonymize your account from your settings page.
        </p>
      </Card>
    </div>
  );
}

export function TermsOfService() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 lg:px-8 space-y-6">
      <Helmet>
        <title>Terms of Service | {APP_NAME}</title>
      </Helmet>
      <h1 className="font-display text-3xl font-bold text-ink">Terms of Service</h1>
      <Card className="space-y-4 text-sm text-ink-muted leading-relaxed">
        <p>
          By using {APP_NAME}, patients and verified specialists agree to use the platform solely
          for lawful teleconsultation and personal health record management.
        </p>
        <h2 className="font-display text-base font-semibold text-ink">1. Verification</h2>
        <p>
          Doctors must submit authentic medical council registration numbers and supporting
          documents for admin review before receiving appointments.
        </p>
        <h2 className="font-display text-base font-semibold text-ink">2. Medical AI Scope</h2>
        <p>
          Uploaded records are de-identified prior to summarization. AI briefs only cite documents
          and never replace clinical evaluation or medical emergency services.
        </p>
      </Card>
    </div>
  );
}

export function MedicalDisclaimer() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 lg:px-8 space-y-6">
      <Helmet>
        <title>Medical Disclaimer | {APP_NAME}</title>
      </Helmet>
      <h1 className="font-display text-3xl font-bold text-ink">
        Medical &amp; AI Safety Disclaimer
      </h1>
      <DisclaimerBanner />
      <Card className="space-y-4 text-sm text-ink-muted leading-relaxed">
        <p>
          {APP_NAME}&apos;s AI summarization and Q&amp;A tools only extract, organize, and cite
          information present in uploaded documents. They{' '}
          <strong className="text-ink">never diagnose</strong> conditions and{' '}
          <strong className="text-ink">never recommend treatments</strong>.
        </p>
        <p>
          In case of a medical emergency (chest pain, acute breathlessness, severe trauma), contact
          local emergency services (108 / 112) or visit the nearest hospital immediately.
        </p>
      </Card>
    </div>
  );
}

export function NotFound() {
  return (
    <div className="mx-auto flex min-h-[60vh] max-w-lg flex-col items-center justify-center px-4 text-center">
      <Helmet>
        <title>Page Not Found | {APP_NAME}</title>
      </Helmet>
      <p className="font-mono text-5xl font-bold text-primary-700 dark:text-primary-400">404</p>
      <h1 className="mt-3 font-display text-2xl font-bold text-ink">Page not found</h1>
      <p className="mt-2 text-sm text-ink-muted">
        The page you requested does not exist or may have moved.
      </p>
      <Link to="/" className={buttonVariants({ className: 'mt-6' })}>
        Return Home
      </Link>
    </div>
  );
}

export function ForbiddenPage() {
  return (
    <div className="mx-auto flex min-h-[60vh] max-w-lg flex-col items-center justify-center px-4 text-center">
      <Helmet>
        <title>Access Denied | {APP_NAME}</title>
      </Helmet>
      <p className="font-mono text-5xl font-bold text-signal-700 dark:text-amber-300">403</p>
      <h1 className="mt-3 font-display text-2xl font-bold text-ink">Access denied</h1>
      <p className="mt-2 text-sm text-ink-muted">You do not have permission to view this page.</p>
      <Link to="/" className={buttonVariants({ className: 'mt-6' })}>
        Return Home
      </Link>
    </div>
  );
}

export function ServerErrorPage() {
  return (
    <div className="mx-auto flex min-h-[60vh] max-w-lg flex-col items-center justify-center px-4 text-center">
      <Helmet>
        <title>Server Error | {APP_NAME}</title>
      </Helmet>
      <p className="font-mono text-5xl font-bold text-rose-700 dark:text-rose-400">500</p>
      <h1 className="mt-3 font-display text-2xl font-bold text-ink">Temporary service issue</h1>
      <p className="mt-2 text-sm text-ink-muted">
        We ran into an unexpected error. Please try again in a moment.
      </p>
      <Link to="/" className={buttonVariants({ className: 'mt-6' })}>
        Return Home
      </Link>
    </div>
  );
}
