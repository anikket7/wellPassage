import { lazy, Suspense } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { HelmetProvider } from 'react-helmet-async';
import { ThemeProvider } from '@/context/ThemeContext';
import { ToastProvider } from '@/context/ToastContext';
import { AuthProvider } from '@/context/AuthContext';
import { SocketProvider } from '@/context/SocketContext';
import { PublicLayout } from '@/components/layout/PublicLayout';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { ProtectedRoute, RoleRoute } from '@/routes/Guards';
import { Skeleton } from '@/components/ui/Card';
import { ErrorBoundary } from '@/components/shared/ErrorBoundary';
import { OfflineBanner } from '@/components/shared/OfflineBanner';

const Home = lazy(() => import('@/pages/public/Home'));
const About = lazy(() => import('@/pages/public/About'));
const HowItWorks = lazy(() => import('@/pages/public/HowItWorks'));
const Specialists = lazy(() => import('@/pages/public/Specialists'));
const Pricing = lazy(() => import('@/pages/public/Pricing'));
const Faq = lazy(() => import('@/pages/public/Faq'));
const Contact = lazy(() => import('@/pages/public/Contact'));
const PrivacyPolicy = lazy(() =>
  import('@/pages/public/LegalPages').then((m) => ({ default: m.PrivacyPolicy }))
);
const TermsOfService = lazy(() =>
  import('@/pages/public/LegalPages').then((m) => ({ default: m.TermsOfService }))
);
const MedicalDisclaimer = lazy(() =>
  import('@/pages/public/LegalPages').then((m) => ({ default: m.MedicalDisclaimer }))
);
const NotFound = lazy(() =>
  import('@/pages/public/LegalPages').then((m) => ({ default: m.NotFound }))
);
const ForbiddenPage = lazy(() =>
  import('@/pages/public/LegalPages').then((m) => ({ default: m.ForbiddenPage }))
);
const ServerErrorPage = lazy(() =>
  import('@/pages/public/LegalPages').then((m) => ({ default: m.ServerErrorPage }))
);

const Login = lazy(() => import('@/pages/auth/Login'));
const Register = lazy(() => import('@/pages/auth/Register'));
const VerifyEmail = lazy(() => import('@/pages/auth/VerifyEmail'));
const ForgotPassword = lazy(() => import('@/pages/auth/ForgotPassword'));
const ResetPassword = lazy(() => import('@/pages/auth/ResetPassword'));

const PatientDashboard = lazy(() => import('@/pages/patient/Dashboard'));
const PatientRecords = lazy(() => import('@/pages/patient/Records'));
const RecordDetail = lazy(() => import('@/pages/patient/RecordDetail'));
const PatientTimeline = lazy(() => import('@/pages/patient/Timeline'));
const PatientConsents = lazy(() => import('@/pages/patient/Consents'));
const PatientProfile = lazy(() => import('@/pages/patient/Profile'));
const DoctorSearch = lazy(() => import('@/pages/patient/DoctorSearch'));
const DoctorPublicProfile = lazy(() => import('@/pages/patient/DoctorProfile'));
const BookConsultation = lazy(() => import('@/pages/patient/BookConsultation'));
const PatientAppointments = lazy(() => import('@/pages/patient/Appointments'));

const DoctorDashboard = lazy(() => import('@/pages/doctor/Dashboard'));
const DoctorAppointments = lazy(() => import('@/pages/doctor/Appointments'));
const DoctorAvailability = lazy(() => import('@/pages/doctor/Availability'));
const DoctorProfileSettings = lazy(() => import('@/pages/doctor/Profile'));
const PatientBrief = lazy(() => import('@/pages/doctor/PatientBrief'));
const PrescriptionsList = lazy(() =>
  import('@/pages/patient/Prescriptions').then((m) => ({ default: m.PrescriptionsList }))
);
const PrescriptionDetail = lazy(() =>
  import('@/pages/patient/Prescriptions').then((m) => ({ default: m.PrescriptionDetail }))
);
const WaitingRoom = lazy(() => import('@/pages/consult/WaitingRoom'));
const ConsultationRoom = lazy(() => import('@/pages/consult/ConsultationRoom'));

const AdminDashboard = lazy(() => import('@/pages/admin/Dashboard'));
const DoctorQueue = lazy(() => import('@/pages/admin/DoctorQueue'));
const AdminUsers = lazy(() => import('@/pages/admin/Users'));
const AdminAppointments = lazy(() => import('@/pages/admin/Appointments'));
const AuditLogs = lazy(() => import('@/pages/admin/AuditLogs'));
const ContentManager = lazy(() => import('@/pages/admin/ContentManager'));

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
      staleTime: 30 * 1000,
    },
  },
});

function PageLoader() {
  return (
    <div className="mx-auto max-w-5xl p-8 space-y-4">
      <Skeleton className="h-10 w-64" />
      <Skeleton className="h-44 w-full" />
    </div>
  );
}

export function AppRoutes() {
  return (
    <Suspense fallback={<PageLoader />}>
      <Routes>
        <Route element={<PublicLayout />}>
          <Route path="/" element={<Home />} />
          <Route path="/about" element={<About />} />
          <Route path="/how-it-works" element={<HowItWorks />} />
          <Route path="/specialists" element={<Specialists />} />
          <Route path="/pricing" element={<Pricing />} />
          <Route path="/faq" element={<Faq />} />
          <Route path="/contact" element={<Contact />} />
          <Route path="/privacy" element={<PrivacyPolicy />} />
          <Route path="/terms" element={<TermsOfService />} />
          <Route path="/disclaimer" element={<MedicalDisclaimer />} />
          <Route path="/403" element={<ForbiddenPage />} />
          <Route path="/500" element={<ServerErrorPage />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/verify-email" element={<VerifyEmail />} />
          <Route path="/forgot-password" element={<ForgotPassword />} />
          <Route path="/reset-password" element={<ResetPassword />} />
        </Route>

        <Route element={<ProtectedRoute />}>
          <Route element={<DashboardLayout />}>
            <Route element={<RoleRoute allowedRoles={['patient']} />}>
              <Route path="/patient/dashboard" element={<PatientDashboard />} />
              <Route path="/patient/records" element={<PatientRecords />} />
              <Route path="/patient/records/:id" element={<RecordDetail />} />
              <Route path="/patient/timeline" element={<PatientTimeline />} />
              <Route path="/patient/consents" element={<PatientConsents />} />
              <Route path="/patient/profile" element={<PatientProfile />} />
              <Route path="/patient/doctors" element={<DoctorSearch />} />
              <Route path="/patient/doctors/:id" element={<DoctorPublicProfile />} />
              <Route path="/patient/book/:doctorId" element={<BookConsultation />} />
              <Route path="/patient/appointments" element={<PatientAppointments />} />
              <Route path="/patient/prescriptions" element={<PrescriptionsList />} />
              <Route path="/patient/prescriptions/:id" element={<PrescriptionDetail />} />
              <Route path="/patient/*" element={<Navigate to="/patient/dashboard" replace />} />
            </Route>

            <Route element={<RoleRoute allowedRoles={['doctor']} />}>
              <Route path="/doctor/dashboard" element={<DoctorDashboard />} />
              <Route path="/doctor/appointments" element={<DoctorAppointments />} />
              <Route path="/doctor/availability" element={<DoctorAvailability />} />
              <Route path="/doctor/profile" element={<DoctorProfileSettings />} />
              <Route path="/doctor/appointments/:appointmentId/brief" element={<PatientBrief />} />
              <Route path="/doctor/*" element={<Navigate to="/doctor/dashboard" replace />} />
            </Route>

            <Route element={<RoleRoute allowedRoles={['patient', 'doctor']} />}>
              <Route path="/consult/:appointmentId/waiting" element={<WaitingRoom />} />
              <Route path="/consult/:appointmentId/room" element={<ConsultationRoom />} />
            </Route>

            <Route element={<RoleRoute allowedRoles={['admin']} />}>
              <Route path="/admin/dashboard" element={<AdminDashboard />} />
              <Route path="/admin/doctors" element={<DoctorQueue />} />
              <Route path="/admin/users" element={<AdminUsers />} />
              <Route path="/admin/appointments" element={<AdminAppointments />} />
              <Route path="/admin/audit-logs" element={<AuditLogs />} />
              <Route path="/admin/content" element={<ContentManager />} />
              <Route path="/admin/*" element={<Navigate to="/admin/dashboard" replace />} />
            </Route>
          </Route>
        </Route>

        <Route element={<PublicLayout />}>
          <Route path="*" element={<NotFound />} />
        </Route>
      </Routes>
    </Suspense>
  );
}

export default function App() {
  return (
    <HelmetProvider>
      <QueryClientProvider client={queryClient}>
        <ThemeProvider>
          <ToastProvider>
            <AuthProvider>
              <SocketProvider>
                <BrowserRouter>
                  <ErrorBoundary>
                    <OfflineBanner />
                    <AppRoutes />
                  </ErrorBoundary>
                </BrowserRouter>
              </SocketProvider>
            </AuthProvider>
          </ToastProvider>
        </ThemeProvider>
      </QueryClientProvider>
    </HelmetProvider>
  );
}
