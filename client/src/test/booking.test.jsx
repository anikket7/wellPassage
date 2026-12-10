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
import { doctorsApi } from '@/api/doctors.api';
import { patientApi } from '@/api/patient.api';
import { recordsApi } from '@/api/records.api';
import { appointmentsApi } from '@/api/appointments.api';
import { paymentsApi } from '@/api/payments.api';
import '@/i18n';

vi.mock('@/api/auth.api', () => ({ authApi: { refresh: vi.fn() } }));
vi.mock('@/api/doctors.api', () => ({
  doctorsApi: { getById: vi.fn(), getSlots: vi.fn() },
}));
vi.mock('@/api/patient.api', () => ({ patientApi: { getProfile: vi.fn() } }));
vi.mock('@/api/records.api', () => ({ recordsApi: { list: vi.fn() } }));
vi.mock('@/api/appointments.api', () => ({ appointmentsApi: { book: vi.fn() } }));
vi.mock('@/api/payments.api', () => ({
  paymentsApi: { createOrder: vi.fn(), verify: vi.fn() },
}));

function renderBooking(path = '/patient/book/d1') {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <HelmetProvider>
      <QueryClientProvider client={qc}>
        <ThemeProvider>
          <ToastProvider>
            <AuthProvider>
              <MemoryRouter initialEntries={[path]}>
                <AppRoutes />
              </MemoryRouter>
            </AuthProvider>
          </ToastProvider>
        </ThemeProvider>
      </QueryClientProvider>
    </HelmetProvider>
  );
}

describe('Phase 4 Booking Stepper UI', () => {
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
    doctorsApi.getById.mockResolvedValue({
      _id: 'dp1',
      user: { _id: 'd1', name: 'Vikram Mehta' },
      specialization: 'Cardiology',
      consultationFee: 500,
    });
    const slotStart = new Date(Date.now() + 86400000).toISOString();
    const slotEnd = new Date(Date.now() + 86400000 + 1800000).toISOString();
    doctorsApi.getSlots.mockResolvedValue([{ slotStart, slotEnd }]);
    patientApi.getProfile.mockResolvedValue({ profile: { familyMembers: [] } });
    recordsApi.list.mockResolvedValue({ data: { records: [] } });
    appointmentsApi.book.mockResolvedValue({ _id: 'a1', fee: 500, slotStart });
    paymentsApi.createOrder.mockResolvedValue({ orderId: 'mock_order_1' });
    paymentsApi.verify.mockResolvedValue({ payment: { status: 'paid' } });
  });

  it('walks through all 5 booking stepper steps and completes payment', async () => {
    const user = userEvent.setup();
    renderBooking();

    expect(
      await screen.findByText(/book consultation with dr\. vikram mehta/i)
    ).toBeInTheDocument();

    const slotButtons = await screen.findAllByRole('button', { pressed: false });
    await user.click(slotButtons[0]);
    await user.click(screen.getByRole('button', { name: /next: consultation details/i }));

    await user.type(screen.getByLabelText(/primary reason/i), 'High BP and palpitations');
    await user.click(screen.getByRole('button', { name: /next: record sharing consent/i }));

    await user.click(screen.getByRole('button', { name: /next: review & pay/i }));

    await user.click(screen.getByRole('button', { name: /pay .* & book/i }));

    await waitFor(() => {
      expect(appointmentsApi.book).toHaveBeenCalled();
      expect(paymentsApi.verify).toHaveBeenCalled();
    });
    expect(await screen.findByText(/consultation booked!/i)).toBeInTheDocument();
  });
});
