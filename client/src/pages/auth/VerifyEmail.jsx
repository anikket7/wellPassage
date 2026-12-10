import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import { AlertCircle, Loader2 } from 'lucide-react';
import { APP_NAME } from '@/lib/constants';
import { authApi } from '@/api/auth.api';
import { useAuth } from '@/context/AuthContext';
import { Card } from '@/components/ui/Card';
import { buttonVariants } from '@/components/ui/Button';

export default function VerifyEmail() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token') || '';
  const { isAuthenticated, refreshUser } = useAuth();
  const [status, setStatus] = useState(token ? 'loading' : 'missing');
  const [message, setMessage] = useState('');

  useEffect(() => {
    if (!token) return;
    let cancelled = false;
    authApi
      .verifyEmail(token)
      .then(async () => {
        if (cancelled) return;
        setStatus('success');
        setMessage('Your email address has been verified.');
        if (isAuthenticated) {
          await refreshUser().catch(() => {});
        }
      })
      .catch((err) => {
        if (cancelled) return;
        setStatus('error');
        setMessage(err.response?.data?.message || 'Verification link is invalid or expired.');
      });
    return () => {
      cancelled = true;
    };
  }, [token, isAuthenticated, refreshUser]);

  return (
    <div className="mx-auto flex min-h-[calc(100vh-14rem)] max-w-md items-center px-4 py-12">
      <Helmet>
        <title>Verify Email | {APP_NAME}</title>
      </Helmet>
      <Card className="w-full p-8 text-center">
        {status === 'loading' ? (
          <div className="flex flex-col items-center gap-3">
            <Loader2 className="h-10 w-10 animate-spin text-primary-700" aria-hidden="true" />
            <h1 className="font-display text-xl font-semibold text-ink">Verifying your email...</h1>
          </div>
        ) : null}

        {status === 'success' ? (
          <div className="flex flex-col items-center gap-3">
            <svg
              viewBox="0 0 40 40"
              fill="none"
              className="h-12 w-12 text-pine-600 dark:text-primary-400"
              aria-hidden="true"
            >
              <circle cx="20" cy="20" r="17" stroke="currentColor" strokeWidth="2.2" />
              <path
                d="M12.5 20.5L17.5 25.5L28 14.5"
                stroke="currentColor"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            <h1 className="font-display text-xl font-bold text-ink">Email verified</h1>
            <p className="text-sm text-ink-muted">{message}</p>
            <Link to="/login" className={buttonVariants({ className: 'mt-2' })}>
              Continue to Log In
            </Link>
          </div>
        ) : null}

        {status === 'error' || status === 'missing' ? (
          <div className="flex flex-col items-center gap-3">
            <AlertCircle
              className="h-12 w-12 text-rose-700 dark:text-rose-400"
              aria-hidden="true"
            />
            <h1 className="font-display text-xl font-bold text-ink">Verification unsuccessful</h1>
            <p className="text-sm text-ink-muted">
              {status === 'missing' ? 'No verification token provided in URL.' : message}
            </p>
            <Link to="/login" className={buttonVariants({ variant: 'outline', className: 'mt-2' })}>
              Back to Log In
            </Link>
          </div>
        ) : null}
      </Card>
    </div>
  );
}
