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
import { summariesApi } from '@/api/summaries.api';
import '@/i18n';

vi.mock('@/api/auth.api', () => ({ authApi: { refresh: vi.fn() } }));
vi.mock('@/api/summaries.api', () => ({
  summariesApi: {
    getByAppointment: vi.fn(),
    askQuestion: vi.fn(),
  },
}));

describe('Phase 5 PatientBrief UI', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    authApi.refresh.mockResolvedValue({
      data: {
        accessToken: 'tok',
        user: {
          _id: 'd1',
          name: 'Meera',
          email: 'meera@example.com',
          role: 'doctor',
          emailVerified: true,
        },
      },
    });
    summariesApi.getByAppointment.mockResolvedValue({
      appointment: {
        _id: 'a1',
        patient: { _id: 'p1', name: 'Rajesh' },
        slotStart: '2026-09-10T10:00:00Z',
        reason: 'Elevated HbA1c',
      },
      chunks: [
        {
          _id: 'c1',
          docType: 'lab_report',
          docDate: '2026-08-14T00:00:00Z',
          page: 1,
          text: 'HbA1c: 8.4 % (HIGH). Metformin 500mg BD.',
          record: { _id: 'r1', title: 'Lab Panel', mimeType: 'application/pdf' },
        },
      ],
      summary: {
        _id: 's1',
        status: 'ready',
        content: {
          chiefComplaint: { text: 'Elevated HbA1c', sources: [] },
          abnormalFindings: [
            {
              test: 'HbA1c',
              value: '8.4',
              unit: '%',
              flag: 'high',
              date: '2026-08-14',
              sources: ['c1'],
            },
          ],
          currentMedications: [
            { name: 'Metformin', dose: '500mg', frequency: 'BD', sources: ['c1'] },
          ],
          allergies: [],
          timeline: [{ date: '2026-08-14', event: 'Lab report recorded', sources: ['c1'] }],
          conflicts: [],
          missingInfo: ['Allergies not documented'],
        },
      },
    });
    summariesApi.askQuestion.mockResolvedValue({
      answer: 'HbA1c was 8.4% [chunk:c1].\n\nAI-assisted summary. Verify against source documents.',
      sources: [{ chunkId: 'c1', page: 1 }],
    });
  });

  it('renders cited AI brief with disclaimer and handles Q&A', async () => {
    const user = userEvent.setup();
    const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    render(
      <HelmetProvider>
        <QueryClientProvider client={qc}>
          <ThemeProvider>
            <ToastProvider>
              <AuthProvider>
                <MemoryRouter initialEntries={['/doctor/appointments/a1/brief']}>
                  <AppRoutes />
                </MemoryRouter>
              </AuthProvider>
            </ToastProvider>
          </ThemeProvider>
        </QueryClientProvider>
      </HelmetProvider>
    );

    expect(
      await screen.findByText(/ai-assisted summary\. verify against source documents\./i)
    ).toBeInTheDocument();
    expect(screen.getByText(/HbA1c:/)).toBeInTheDocument();
    expect(screen.getByText('Metformin')).toBeInTheDocument();

    await user.type(screen.getByPlaceholderText(/ask about labs/i), 'What is HbA1c?');
    await user.click(screen.getByRole('button', { name: /ask/i }));

    await waitFor(() => {
      expect(summariesApi.askQuestion).toHaveBeenCalledWith('p1', 'What is HbA1c?');
    });
    expect(await screen.findByText(/HbA1c was 8\.4%/)).toBeInTheDocument();
  });
});
