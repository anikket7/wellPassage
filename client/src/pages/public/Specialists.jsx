import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Helmet } from 'react-helmet-async';
import { ArrowRight } from 'lucide-react';
import { APP_NAME } from '@/lib/constants';
import { publicApi } from '@/api/public.api';
import { Input } from '@/components/ui/Input';
import { EmptyState } from '@/components/ui/Card';
import { useAuth } from '@/context/AuthContext';

export default function Specialists() {
  const [query, setQuery] = useState('');
  const { isAuthenticated, user } = useAuth();

  const { data: specializations = [], isLoading } = useQuery({
    queryKey: ['public-specializations'],
    queryFn: publicApi.getSpecializations,
  });

  const filtered = specializations.filter(
    (s) =>
      s.name.toLowerCase().includes(query.toLowerCase()) ||
      s.description.toLowerCase().includes(query.toLowerCase())
  );

  return (
    <div className="bg-surface text-ink">
      <Helmet>
        <title>Specialists &amp; Departments | {APP_NAME}</title>
        <meta
          name="description"
          content="Browse available medical specializations for remote video and audio consultation."
        />
      </Helmet>

      {/* Light Gallery Opening Band */}
      <section className="bg-surface-muted py-14 sm:py-16">
        <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 sm:px-6 lg:flex-row lg:items-end lg:justify-between lg:px-8">
          <div className="max-w-2xl">
            <h1 className="font-display text-3xl font-bold tracking-tight text-ink sm:text-5xl">
              Medical Specializations
            </h1>
            <p className="mt-3 text-base text-ink-muted leading-relaxed">
              {specializations.length > 0
                ? `Explore ${specializations.length} departments to find verified doctors and available appointment slots.`
                : 'Explore medical departments to find verified doctors and available appointment slots.'}
            </p>
          </div>
          <div className="w-full lg:w-80">
            <Input
              label="Filter specializations"
              placeholder="Search department or symptom..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
        {isLoading ? (
          <p className="text-sm text-ink-muted">Loading specializations...</p>
        ) : filtered.length === 0 ? (
          <EmptyState
            title="No matching departments"
            description="Try clearing your search or searching a general symptom."
          />
        ) : (
          <div className="grid gap-x-8 gap-y-2 border-t border-line sm:grid-cols-2 lg:grid-cols-3">
            {filtered.map((spec) => {
              const targetUrl =
                isAuthenticated && user?.role === 'patient'
                  ? `/patient/doctors?specialization=${encodeURIComponent(spec.name)}`
                  : '/login';
              return (
                <article
                  key={spec.name}
                  className="flex flex-col justify-between border-b border-line py-7"
                >
                  <div>
                    <h2 className="font-display text-xl font-semibold text-ink">{spec.name}</h2>
                    <p className="mt-2 text-sm leading-relaxed text-ink-muted">
                      {spec.description}
                    </p>
                  </div>
                  <div className="mt-5">
                    <Link
                      to={targetUrl}
                      className="inline-flex items-center gap-1.5 text-sm font-medium text-primary-700 hover:underline dark:text-primary-400"
                    >
                      <span>Find {spec.name} Doctors</span>
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </Link>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
