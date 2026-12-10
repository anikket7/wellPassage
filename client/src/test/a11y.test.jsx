import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import axe from 'axe-core';
import { MemoryRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { HelmetProvider } from 'react-helmet-async';
import { ThemeProvider } from '@/context/ThemeContext';
import { ToastProvider } from '@/context/ToastContext';
import { AuthProvider } from '@/context/AuthContext';
import { AppRoutes } from '@/App';
import { authApi } from '@/api/auth.api';
import { publicApi } from '@/api/public.api';
import i18n from '@/i18n';

vi.mock('@/api/auth.api', () => ({
  authApi: { refresh: vi.fn(), updateLanguage: vi.fn() },
}));

vi.mock('@/api/public.api', () => ({
  publicApi: {
    getStats: vi.fn(),
    getFaqs: vi.fn(),
    getSpecializations: vi.fn(),
  },
}));

function renderRoute(initialEntries = ['/']) {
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

describe('Phase 7: Multilingual & Accessibility (axe-core)', () => {
  beforeEach(async () => {
    vi.clearAllMocks();
    await i18n.changeLanguage('en');
    authApi.refresh.mockRejectedValue(new Error('anon'));
    publicApi.getStats.mockResolvedValue({
      verifiedDoctors: 4,
      specializations: 16,
      completedConsultations: 10,
    });
    publicApi.getFaqs.mockResolvedValue([]);
  });

  it('switches UI cleanly between English, Hindi, and Punjabi', async () => {
    const user = userEvent.setup();
    renderRoute(['/']);

    expect(
      await screen.findByText(/specialist consultations backed by organized medical history/i)
    ).toBeInTheDocument();

    const langSelect = screen.getByLabelText(/select language/i);
    await user.selectOptions(langSelect, 'hi');
    expect(await screen.findByText(/विशेषज्ञ से परामर्श करें/)).toBeInTheDocument();

    await user.selectOptions(langSelect, 'pa');
    expect(await screen.findByText(/ਮਾਹਿਰ ਨਾਲ ਸਲਾਹ ਕਰੋ/)).toBeInTheDocument();
  });

  it('passes axe-core checks with zero critical violations on Home', async () => {
    const { container: homeContainer } = renderRoute(['/']);
    await screen.findByText(/specialist consultations/i, {}, { timeout: 5000 });
    const homeResults = await axe.run(homeContainer, {
      rules: { 'color-contrast': { enabled: false } },
    });
    const homeCritical = homeResults.violations.filter((v) => v.impact === 'critical');
    expect(homeCritical).toEqual([]);
  });

  it('passes axe-core checks with zero critical violations on Login', async () => {
    const { container: loginContainer } = renderRoute(['/login']);
    await screen.findByRole('heading', { name: /welcome back/i }, { timeout: 5000 });
    const loginResults = await axe.run(loginContainer, {
      rules: { 'color-contrast': { enabled: false } },
    });
    const loginCritical = loginResults.violations.filter((v) => v.impact === 'critical');
    expect(loginCritical).toEqual([]);
  });
});
