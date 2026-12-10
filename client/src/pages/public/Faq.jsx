import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Helmet } from 'react-helmet-async';
import { ChevronDown } from 'lucide-react';
import { APP_NAME } from '@/lib/constants';
import { publicApi } from '@/api/public.api';
import { buttonVariants } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/Card';

export default function Faq() {
  const [openIdx, setOpenIdx] = useState(0);
  const { data: faqs = [], isLoading } = useQuery({
    queryKey: ['public-faqs', 'en'],
    queryFn: () => publicApi.getFaqs('en'),
  });

  return (
    <div className="bg-surface text-ink">
      <Helmet>
        <title>FAQ | {APP_NAME}</title>
        <meta
          name="description"
          content={`Frequently asked questions about ${APP_NAME} consultations, privacy, and record summaries.`}
        />
      </Helmet>

      <section className="bg-surface-muted py-14 sm:py-16 text-center">
        <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
          <h1 className="font-display text-3xl font-bold tracking-tight text-ink sm:text-5xl">
            Frequently Asked Questions
          </h1>
          <p className="mx-auto mt-3 max-w-xl text-base text-ink-muted">
            Answers on record privacy, scoped doctor consent, cancellation refunds, and AI summary
            boundaries.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-3xl px-4 py-14 sm:px-6 lg:px-8 space-y-10">
        {isLoading ? (
          <p className="text-sm text-ink-muted">Loading FAQs...</p>
        ) : faqs.length === 0 ? (
          <EmptyState
            title="No FAQs published yet"
            description="Have a specific question? Send our team a message directly."
            action={
              <Link to="/contact" className={buttonVariants({ size: 'sm', shape: 'pill' })}>
                Contact Support
              </Link>
            }
          />
        ) : (
          <div className="divide-y divide-line border-y border-line">
            {faqs.map((faq, idx) => {
              const isOpen = openIdx === idx;
              const panelId = `faq-panel-${idx}`;
              return (
                <div key={faq._id || idx}>
                  <h2 className="m-0">
                    <button
                      type="button"
                      aria-expanded={isOpen}
                      aria-controls={panelId}
                      onClick={() => setOpenIdx(isOpen ? -1 : idx)}
                      className="flex w-full items-center justify-between gap-4 py-5 text-left font-display text-base font-semibold text-ink transition-colors hover:text-primary-700 dark:hover:text-primary-400"
                    >
                      <span>{faq.question}</span>
                      <ChevronDown
                        className={`h-5 w-5 shrink-0 text-ink-muted transition-transform ${
                          isOpen ? 'rotate-180' : ''
                        }`}
                        aria-hidden="true"
                      />
                    </button>
                  </h2>
                  <div
                    id={panelId}
                    hidden={!isOpen}
                    className="pb-5 text-sm leading-relaxed text-ink-muted"
                  >
                    {faq.answer}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-surface-muted px-6 py-6">
          <div>
            <h2 className="font-display text-lg font-semibold text-ink">Need more help?</h2>
            <p className="mt-1 text-sm text-ink-muted">
              Send a message to our support and specialist onboarding desk.
            </p>
          </div>
          <Link
            to="/contact"
            className={buttonVariants({ variant: 'outline', size: 'sm', shape: 'pill' })}
          >
            Contact Support
          </Link>
        </div>
      </section>
    </div>
  );
}
