import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useQuery } from '@tanstack/react-query';
import { Helmet } from 'react-helmet-async';
import { APP_NAME } from '@/lib/constants';
import { publicApi } from '@/api/public.api';
import { useTheme } from '@/context/ThemeContext';
import { buttonVariants } from '@/components/ui/Button';
import { DisclaimerBanner } from '@/components/shared/DisclaimerBanner';
import { SectionReveal } from '@/components/shared/SectionReveal';
import BlurText from '@/components/reactbits/BlurText';
import Magnet from '@/components/reactbits/Magnet';
import ShinyText from '@/components/reactbits/ShinyText';
import SpotlightCard from '@/components/reactbits/SpotlightCard';

export default function Home() {
  const { t } = useTranslation();
  const { lowBandwidth, theme } = useTheme();

  const { data: stats } = useQuery({
    queryKey: ['public-stats'],
    queryFn: publicApi.getStats,
  });

  const { data: faqs = [] } = useQuery({
    queryKey: ['public-faqs', 'en'],
    queryFn: () => publicApi.getFaqs('en'),
  });

  const specialistSummary =
    stats && stats.verifiedDoctors > 0
      ? `${stats.verifiedDoctors} verified specialists across ${stats.specializations} departments.`
      : 'Browse verified medical departments and available consultation slots.';

  return (
    <div className="bg-surface text-ink">
      <Helmet>
        <title>{APP_NAME} — Medical Record Vault &amp; Specialist Care</title>
        <meta
          name="description"
          content="Organize prescriptions and lab reports in one vault, grant record-specific consent, and consult verified specialists remotely."
        />
      </Helmet>

      {/* Hero Stage: Full-Bleed Editorial Visual */}
      <section className="relative flex min-h-[min(78svh,680px)] sm:min-h-[min(82svh,700px)] w-full items-end overflow-hidden bg-[#0B0D0F] text-white">
        <img
          src="/images/hero-care.jpg"
          alt="Family reviewing organized medical records together in calm morning light"
          className="absolute inset-0 h-full w-full object-cover object-[58%_center] sm:object-center"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/45 to-black/15"
        />
        <div className="relative z-10 mx-auto w-full max-w-4xl px-4 pb-10 pt-20 text-center sm:px-6 sm:pb-16 sm:pt-24 lg:pb-20">
          <BlurText
            as="h1"
            text={t('home.heroTitle')}
            trigger="load"
            animateBy="words"
            direction="top"
            blur={5}
            distance={12}
            delay={45}
            stepDuration={0.28}
            disabled={lowBandwidth}
            className="font-display text-3xl font-bold tracking-tight text-white sm:text-5xl lg:text-6xl leading-[1.08]"
          />
          <p className="mx-auto mt-4 max-w-2xl text-base sm:text-xl text-white/90 leading-relaxed">
            {t('home.heroSubtitle')}
          </p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3.5">
            <Magnet padding={48} magnetStrength={5} maxOffset={5} disabled={lowBandwidth}>
              <Link to="/specialists" className={buttonVariants({ size: 'lg', shape: 'pill' })}>
                {t('home.ctaPrimary')}
              </Link>
            </Magnet>
            <Link
              to="/how-it-works"
              className={buttonVariants({
                variant: 'outline',
                size: 'lg',
                shape: 'pill',
                className: 'border-white/70 text-white hover:bg-white/15',
              })}
            >
              {t('home.ctaSecondary')}
            </Link>
          </div>
        </div>
      </section>

      {/* Light Studio Showcase Band: Patient Health Vault */}
      <section className="w-full bg-surface-muted pt-16 sm:pt-20 overflow-hidden">
        <SectionReveal className="mx-auto max-w-3xl px-4 text-center sm:px-6">
          <h2 className="font-display text-3xl font-bold tracking-tight text-ink sm:text-5xl">
            Your medical history, organized.
          </h2>
          <p className="mx-auto mt-3 max-w-xl text-base sm:text-lg text-ink-muted leading-relaxed">
            Upload prescriptions, lab reports, and discharge summaries—then keep a clean
            chronological record for yourself and your family.
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <Link to="/register" className={buttonVariants({ size: 'md', shape: 'pill' })}>
              Create account
            </Link>
            <Link
              to="/how-it-works"
              className={buttonVariants({ variant: 'outline', size: 'md', shape: 'pill' })}
            >
              See workflow
            </Link>
          </div>
        </SectionReveal>
        <SectionReveal delay={0.08} className="mx-auto mt-8 max-w-5xl px-4 sm:px-6">
          <img
            src="/images/vault-showcase.jpg"
            alt="Organized clinical documents, medical folder, and stethoscope on a light studio surface"
            className="mx-auto block w-full max-w-4xl rounded-t-2xl object-cover"
          />
        </SectionReveal>
      </section>

      {/* Dark Showcase Band: Source-Cited Pre-Consultation Brief */}
      <section className="w-full bg-[#0B0D0F] pt-16 sm:pt-20 text-[#F5F5F7] overflow-hidden">
        <SectionReveal className="mx-auto max-w-3xl px-4 text-center sm:px-6">
          <ShinyText
            text={t('home.badge')}
            trigger="view"
            speed={2.2}
            color="#9CE0D8"
            shineColor="#FFFFFF"
            disabled={lowBandwidth}
            className="mb-3 text-sm font-medium tracking-wide"
          />
          <h2 className="font-display text-3xl font-bold tracking-tight text-white sm:text-5xl">
            Prepared context before every consult.
          </h2>
          <p className="mx-auto mt-3 max-w-xl text-base sm:text-lg text-[#B5B5BC] leading-relaxed">
            Authorized records are extracted into structured timelines and linked back to original
            source pages—giving specialists clarity before the call begins.
          </p>
          <div className="mx-auto mt-6 max-w-xl text-left">
            <DisclaimerBanner className="border-amber-500/40 bg-amber-950/45 text-amber-100" />
          </div>
          <div className="mt-6 flex justify-center">
            <Link
              to="/disclaimer"
              className={buttonVariants({
                variant: 'outline',
                size: 'md',
                shape: 'pill',
                className: 'border-white/40 text-white hover:bg-white/10',
              })}
            >
              Clinical safety policy
            </Link>
          </div>
        </SectionReveal>
        <div className="mx-auto mt-8 max-w-5xl px-4 sm:px-6">
          <img
            src="/images/clinician-dark.jpg"
            alt="Clinical tablet and stethoscope on a dark studio surface"
            className="mx-auto block w-full max-w-4xl object-cover"
          />
        </div>
      </section>

      {/* Apple-Style 2-Column Alternating Feature Showcase */}
      <section className="mx-auto max-w-[1600px] p-2 sm:p-3">
        <div className="grid gap-3 md:grid-cols-2">
          <SpotlightCard
            theme={theme === 'dark' ? 'dark' : 'light'}
            spotlightColor={theme === 'dark' ? '#34B8AB' : '#0F6A62'}
            intensity={theme === 'dark' ? 0.14 : 0.12}
            borderGlow={0.35}
            disabled={lowBandwidth}
            style={{
              '--spotlight-card-surface': 'var(--color-surface-muted)',
              '--spotlight-card-shadow': 'none',
            }}
            className="flex min-h-[320px] flex-col items-center justify-center rounded-none px-8 py-14 text-center"
          >
            <h2 className="font-display text-2xl font-bold text-ink sm:text-3xl">
              Explicit Consent Controls
            </h2>
            <p className="mt-2.5 max-w-sm text-sm sm:text-base text-ink-muted leading-relaxed">
              Choose the exact files each doctor can read during booking, and revoke access anytime
              with every view audit-logged.
            </p>
            <div className="mt-6">
              <Link
                to="/privacy"
                className={buttonVariants({ variant: 'outline', size: 'sm', shape: 'pill' })}
              >
                Privacy policy
              </Link>
            </div>
          </SpotlightCard>

          <SpotlightCard
            theme={theme === 'dark' ? 'dark' : 'light'}
            spotlightColor={theme === 'dark' ? '#34B8AB' : '#0F6A62'}
            intensity={theme === 'dark' ? 0.14 : 0.12}
            borderGlow={0.35}
            disabled={lowBandwidth}
            style={{
              '--spotlight-card-surface': 'var(--color-surface-muted)',
              '--spotlight-card-shadow': 'none',
            }}
            className="flex min-h-[320px] flex-col items-center justify-center rounded-none px-8 py-14 text-center"
          >
            <h2 className="font-display text-2xl font-bold text-ink sm:text-3xl">
              Verified Specialists
            </h2>
            <p className="mt-2.5 max-w-sm text-sm sm:text-base text-ink-muted leading-relaxed">
              {specialistSummary}
            </p>
            <div className="mt-6">
              <Link to="/specialists" className={buttonVariants({ size: 'sm', shape: 'pill' })}>
                Browse specialists
              </Link>
            </div>
          </SpotlightCard>

          <SpotlightCard
            theme="dark"
            spotlightColor="#34B8AB"
            intensity={0.14}
            borderGlow={0.35}
            disabled={lowBandwidth}
            style={{
              '--spotlight-card-surface': '#161618',
              '--spotlight-card-shadow': 'none',
            }}
            className="flex min-h-[320px] flex-col items-center justify-center rounded-none px-8 py-14 text-center text-[#F5F5F7]"
          >
            <h2 className="font-display text-2xl font-bold text-white sm:text-3xl">
              English, हिन्दी &amp; ਪੰਜਾਬੀ
            </h2>
            <p className="mt-2.5 max-w-sm text-sm sm:text-base text-[#B5B5BC] leading-relaxed">
              Switch languages anytime across the interface, or enable low-bandwidth mode and
              audio-only calls on slower networks.
            </p>
            <div className="mt-6">
              <Link to="/register" className={buttonVariants({ size: 'sm', shape: 'pill' })}>
                Create account
              </Link>
            </div>
          </SpotlightCard>

          <SpotlightCard
            theme="dark"
            spotlightColor="#75BCB3"
            intensity={0.18}
            borderGlow={0.4}
            disabled={lowBandwidth}
            style={{
              '--spotlight-card-surface': '#0B3D36',
              '--spotlight-card-shadow': 'none',
            }}
            className="flex min-h-[320px] flex-col items-center justify-center rounded-none px-8 py-14 text-center text-white"
          >
            <h2 className="font-display text-2xl font-bold text-white sm:text-3xl">
              Transparent Consultation Fees
            </h2>
            <p className="mt-2.5 max-w-sm text-sm sm:text-base text-[#CCE2DC] leading-relaxed">
              Personal record storage carries no platform fee. Consultation fees are set upfront per
              specialist, with full refunds on cancellations 4+ hours prior.
            </p>
            <div className="mt-6">
              <Link
                to="/pricing"
                className={buttonVariants({
                  variant: 'outline',
                  size: 'sm',
                  shape: 'pill',
                  className: 'border-white/50 text-white hover:bg-white/15',
                })}
              >
                Fees &amp; refund policy
              </Link>
            </div>
          </SpotlightCard>
        </div>
      </section>

      {/* Live Database FAQs */}
      {faqs.length > 0 ? (
        <section className="border-t border-line bg-surface py-16 sm:py-20">
          <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
            <div className="flex flex-wrap items-baseline justify-between gap-3 pb-6">
              <h2 className="font-display text-2xl font-bold text-ink sm:text-3xl">
                Common Questions
              </h2>
              <Link
                to="/faq"
                className="text-sm font-medium text-primary-700 hover:underline dark:text-primary-400"
              >
                View all FAQs
              </Link>
            </div>
            <div className="divide-y divide-line border-y border-line">
              {faqs.slice(0, 4).map((faq, i) => (
                <div key={faq._id || i} className="py-5">
                  <h3 className="font-display text-base font-semibold text-ink">{faq.question}</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-ink-muted">{faq.answer}</p>
                </div>
              ))}
            </div>
          </div>
        </section>
      ) : null}
    </div>
  );
}
