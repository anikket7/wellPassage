import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Helmet } from 'react-helmet-async';
import { APP_NAME, ROLE_HOME_PATH } from '@/lib/constants';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import { BrandMark } from '@/components/shared/BrandMark';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';

const loginSchema = z.object({
  email: z.string().trim().email('Please enter a valid email address'),
  password: z.string().min(1, 'Password is required'),
});

export default function Login() {
  const { login } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const [serverError, setServerError] = useState('');

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
  });

  const onSubmit = async (values) => {
    setServerError('');
    try {
      const user = await login(values);
      toast.success('Welcome back', `Signed in as ${user.name}`);
      const target = location.state?.from?.pathname || ROLE_HOME_PATH[user.role] || '/';
      navigate(target, { replace: true });
    } catch (err) {
      const msg =
        err.response?.data?.message || 'Unable to sign in. Please check your credentials.';
      setServerError(msg);
      toast.error('Sign in failed', msg);
    }
  };

  return (
    <div className="flex min-h-[calc(100vh-3rem)] items-center justify-center bg-surface-muted px-4 py-12">
      <Helmet>
        <title>Log In | {APP_NAME}</title>
      </Helmet>

      <div className="w-full max-w-md rounded-2xl bg-surface-elevated p-8 sm:p-10">
        <div className="text-center">
          <Link to="/" className="inline-block hover:opacity-80 transition-opacity">
            <BrandMark className="text-xl" />
          </Link>
          <h1 className="mt-4 font-display text-3xl font-bold tracking-tight text-ink">
            Welcome back
          </h1>
          <p className="mt-2 text-sm text-ink-muted">
            Sign in to access your medical records, appointments, and prescriptions.
          </p>
        </div>

        {serverError ? (
          <div
            role="alert"
            className="mt-5 rounded-lg border border-rose-300 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-800 dark:border-rose-800 dark:bg-rose-950/50 dark:text-rose-200"
          >
            {serverError}
          </div>
        ) : null}

        <form onSubmit={handleSubmit(onSubmit)} noValidate className="mt-7 space-y-4">
          <Input
            label="Email address"
            type="email"
            autoComplete="email"
            required
            placeholder="name@domain.com"
            error={errors.email?.message}
            {...register('email')}
          />
          <Input
            label="Password"
            type="password"
            autoComplete="current-password"
            required
            placeholder="••••••••"
            error={errors.password?.message}
            {...register('password')}
          />

          <div className="flex items-center justify-end">
            <Link
              to="/forgot-password"
              className="text-xs font-medium text-primary-700 hover:underline dark:text-primary-400"
            >
              Forgot password?
            </Link>
          </div>

          <Button type="submit" shape="pill" size="lg" loading={isSubmitting} className="w-full">
            Log In
          </Button>
        </form>

        <p className="mt-7 border-t border-line pt-5 text-center text-sm text-ink-muted">
          New to {APP_NAME}?{' '}
          <Link
            to="/register"
            className="font-semibold text-primary-700 hover:underline dark:text-primary-400"
          >
            Create an account
          </Link>
        </p>
      </div>
    </div>
  );
}
