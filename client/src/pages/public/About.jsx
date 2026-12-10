import { Link } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import { APP_NAME } from '@/lib/constants';
import { buttonVariants } from '@/components/ui/Button';

export default function About() {
  return (
    <div className="bg-surface text-ink">
      <Helmet>
        <title>About | {APP_NAME}</title>
        <meta
          name="description"
          content={`Learn how ${APP_NAME} organizes medical records and supports specialist teleconsultations.`}
        />
      </Helmet>

      <section className="bg-surface-muted py-16 sm:py-20 text-center">
        <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
          <h1 className="font-display text-3xl font-bold tracking-tight text-ink sm:text-5xl leading-[1.1]">
            Structured records and specialist access in one place.
          </h1>
          <p className="mx-auto mt-5 max-w-2xl text-base sm:text-lg leading-relaxed text-ink-muted">
            {APP_NAME} organizes fragmented prescriptions, laboratory reports, and discharge
            summaries into a single consent-controlled health vault for remote specialist
            consultations.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-5xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-2">
          <div className="border-t border-line pt-6">
            <h2 className="font-display text-2xl font-bold text-ink">
              Patient-Controlled Record Vault
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-ink-muted">
              Patients keep prescriptions, lab panels, imaging summaries, and chronic vitals for
              themselves and family members under explicit consent permissions, with audit logging
              on every clinical access.
            </p>
          </div>
          <div className="border-t border-line pt-6">
            <h2 className="font-display text-2xl font-bold text-ink">
              Source-Cited Pre-Consultation Briefs
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-ink-muted">
              Personal identifiers are masked before extraction. Specialists view structured briefs
              showing abnormal labs and medication histories linked directly to source files—without
              autonomous AI diagnoses.
            </p>
          </div>
        </div>
      </section>

      <section className="bg-[#161618] py-14 text-center text-[#F5F5F7]">
        <div className="mx-auto max-w-2xl px-4 sm:px-6">
          <h2 className="font-display text-2xl font-bold text-white sm:text-3xl">
            Accessible across scripts and connection speeds
          </h2>
          <p className="mt-3 text-sm sm:text-base text-[#B5B5BC] leading-relaxed">
            Built with English, हिन्दी, and ਪੰਜਾਬੀ support, large-text mode, and an audio-only
            consultation fallback.
          </p>
          <div className="mt-6 flex justify-center gap-3">
            <Link to="/specialists" className={buttonVariants({ size: 'md', shape: 'pill' })}>
              Browse Specialists
            </Link>
            <Link
              to="/contact"
              className={buttonVariants({
                variant: 'outline',
                size: 'md',
                shape: 'pill',
                className: 'border-white/40 text-white hover:bg-white/10',
              })}
            >
              Contact Us
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
