import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Helmet } from 'react-helmet-async';
import { APP_NAME } from '@/lib/constants';
import { publicApi } from '@/api/public.api';
import { useToast } from '@/context/ToastContext';
import { Input, Textarea } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';

const contactSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters'),
  email: z.string().trim().email('Valid email address required'),
  subject: z.string().trim().min(3, 'Subject must be at least 3 characters'),
  message: z.string().trim().min(10, 'Message must be at least 10 characters'),
});

export default function Contact() {
  const toast = useToast();
  const [sent, setSent] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm({ resolver: zodResolver(contactSchema) });

  const onSubmit = async (values) => {
    try {
      await publicApi.submitContact(values);
      setSent(true);
      reset();
      toast.success('Message sent', 'We have received your message.');
    } catch (err) {
      toast.error('Submission failed', err.response?.data?.message || 'Please try again later.');
    }
  };

  return (
    <div className="bg-surface-muted py-14 sm:py-20">
      <Helmet>
        <title>Contact Us | {APP_NAME}</title>
        <meta
          name="description"
          content={`Send an inquiry to the ${APP_NAME} support and specialist onboarding desk.`}
        />
      </Helmet>

      <div className="mx-auto max-w-2xl px-4 sm:px-6 lg:px-8">
        <div className="text-center">
          <h1 className="font-display text-3xl font-bold tracking-tight text-ink sm:text-5xl">
            Contact Us
          </h1>
          <p className="mx-auto mt-3 max-w-lg text-base text-ink-muted leading-relaxed">
            Questions about specialist onboarding, account privacy, or platform support? Send a
            message below.
          </p>
        </div>

        <div className="mt-10 rounded-2xl bg-surface-elevated p-6 sm:p-10">
          {sent ? (
            <div className="flex flex-col items-center py-8 text-center">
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
              <h2 className="mt-4 font-display text-xl font-bold text-ink">
                Thank you for contacting us
              </h2>
              <p className="mt-1 text-sm text-ink-muted">
                Your message has been logged for our team.
              </p>
              <Button
                variant="outline"
                shape="pill"
                className="mt-6"
                onClick={() => setSent(false)}
              >
                Send another message
              </Button>
            </div>
          ) : (
            <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <Input
                  label="Your name"
                  required
                  error={errors.name?.message}
                  {...register('name')}
                />
                <Input
                  label="Email address"
                  type="email"
                  required
                  error={errors.email?.message}
                  {...register('email')}
                />
              </div>
              <Input
                label="Subject"
                required
                error={errors.subject?.message}
                {...register('subject')}
              />
              <Textarea
                label="Message"
                required
                rows={5}
                error={errors.message?.message}
                {...register('message')}
              />
              <Button
                type="submit"
                shape="pill"
                size="lg"
                loading={isSubmitting}
                className="w-full"
              >
                Send Message
              </Button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
