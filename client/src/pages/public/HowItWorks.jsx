import { Link } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import { APP_NAME } from '@/lib/constants';
import { buttonVariants } from '@/components/ui/Button';
import { SectionReveal } from '@/components/shared/SectionReveal';

const PATIENT_FLOW = [
  {
    code: '01',
    title: 'Upload Records',
    desc: 'Add PDFs or mobile photos of prescriptions and lab reports. OCR extracts text in English, Hindi, or Punjabi.',
  },
  {
    code: '02',
    title: 'Find a Specialist',
    desc: 'Filter verified doctors by department, spoken language, and consultation fee, or enter symptoms to see suggested departments.',
  },
  {
    code: '03',
    title: 'Grant Consent',
    desc: 'Choose which documents to share when booking a slot. Access expires automatically after the window or whenever you revoke it.',
  },
  {
    code: '04',
    title: 'Consult & Receive Rx',
    desc: 'Check audio and video in the waiting room, join the consultation, and download your digital prescription PDF.',
  },
];

const DOCTOR_FLOW = [
  {
    code: '01',
    title: 'Verify Credentials',
    desc: 'Submit your medical council registration number and certificate for administrator review before public listing.',
  },
  {
    code: '02',
    title: 'Review Patient Brief',
    desc: 'Read the structured pre-consultation summary highlighting lab flags, medications, and potential conflicts from consented files.',
  },
  {
    code: '03',
    title: 'Verify Against Sources',
    desc: 'Open inline source links or ask cited questions across authorized patient chunks directly before or during the visit.',
  },
  {
    code: '04',
    title: 'Issue Digital Prescription',
    desc: 'Record consultation notes and issue a structured digital prescription PDF archived for the patient.',
  },
];

export default function HowItWorks() {
  return (
    <div className="bg-surface text-ink">
      <Helmet>
        <title>How It Works | {APP_NAME}</title>
        <meta
          name="description"
          content={`How patient medical vaults, consent sharing, and specialist consultations work on ${APP_NAME}.`}
        />
      </Helmet>

      {/* Header Band */}
      <section className="bg-surface-muted py-16 sm:py-20 text-center">
        <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
          <h1 className="font-display text-3xl font-bold tracking-tight text-ink sm:text-5xl">
            How {APP_NAME} Works
          </h1>
          <p className="mx-auto mt-4 max-w-2xl text-base sm:text-lg text-ink-muted leading-relaxed">
            Built around explicit patient consent, source-cited document preparation, and remote
            specialist consultations.
          </p>
        </div>
      </section>

      {/* Patient Workflow Band (Light #FFFFFF) */}
      <section className="bg-surface py-16 sm:py-20">
        <SectionReveal className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <h2 className="font-display text-2xl font-bold text-ink sm:text-3xl">
            For Patients &amp; Caregivers
          </h2>
          <ol className="mt-10 grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
            {PATIENT_FLOW.map((step) => (
              <li key={step.code} className="border-t border-line pt-5">
                <span className="font-mono text-xs font-semibold text-primary-700 dark:text-primary-400">
                  {step.code}
                </span>
                <h3 className="mt-2 font-display text-lg font-semibold text-ink">{step.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-ink-muted">{step.desc}</p>
              </li>
            ))}
          </ol>
        </SectionReveal>
      </section>

      {/* Doctor Workflow Band (Dark #161618) */}
      <section className="bg-[#161618] py-16 sm:py-20 text-[#F5F5F7]">
        <SectionReveal className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <h2 className="font-display text-2xl font-bold text-white sm:text-3xl">
            For Verified Specialists
          </h2>
          <ol className="mt-10 grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
            {DOCTOR_FLOW.map((step) => (
              <li key={step.code} className="border-t border-white/15 pt-5">
                <span className="font-mono text-xs font-semibold text-primary-300">
                  {step.code}
                </span>
                <h3 className="mt-2 font-display text-lg font-semibold text-white">{step.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-[#B5B5BC]">{step.desc}</p>
              </li>
            ))}
          </ol>
        </SectionReveal>
      </section>

      <section className="bg-surface py-14 text-center">
        <div className="mx-auto flex max-w-2xl flex-wrap justify-center gap-3 px-4">
          <Link to="/register" className={buttonVariants({ size: 'lg', shape: 'pill' })}>
            Create Your Account
          </Link>
          <Link
            to="/specialists"
            className={buttonVariants({ variant: 'outline', size: 'lg', shape: 'pill' })}
          >
            Browse Specialists
          </Link>
        </div>
      </section>
    </div>
  );
}
