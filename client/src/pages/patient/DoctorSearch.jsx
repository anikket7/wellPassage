import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useMutation, useQuery } from '@tanstack/react-query';
import { Helmet } from 'react-helmet-async';
import { Compass, Stethoscope } from 'lucide-react';
import { APP_NAME } from '@/lib/constants';
import { doctorsApi } from '@/api/doctors.api';
import { publicApi } from '@/api/public.api';
import { Card, Skeleton, EmptyState } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { DoctorCard } from '@/components/shared/DoctorCard';
import { VoiceInputButton } from '@/components/shared/VoiceInputButton';

export default function DoctorSearch() {
  const [searchParams] = useSearchParams();
  const [filters, setFilters] = useState({
    q: '',
    specialization: searchParams.get('specialization') || '',
    language: '',
    maxFee: '',
    sort: 'rating',
    page: 1,
  });

  const [complaint, setComplaint] = useState('');
  const [suggestions, setSuggestions] = useState([]);

  const { data: specializations = [] } = useQuery({
    queryKey: ['public-specializations'],
    queryFn: publicApi.getSpecializations,
  });

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['doctors-search', filters],
    queryFn: () => doctorsApi.search(filters),
  });

  const matchMutation = useMutation({
    mutationFn: (text) => doctorsApi.match(text),
    onSuccess: (res) => setSuggestions(res),
  });

  useEffect(() => {
    if (complaint.trim().length < 4) return undefined;
    const timer = setTimeout(() => {
      doctorsApi
        .match(complaint.trim())
        .then(setSuggestions)
        .catch(() => {});
    }, 450);
    return () => clearTimeout(timer);
  }, [complaint]);

  const doctors = data?.data?.doctors || [];
  const meta = data?.meta || { page: 1, pages: 1, total: 0 };

  return (
    <div className="space-y-6">
      <Helmet>
        <title>Find Specialists | {APP_NAME}</title>
      </Helmet>

      <div className="border-b border-line pb-5">
        <h1 className="font-display text-2xl font-bold text-ink sm:text-3xl">
          Find a Verified Specialist
        </h1>
        <p className="mt-0.5 text-sm text-ink-muted">
          Filter by specialty, language, or fee—or describe your symptoms for suggested departments.
        </p>
      </div>

      {/* Specialist Suggestion Helper */}
      <div className="rounded-2xl bg-surface-muted px-6 py-5">
        <div className="flex items-start gap-3">
          <Compass
            className="mt-1 h-5 w-5 shrink-0 text-primary-700 dark:text-primary-400"
            aria-hidden="true"
          />
          <div className="flex-1 space-y-3">
            <div>
              <h2 className="font-display text-sm font-semibold text-ink">
                Not sure which specialist to pick?
              </h2>
              <p className="text-xs text-ink-muted">
                Describe your symptoms in English, Hindi, or Punjabi transliteration (e.g.
                &ldquo;seene mein dard&rdquo; or &ldquo;high sugar&rdquo;). This is a keyword
                suggestion only—you choose the doctor.
              </p>
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (complaint.trim().length >= 2) matchMutation.mutate(complaint);
              }}
              className="flex flex-wrap gap-2"
            >
              <div className="min-w-0 flex-1 basis-full sm:basis-60">
                <Input
                  placeholder="Describe your symptoms or concern..."
                  value={complaint}
                  onChange={(e) => setComplaint(e.target.value)}
                />
              </div>
              <VoiceInputButton
                label="Speak symptoms"
                onTranscript={(text) => setComplaint((prev) => `${prev} ${text}`.trim())}
              />
              <Button type="submit" size="sm" loading={matchMutation.isPending}>
                Suggest Department
              </Button>
            </form>

            {suggestions.length > 0 ? (
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <span className="text-xs font-medium text-ink-muted">Suggested specialists:</span>
                {suggestions.map((s) => (
                  <button
                    key={s.specialization}
                    type="button"
                    onClick={() =>
                      setFilters((f) => ({ ...f, specialization: s.specialization, page: 1 }))
                    }
                  >
                    <Badge variant="primary" className="cursor-pointer hover:opacity-80">
                      {s.specialization}
                    </Badge>
                  </button>
                ))}
              </div>
            ) : null}
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="rounded-2xl bg-surface-muted p-4">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <Input
            label="Search name or clinic"
            placeholder="Search by doctor or clinic..."
            value={filters.q}
            onChange={(e) => setFilters((f) => ({ ...f, q: e.target.value, page: 1 }))}
          />
          <Select
            label="Specialization"
            value={filters.specialization}
            onChange={(e) => setFilters((f) => ({ ...f, specialization: e.target.value, page: 1 }))}
            options={[
              { value: '', label: 'All specializations' },
              ...specializations.map((s) => ({ value: s.name, label: s.name })),
            ]}
          />
          <Input
            label="Language"
            placeholder="Hindi, Punjabi, English"
            value={filters.language}
            onChange={(e) => setFilters((f) => ({ ...f, language: e.target.value, page: 1 }))}
          />
          <Input
            label="Max Fee (INR)"
            type="number"
            placeholder="e.g. 800"
            value={filters.maxFee}
            onChange={(e) => setFilters((f) => ({ ...f, maxFee: e.target.value, page: 1 }))}
          />
          <Select
            label="Sort by"
            value={filters.sort}
            onChange={(e) => setFilters((f) => ({ ...f, sort: e.target.value }))}
            options={[
              { value: 'rating', label: 'Highest Rated' },
              { value: 'fee_asc', label: 'Fee: Low to High' },
              { value: 'fee_desc', label: 'Fee: High to Low' },
              { value: 'experience', label: 'Most Experienced' },
            ]}
          />
        </div>
      </div>

      {isLoading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <Skeleton className="h-52" />
          <Skeleton className="h-52" />
          <Skeleton className="h-52" />
        </div>
      ) : isError ? (
        <Card className="p-8 text-center">
          <p className="text-sm text-rose-600">Failed to load specialists.</p>
          <Button variant="outline" size="sm" onClick={() => refetch()} className="mt-3">
            Retry
          </Button>
        </Card>
      ) : doctors.length === 0 ? (
        <EmptyState
          icon={Stethoscope}
          title="No verified doctors match your filters"
          description="Try clearing filters or selecting another specialization."
          action={
            <Button
              variant="outline"
              onClick={() =>
                setFilters({
                  q: '',
                  specialization: '',
                  language: '',
                  maxFee: '',
                  sort: 'rating',
                  page: 1,
                })
              }
            >
              Reset Filters
            </Button>
          }
        />
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {doctors.map((doc) => (
              <DoctorCard key={doc._id} doctor={doc} />
            ))}
          </div>

          {meta.pages > 1 ? (
            <div className="flex items-center justify-center gap-2">
              <Button
                variant="outline"
                size="sm"
                disabled={meta.page <= 1}
                onClick={() => setFilters((f) => ({ ...f, page: f.page - 1 }))}
              >
                Previous
              </Button>
              <span className="font-mono text-sm text-ink-muted">
                Page {meta.page} of {meta.pages}
              </span>
              <Button
                variant="outline"
                size="sm"
                disabled={meta.page >= meta.pages}
                onClick={() => setFilters((f) => ({ ...f, page: f.page + 1 }))}
              >
                Next
              </Button>
            </div>
          ) : null}
        </>
      )}
    </div>
  );
}
