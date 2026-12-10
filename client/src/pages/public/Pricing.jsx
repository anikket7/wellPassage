import { Link } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import { RefreshCw } from 'lucide-react';
import { APP_NAME } from '@/lib/constants';
import { useTheme } from '@/context/ThemeContext';
import { buttonVariants } from '@/components/ui/Button';
import SpotlightCard from '@/components/reactbits/SpotlightCard';
import Magnet from '@/components/reactbits/Magnet';

export default function Pricing() {
  const { lowBandwidth, theme } = useTheme();
  return (
    <div className="bg-surface text-ink">
      <Helmet>
        <title>Fees &amp; Refund Policy | {APP_NAME}</title>
        <meta
          name="description"
          content="No platform vault fee for patients. Consultation fees are published upfront by each specialist with automatic 4-hour cancellation refunds."
        />
      </Helmet>

      <section className="bg-surface-muted py-16 text-center">
        <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
          <h1 className="font-display text-3xl font-bold tracking-tight text-ink sm:text-5xl">
            Consultation Fees &amp; Refunds
          </h1>
          <p className="mx-auto mt-4 max-w-xl text-base sm:text-lg text-ink-muted leading-relaxed">
            Personal medical record storage and consent management carry no platform fee. Each
            specialist sets and displays their per-visit consultation fee upfront.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-5xl px-4 py-14 sm:px-6 lg:px-8 space-y-12">
        <div className="grid overflow-hidden rounded-2xl md:grid-cols-2">
          <SpotlightCard
            theme={theme === 'dark' ? 'dark' : 'light'}
            spotlightColor={theme === 'dark' ? '#34B8AB' : '#0F6A62'}
            intensity={0.12}
            borderGlow={0.3}
            disabled={lowBandwidth}
            style={{
              '--spotlight-card-surface': 'var(--color-surface-muted)',
              '--spotlight-card-shadow': 'none',
            }}
            className="rounded-none p-8 sm:p-10"
          >
            <h2 className="font-display text-2xl font-bold text-ink">Patient Health Vault</h2>
            <p className="mt-2 font-display text-4xl font-bold text-primary-700 dark:text-primary-400">
              Free
            </p>
            <p className="mt-1 text-xs text-ink-muted">No charge for record storage</p>
            <ul className="mt-6 space-y-3 border-t border-line pt-6 text-sm text-ink">
              <li>Upload prescriptions, lab reports, and discharge summaries</li>
              <li>Chronological medical timeline and personal vitals log</li>
              <li>Family member profiles in one account</li>
              <li>Per-visit consent controls and instant revocation</li>
            </ul>
          </SpotlightCard>

          <SpotlightCard
            theme="dark"
            spotlightColor="#34B8AB"
            intensity={0.15}
            borderGlow={0.35}
            disabled={lowBandwidth}
            style={{
              '--spotlight-card-surface': '#161618',
              '--spotlight-card-shadow': 'none',
            }}
            className="rounded-none p-8 sm:p-10 text-[#F5F5F7]"
          >
            <h2 className="font-display text-2xl font-bold text-white">Specialist Consultation</h2>
            <p className="mt-2 font-display text-4xl font-bold text-white">Published Upfront</p>
            <p className="mt-1 text-xs text-[#B5B5BC]">
              Set directly by each verified specialist on their profile
            </p>
            <ul className="mt-6 space-y-3 border-t border-white/15 pt-6 text-sm text-[#DCEBE7]">
              <li>Pre-consultation summary prepared from your shared files</li>
              <li>Video or low-bandwidth audio consultation room</li>
              <li>Digital prescription PDF archived to your vault</li>
              <li>Online fee checkout prior to appointment confirmation</li>
            </ul>
          </SpotlightCard>
        </div>

        <div className="rounded-2xl bg-surface-muted px-6 py-6 sm:px-8">
          <div className="flex items-start gap-3.5">
            <RefreshCw
              className="mt-0.5 h-5 w-5 shrink-0 text-signal-700 dark:text-amber-300"
              aria-hidden="true"
            />
            <div>
              <h2 className="font-display text-lg font-semibold text-ink">
                Cancellation &amp; Refund Policy
              </h2>
              <p className="mt-1.5 text-sm leading-relaxed text-ink-muted">
                Cancel an appointment{' '}
                <strong className="text-ink">
                  4 or more hours before the scheduled start time
                </strong>{' '}
                for an automatic 100% refund. Cancellations within 4 hours of the slot are marked
                cancelled without automatic refund unless initiated by the doctor.
              </p>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap justify-center gap-3">
          <Magnet padding={44} magnetStrength={5} maxOffset={5} disabled={lowBandwidth}>
            <Link to="/specialists" className={buttonVariants({ size: 'lg', shape: 'pill' })}>
              Browse Specialists
            </Link>
          </Magnet>
          <Link
            to="/register"
            className={buttonVariants({ variant: 'outline', size: 'lg', shape: 'pill' })}
          >
            Create Account
          </Link>
        </div>
      </section>
    </div>
  );
}
