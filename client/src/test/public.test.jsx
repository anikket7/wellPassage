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
import { publicApi } from '@/api/public.api';
import '@/i18n';

vi.mock('@/api/auth.api', () => ({
  authApi: { refresh: vi.fn() },
}));

vi.mock('@/api/public.api', () => ({
  publicApi: {
    getStats: vi.fn(),
    getFaqs: vi.fn(),
    getSpecializations: vi.fn(),
    submitContact: vi.fn(),
  },
}));

function renderPublic(initialEntries = ['/']) {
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

describe('Phase 2 Public Website', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    authApi.refresh.mockRejectedValue(new Error('anon'));
    publicApi.getStats.mockResolvedValue({
      verifiedDoctors: 4,
      specializations: 16,
      completedConsultations: 12,
    });
    publicApi.getFaqs.mockResolvedValue([
      { _id: '1', question: 'Does AI diagnose?', answer: 'No, AI only summarizes.' },
    ]);
    publicApi.getSpecializations.mockResolvedValue([
      { name: 'Cardiology', description: 'Heart care' },
    ]);
    publicApi.submitContact.mockResolvedValue({ success: true });
  });

  it('renders Home with CTA and AI disclaimer', async () => {
    renderPublic(['/']);
    expect(
      await screen.findByText(/specialist consultations backed by organized medical history/i)
    ).toBeInTheDocument();
    expect(
      screen.getByText(/ai-assisted summary\. verify against source documents\./i)
    ).toBeInTheDocument();
  });

  it('submits Contact form and shows success confirmation', async () => {
    const user = userEvent.setup();
    renderPublic(['/contact']);

    await user.type(await screen.findByLabelText(/your name/i), 'Rohan');
    await user.type(screen.getByLabelText(/email address/i), 'rohan@example.com');
    await user.type(screen.getByLabelText(/subject/i), 'Partnership');
    await user.type(screen.getByLabelText(/message/i), 'Hello from our Tier-3 clinic team.');
    await user.click(screen.getByRole('button', { name: /send message/i }));

    await waitFor(() => {
      expect(publicApi.submitContact).toHaveBeenCalled();
    });
    expect(await screen.findByText(/thank you for contacting us/i)).toBeInTheDocument();
  });
});
