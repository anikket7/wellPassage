import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { HelmetProvider } from 'react-helmet-async';
import { ThemeProvider } from '@/context/ThemeContext';
import { ToastProvider } from '@/context/ToastContext';
import { AuthProvider } from '@/context/AuthContext';
import { AppRoutes } from '@/App';
import { authApi } from '@/api/auth.api';
import { recordsApi } from '@/api/records.api';
import { patientApi } from '@/api/patient.api';
import '@/i18n';

vi.mock('@/api/auth.api', () => ({
  authApi: { refresh: vi.fn() },
}));

vi.mock('@/api/records.api', () => ({
  recordsApi: {
    list: vi.fn(),
    upload: vi.fn(),
  },
}));

vi.mock('@/api/patient.api', () => ({
  patientApi: {
    getProfile: vi.fn(),
  },
}));

function renderPatient(initialEntries = ['/patient/records']) {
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

describe('Phase 3 Patient Records UI', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    authApi.refresh.mockResolvedValue({
      data: {
        accessToken: 'tok',
        user: {
          _id: 'p1',
          name: 'Aarav',
          email: 'aarav@example.com',
          role: 'patient',
          emailVerified: true,
        },
      },
    });
    patientApi.getProfile.mockResolvedValue({ user: {}, profile: { familyMembers: [] } });
    recordsApi.list.mockResolvedValue({
      data: {
        records: [
          {
            _id: 'r1',
            title: 'CBC Blood Report',
            type: 'lab_report',
            recordDate: '2026-02-01T00:00:00Z',
            processingStatus: 'processed',
            tags: ['cbc'],
          },
        ],
      },
    });
  });

  it('renders patient records list and opens upload dialog', async () => {
    const user = userEvent.setup();
    renderPatient(['/patient/records']);

    expect(await screen.findByText('CBC Blood Report')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /upload records/i }));
    expect(await screen.findByText(/drag & drop medical files here/i)).toBeInTheDocument();
  });
});
