import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { HelmetProvider } from 'react-helmet-async';
import { ThemeProvider } from '@/context/ThemeContext';
import { ToastProvider } from '@/context/ToastContext';
import { AuthProvider } from '@/context/AuthContext';
import { AppRoutes } from '@/App';
import { authApi } from '@/api/auth.api';
import '@/i18n';

vi.mock('@/api/auth.api', () => ({
  authApi: {
    refresh: vi.fn(),
    login: vi.fn(),
    register: vi.fn(),
    logout: vi.fn(),
    me: vi.fn(),
    verifyEmail: vi.fn(),
    resendVerification: vi.fn(),
    forgotPassword: vi.fn(),
    resetPassword: vi.fn(),
    changePassword: vi.fn(),
  },
}));

function renderApp(initialEntries = ['/login']) {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <HelmetProvider>
      <QueryClientProvider client={qc}>
        <ThemeProvider>
          <ToastProvider>
            <AuthProvider>
              <MemoryRouter initialEntries={initialEntries}>
                <AppRoutes />
              </MemoryRouter>
            </AuthProvider>
          </ToastProvider>
        </ThemeProvider>
      </QueryClientProvider>
    </HelmetProvider>
  );
}

describe('Phase 1 Client Auth & Routing', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    authApi.refresh.mockRejectedValue(new Error('No session'));
  });

  it('validates login form and logs in a patient', async () => {
    const user = userEvent.setup();
    authApi.login.mockResolvedValue({
      success: true,
      data: {
        accessToken: 'token-123',
        user: {
          _id: '1',
          name: 'Aarav',
          email: 'aarav@example.com',
          role: 'patient',
          emailVerified: true,
        },
      },
    });

    renderApp(['/login']);

    const submitBtn = await screen.findByRole('button', { name: /log in/i });
    await user.click(submitBtn);
    expect(await screen.findByText(/valid email address/i)).toBeInTheDocument();

    await user.type(screen.getByLabelText(/email address/i), 'aarav@example.com');
    await user.type(screen.getByLabelText(/password/i), 'Password123');
    await user.click(submitBtn);

    await waitFor(() => {
      expect(authApi.login).toHaveBeenCalledWith({
        email: 'aarav@example.com',
        password: 'Password123',
      });
    });
    expect(await screen.findByText(/patient portal/i)).toBeInTheDocument();
  });

  it('allows switching role on register page and submits registration', async () => {
    const user = userEvent.setup();
    authApi.register.mockResolvedValue({
      success: true,
      data: {
        accessToken: 'token-doc',
        user: {
          _id: '2',
          name: 'Dr. Priya',
          email: 'priya@example.com',
          role: 'doctor',
          emailVerified: false,
        },
      },
    });

    renderApp(['/register']);

    await user.click(await screen.findByRole('button', { name: /i am a doctor/i }));
    await user.type(screen.getByLabelText(/full name/i), 'Dr. Priya');
    await user.type(screen.getByLabelText(/email address/i), 'priya@example.com');
    await user.type(screen.getByLabelText(/password/i), 'Password123');
    await user.click(screen.getByRole('button', { name: /create account/i }));

    await waitFor(() => {
      expect(authApi.register).toHaveBeenCalledWith(
        expect.objectContaining({ role: 'doctor', email: 'priya@example.com' })
      );
    });
    expect(await screen.findByText(/doctor portal/i)).toBeInTheDocument();
  });

  it('redirects unauthenticated user from protected route to login', async () => {
    renderApp(['/patient/dashboard']);
    expect(await screen.findByRole('heading', { name: /welcome back/i })).toBeInTheDocument();
  });
});
