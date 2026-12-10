import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Helmet } from 'react-helmet-async';
import { APP_NAME } from '@/lib/constants';
import { authApi } from '@/api/auth.api';
import { useToast } from '@/context/ToastContext';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';

const schema = z
  .object({
    newPassword: z
      .string()
      .min(8, 'Password must be at least 8 characters')
      .regex(/[A-Za-z]/, 'Must include at least one letter')
      .regex(/[0-9]/, 'Must include at least one number'),
    confirmPassword: z.string(),
  })
  .refine((d) => d.newPassword === d.confirmPassword, {
    path: ['confirmPassword'],
    message: 'Passwords do not match',
  });

export default function ResetPassword() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token') || '';
  const toast = useToast();
  const navigate = useNavigate();
  const [serverError, setServerError] = useState('');

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({ resolver: zodResolver(schema) });

  const onSubmit = async ({ newPassword }) => {
    setServerError('');
    try {
      await authApi.resetPassword({ token, newPassword });
      toast.success('Password reset', 'You can now log in with your new password.');
      navigate('/login', { replace: true });
    } catch (err) {
      const msg = err.response?.data?.message || 'Reset link is invalid or expired.';
      setServerError(msg);
      toast.error('Reset failed', msg);
    }
  };

  return (
    <div className="flex min-h-[calc(100vh-3rem)] items-center justify-center bg-surface-muted px-4 py-12">
      <Helmet>
        <title>Set New Password | {APP_NAME}</title>
      </Helmet>
      <div className="w-full max-w-md rounded-2xl bg-surface-elevated p-8 sm:p-10">
        <h1 className="font-display text-2xl font-bold text-ink">Set a new password</h1>
        <p className="mt-1 text-sm text-ink-muted">
          Choose a strong password for your {APP_NAME} account.
        </p>

        {serverError ? (
          <div
            role="alert"
            className="mt-4 rounded-md border border-rose-300 bg-rose-50 px-3 py-2 text-sm text-rose-800 dark:border-rose-800 dark:bg-rose-950/50 dark:text-rose-200"
          >
            {serverError}
          </div>
        ) : null}

        {!token ? (
          <p className="mt-4 text-sm text-rose-700 dark:text-rose-400">
            Missing reset token. Please use the link from your email or{' '}
            <Link to="/forgot-password" className="underline">
              request a new one
            </Link>
            .
          </p>
        ) : (
          <form onSubmit={handleSubmit(onSubmit)} noValidate className="mt-6 space-y-4">
            <Input
              label="New password"
              type="password"
              autoComplete="new-password"
              required
              error={errors.newPassword?.message}
              {...register('newPassword')}
            />
            <Input
              label="Confirm password"
              type="password"
              autoComplete="new-password"
              required
              error={errors.confirmPassword?.message}
              {...register('confirmPassword')}
            />
            <Button type="submit" size="lg" loading={isSubmitting} className="w-full">
              Update Password
            </Button>
          </form>
        )}
      </div>
    </div>
  );
}
