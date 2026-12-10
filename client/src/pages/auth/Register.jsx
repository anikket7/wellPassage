import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Helmet } from 'react-helmet-async';
import { Stethoscope, User } from 'lucide-react';
import { APP_NAME, ROLE_HOME_PATH } from '@/lib/constants';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import { BrandMark } from '@/components/shared/BrandMark';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';

const registerSchema = z.object({
  name: z.string().trim().min(2, 'Full name must be at least 2 characters'),
  email: z.string().trim().email('Valid email address required'),
  phone: z.string().trim().max(20).optional().default(''),
  role: z.enum(['patient', 'doctor']),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .regex(/[A-Za-z]/, 'Must contain at least one letter')
    .regex(/[0-9]/, 'Must contain at least one number'),
});

export default function Register() {
  const { register: registerUser } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [serverError, setServerError] = useState('');

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(registerSchema),
    defaultValues: { name: '', email: '', phone: '', role: 'patient', password: '' },
  });

  const selectedRole = watch('role');

  const onSubmit = async (values) => {
    setServerError('');
    try {
      const user = await registerUser(values);
      toast.success('Account created', 'Please verify your email address from your inbox.');
      navigate(ROLE_HOME_PATH[user.role] || '/patient/dashboard', { replace: true });
    } catch (err) {
      const msg = err.response?.data?.message || 'Registration failed. Please check your details.';
      setServerError(msg);
      toast.error('Registration failed', msg);
    }
  };

  return (
    <div className="flex min-h-[calc(100vh-3rem)] items-center justify-center bg-surface-muted px-4 py-12">
      <Helmet>
        <title>Create Account | {APP_NAME}</title>
      </Helmet>

      <div className="w-full max-w-lg rounded-2xl bg-surface-elevated p-8 sm:p-10">
        <div className="text-center">
          <Link to="/" className="inline-block hover:opacity-80 transition-opacity">
            <BrandMark className="text-xl" />
          </Link>
          <h1 className="mt-4 font-display text-3xl font-bold tracking-tight text-ink">
            Create your account
          </h1>
          <p className="mt-2 text-sm text-ink-muted">
            {selectedRole === 'doctor'
              ? 'Register as a medical practitioner for credential verification.'
              : 'Manage your medical records and specialist appointments.'}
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
          <fieldset>
            <legend className="mb-2 block text-sm font-medium text-ink">Account type</legend>
            <div className="grid grid-cols-2 gap-3">
              {[
                { value: 'patient', label: 'I am a Patient', icon: User },
                { value: 'doctor', label: 'I am a Doctor', icon: Stethoscope },
              ].map((opt) => {
                const Icon = opt.icon;
                const active = selectedRole === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setValue('role', opt.value)}
                    aria-pressed={active}
                    className={`flex min-h-[44px] items-center justify-center gap-2 rounded-full border px-3 py-2 text-sm font-medium transition-colors ${
                      active
                        ? 'border-primary-700 bg-primary-50 text-primary-900 dark:border-primary-400 dark:bg-primary-900/40 dark:text-primary-200'
                        : 'border-line bg-surface-muted text-ink-muted hover:text-ink'
                    }`}
                  >
                    <Icon className="h-4 w-4" aria-hidden="true" />
                    <span>{opt.label}</span>
                  </button>
                );
              })}
            </div>
          </fieldset>

          <Input
            label="Full name"
            autoComplete="name"
            required
            placeholder="Your full name"
            error={errors.name?.message}
            {...register('name')}
          />

          <div className="grid gap-4 sm:grid-cols-2">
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
              label="Phone number (optional)"
              type="tel"
              autoComplete="tel"
              placeholder="+91"
              error={errors.phone?.message}
              {...register('phone')}
            />
          </div>

          <Input
            label="Password"
            type="password"
            autoComplete="new-password"
            required
            hint="At least 8 characters including letters and numbers."
            placeholder="••••••••"
            error={errors.password?.message}
            {...register('password')}
          />

          <Button type="submit" shape="pill" size="lg" loading={isSubmitting} className="w-full">
            Create Account
          </Button>
        </form>

        <p className="mt-7 border-t border-line pt-5 text-center text-sm text-ink-muted">
          Already have an account?{' '}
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
