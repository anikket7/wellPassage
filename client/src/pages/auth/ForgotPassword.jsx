import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Helmet } from 'react-helmet-async';
import { APP_NAME } from '@/lib/constants';
import { authApi } from '@/api/auth.api';
import { useToast } from '@/context/ToastContext';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';

const schema = z.object({
  email: z.string().trim().email('Valid email address required'),
});

export default function ForgotPassword() {
  const toast = useToast();
  const [submitted, setSubmitted] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({ resolver: zodResolver(schema) });

  const onSubmit = async ({ email }) => {
    try {
      await authApi.forgotPassword(email);
      setSubmitted(true);
      toast.success('Reset link sent', 'If the email is registered, check your inbox.');
    } catch (err) {
      toast.error('Request failed', err.response?.data?.message || 'Try again later');
    }
  };

  return (
    <div className="flex min-h-[calc(100vh-3rem)] items-center justify-center bg-surface-muted px-4 py-12">
      <Helmet>
        <title>Forgot Password | {APP_NAME}</title>
      </Helmet>
      <div className="w-full max-w-md rounded-2xl bg-surface-elevated p-8 sm:p-10">
        <h1 className="font-display text-2xl font-bold text-ink">Reset your password</h1>
        <p className="mt-1.5 text-sm text-ink-muted">
          Enter your registered email address and we will send you a password reset link.
        </p>

        {submitted ? (
          <div className="mt-6 rounded-md border border-pine-100 bg-pine-50 p-4 text-sm text-pine-700 dark:border-primary-800 dark:bg-primary-900/30 dark:text-primary-200">
            If an account matches that email, a reset link has been sent. Please check your inbox.
          </div>
        ) : (
          <form onSubmit={handleSubmit(onSubmit)} noValidate className="mt-6 space-y-4">
            <Input
              label="Email address"
              type="email"
              autoComplete="email"
              required
              error={errors.email?.message}
              {...register('email')}
            />
            <Button type="submit" size="lg" loading={isSubmitting} className="w-full">
              Send Reset Link
            </Button>
          </form>
        )}

        <p className="mt-6 border-t border-line pt-4 text-center text-sm text-ink-muted">
          Remember your password?{' '}
          <Link
            to="/login"
            className="font-semibold text-primary-700 hover:underline dark:text-primary-400"
          >
            Log in
          </Link>
        </p>
      </div>
    </div>
  );
}
