import { Suspense, useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  Activity,
  Calendar,
  FileText,
  LayoutDashboard,
  LogOut,
  Menu,
  Search,
  Settings,
  ShieldCheck,
  Stethoscope,
  Users,
  X,
  ClipboardList,
  Clock,
  Pill,
  MessageSquare,
} from 'lucide-react';
import * as DropdownMenu from '@radix-ui/react-dropdown-menu';
import { useTranslation } from 'react-i18next';
import { useAuth } from '@/context/AuthContext';
import { useTheme } from '@/context/ThemeContext';
import { useToast } from '@/context/ToastContext';
import { authApi } from '@/api/auth.api';
import { BrandMark } from '@/components/shared/BrandMark';
import { ThemeToggle } from '@/components/shared/ThemeToggle';
import { LanguageSwitcher } from '@/components/shared/LanguageSwitcher';
import { NotificationBell } from '@/components/shared/NotificationBell';
import { Button } from '@/components/ui/Button';

const NAV_BY_ROLE = {
  patient: [
    { to: '/patient/dashboard', label: 'Dashboard', mobileLabel: 'Home', icon: LayoutDashboard },
    { to: '/patient/doctors', label: 'Find Doctors', mobileLabel: 'Doctors', icon: Search },
    { to: '/patient/records', label: 'Records', mobileLabel: 'Records', icon: FileText },
    { to: '/patient/timeline', label: 'Timeline', mobileLabel: 'Timeline', icon: Activity },
    { to: '/patient/appointments', label: 'Appointments', mobileLabel: 'Visits', icon: Calendar },
    { to: '/patient/prescriptions', label: 'Prescriptions', mobileLabel: 'Rx', icon: Pill },
    { to: '/patient/consents', label: 'Consents', mobileLabel: 'Consents', icon: ShieldCheck },
    { to: '/patient/profile', label: 'Profile & Vitals', mobileLabel: 'Profile', icon: Settings },
  ],
  doctor: [
    { to: '/doctor/dashboard', label: 'Dashboard', mobileLabel: 'Home', icon: LayoutDashboard },
    { to: '/doctor/appointments', label: 'Appointments', mobileLabel: 'Visits', icon: Calendar },
    { to: '/doctor/availability', label: 'Availability', mobileLabel: 'Slots', icon: Clock },
    { to: '/doctor/profile', label: 'Profile & KYC', mobileLabel: 'Profile', icon: Stethoscope },
  ],
  admin: [
    { to: '/admin/dashboard', label: 'Overview', mobileLabel: 'Overview', icon: LayoutDashboard },
    { to: '/admin/doctors', label: 'Doctor Queue', mobileLabel: 'Queue', icon: Stethoscope },
    { to: '/admin/users', label: 'Users', mobileLabel: 'Users', icon: Users },
    { to: '/admin/appointments', label: 'Appointments', mobileLabel: 'Visits', icon: Calendar },
    { to: '/admin/audit-logs', label: 'Audit Logs', mobileLabel: 'Audits', icon: ClipboardList },
    { to: '/admin/content', label: 'FAQs & Inbox', mobileLabel: 'Content', icon: MessageSquare },
  ],
};

export function DashboardLayout() {
  const { t } = useTranslation();
  const { user, logout } = useAuth();
  const { largeText, setLargeText, lowBandwidth, setLowBandwidth } = useTheme();
  const toast = useToast();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [resending, setResending] = useState(false);

  const navItems = NAV_BY_ROLE[user?.role] || NAV_BY_ROLE.patient;
  const mobileNavItems = navItems.slice(0, 5);
  const role = user?.role || 'patient';

  const roleTheme = {
    patient: {
      rail: 'w-60 border-r border-line bg-surface-muted',
      brandWrap: 'border-b border-line/70',
      brandText: 'text-ink',
      activeLink: 'rounded-lg bg-surface-elevated text-ink font-semibold shadow-card',
      inactiveLink: 'rounded-lg text-ink-muted hover:bg-surface-elevated/60 hover:text-ink',
      portalTag: 'Patient Portal',
      topbar: 'border-b border-line/70 bg-surface-elevated/95',
      contentWidth: 'max-w-6xl mx-auto w-full',
    },
    doctor: {
      rail: 'w-60 border-r border-line bg-surface-muted',
      brandWrap: 'border-b border-line/70',
      brandText: 'text-ink',
      activeLink:
        'rounded-lg bg-primary-700 text-white font-semibold dark:bg-primary-500 dark:text-[#111313]',
      inactiveLink: 'rounded-lg text-ink-muted hover:bg-surface-elevated/70 hover:text-ink',
      portalTag: 'Doctor Portal',
      topbar: 'border-b border-line/70 bg-surface-elevated/95',
      contentWidth: 'max-w-6xl mx-auto w-full',
    },
    admin: {
      rail: 'w-60 border-r border-line bg-[#161617] text-[#F5F5F7] dark:bg-[#0D0D0E]',
      brandWrap: 'border-b border-white/10',
      brandText: 'text-white',
      activeLink: 'rounded-lg bg-white/15 text-white font-semibold',
      inactiveLink: 'rounded-lg text-[#A1A1A6] hover:bg-white/10 hover:text-white',
      portalTag: 'Admin Portal',
      topbar: 'border-b border-line/70 bg-surface-elevated/95',
      contentWidth: 'max-w-7xl mx-auto w-full',
    },
  }[role];

  const handleLogout = async () => {
    await logout();
    toast.info('Logged out');
    navigate('/login');
  };

  const handleResendVerification = async () => {
    setResending(true);
    try {
      await authApi.resendVerification();
      toast.success('Verification email sent', 'Check your inbox (or server dev logs).');
    } catch (err) {
      toast.error('Failed to send verification', err.response?.data?.message || err.message);
    } finally {
      setResending(false);
    }
  };

  return (
    <div className="flex min-h-dvh bg-surface text-ink">
      <a href="#dashboard-main" className="skip-link">
        Skip to main content
      </a>

      {/* Desktop Sidebar */}
      <aside
        className={`hidden shrink-0 flex-col pl-[env(safe-area-inset-left,0px)] lg:flex no-print ${roleTheme.rail}`}
      >
        <div className="flex h-14 items-center px-5">
          <Link
            to="/"
            className={`flex items-center font-display text-lg font-bold ${roleTheme.brandText}`}
          >
            <BrandMark inverse={role === 'admin'} className="text-lg" />
          </Link>
        </div>
        <nav aria-label="Dashboard navigation" className="flex-1 space-y-1 px-3 py-3">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-3 py-2.5 text-sm transition-colors ${
                    isActive ? roleTheme.activeLink : roleTheme.inactiveLink
                  }`
                }
              >
                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>
      </aside>

      {/* Mobile slide-over sidebar */}
      {sidebarOpen ? (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/55"
            onClick={() => setSidebarOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative z-10 flex w-[min(17rem,84vw)] flex-col overflow-y-auto overscroll-contain border-r border-line bg-surface-elevated p-4 pt-[max(1rem,env(safe-area-inset-top,0px))] pb-[max(1rem,env(safe-area-inset-bottom,0px))] pl-[max(1rem,env(safe-area-inset-left,0px))]">
            <div className="flex items-center justify-between border-b border-line pb-4">
              <span className="flex items-center font-display font-bold">
                <BrandMark className="text-lg" />
              </span>
              <button
                type="button"
                aria-label="Close sidebar"
                onClick={() => setSidebarOpen(false)}
                className="rounded-md p-1.5 text-ink-muted hover:bg-surface-muted hover:text-ink"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <nav aria-label="Mobile dashboard navigation" className="mt-4 space-y-1">
              {navItems.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    onClick={() => setSidebarOpen(false)}
                    className={({ isActive }) =>
                      `flex items-center gap-3 rounded-md px-3 py-2.5 text-sm font-medium ${
                        isActive
                          ? 'bg-primary-50 text-primary-800 font-semibold dark:bg-primary-900/40 dark:text-primary-300'
                          : 'text-ink-muted hover:bg-surface-muted hover:text-ink'
                      }`
                    }
                  >
                    <Icon className="h-4 w-4" aria-hidden="true" />
                    <span>{item.label}</span>
                  </NavLink>
                );
              })}
            </nav>
          </aside>
        </div>
      ) : null}

      <div className="flex flex-1 flex-col min-w-0">
        {/* Topbar */}
        <header
          className={`sticky top-0 z-30 flex min-h-[3.5rem] items-center justify-between gap-2 px-3 pt-[env(safe-area-inset-top,0px)] sm:px-6 no-print ${roleTheme.topbar}`}
        >
          <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open menu"
              className="inline-flex min-h-[36px] min-w-[36px] shrink-0 items-center justify-center rounded-full text-ink hover:bg-surface-muted lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
            <span className="hidden truncate text-xs font-semibold text-ink-muted sm:inline">
              {roleTheme.portalTag}
            </span>
          </div>

          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            <LanguageSwitcher />
            <ThemeToggle />
            <NotificationBell
              to={user?.role === 'doctor' ? '/doctor/appointments' : '/patient/appointments'}
            />
            <DropdownMenu.Root>
              <DropdownMenu.Trigger asChild>
                <button
                  type="button"
                  className="flex min-h-[38px] items-center gap-2 rounded-md border border-line bg-surface-elevated px-3 py-1.5 text-sm font-medium text-ink hover:bg-surface-muted transition-colors"
                >
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-primary-700 text-xs font-bold text-white dark:bg-primary-500 dark:text-[#111313]">
                    {user?.name?.[0]?.toUpperCase() || 'U'}
                  </span>
                  <span className="hidden sm:inline max-w-[140px] truncate">{user?.name}</span>
                </button>
              </DropdownMenu.Trigger>
              <DropdownMenu.Portal>
                <DropdownMenu.Content
                  align="end"
                  className="z-50 mt-2 w-56 rounded-lg border border-line bg-surface-elevated p-1.5 shadow-elevated"
                >
                  <div className="border-b border-line px-3 py-2 text-xs text-ink-muted">
                    <p className="font-semibold text-ink truncate">{user?.name}</p>
                    <p className="truncate">{user?.email}</p>
                  </div>
                  <div className="space-y-1.5 border-b border-line p-2 text-xs text-ink">
                    <label className="flex cursor-pointer items-center justify-between gap-2 px-1 py-1">
                      <span>{t('patient.largeText')}</span>
                      <input
                        type="checkbox"
                        checked={largeText}
                        onChange={(e) => setLargeText(e.target.checked)}
                      />
                    </label>
                    <label className="flex cursor-pointer items-center justify-between gap-2 px-1 py-1">
                      <span>{t('patient.lowBandwidth')}</span>
                      <input
                        type="checkbox"
                        checked={lowBandwidth}
                        onChange={(e) => setLowBandwidth(e.target.checked)}
                      />
                    </label>
                  </div>
                  <DropdownMenu.Item
                    onSelect={handleLogout}
                    className="mt-1 flex cursor-pointer items-center gap-2 rounded-md px-3 py-2 text-sm text-rose-700 outline-none hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-950/40"
                  >
                    <LogOut className="h-4 w-4" aria-hidden="true" />
                    <span>{t('nav.logout')}</span>
                  </DropdownMenu.Item>
                </DropdownMenu.Content>
              </DropdownMenu.Portal>
            </DropdownMenu.Root>
          </div>
        </header>

        {user && !user.emailVerified ? (
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-signal-100 bg-signal-50 px-4 py-2.5 text-sm text-signal-800 dark:border-signal-700 dark:bg-signal-800/30 dark:text-amber-200 no-print">
            <span>
              Please verify your email address to unlock uploads and consultation booking.
            </span>
            <Button
              variant="outline"
              size="sm"
              loading={resending}
              onClick={handleResendVerification}
            >
              Resend verification email
            </Button>
          </div>
        ) : null}

        <main
          id="dashboard-main"
          tabIndex={-1}
          className="flex-1 p-3.5 pb-[calc(5.5rem+env(safe-area-inset-bottom,0px))] sm:p-6 lg:p-8 lg:pb-8 outline-none"
        >
          <div className={roleTheme.contentWidth}>
            <Suspense fallback={<div className="p-6 text-sm text-ink-muted">Loading...</div>}>
              <Outlet />
            </Suspense>
          </div>
        </main>
      </div>

      {/* Mobile Bottom Navigation */}
      <nav
        aria-label="Mobile bottom navigation"
        className="fixed bottom-0 left-0 right-0 z-30 flex items-center justify-around border-t border-line bg-surface-elevated px-[max(0.25rem,env(safe-area-inset-left,0px))] pr-[max(0.25rem,env(safe-area-inset-right,0px))] pt-1.5 pb-[max(0.375rem,env(safe-area-inset-bottom,0px))] lg:hidden no-print"
      >
        {mobileNavItems.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                `flex min-h-[44px] min-w-0 flex-1 flex-col items-center justify-center gap-0.5 px-1 py-1 text-[11px] sm:text-xs font-medium transition-colors ${
                  isActive ? 'text-primary-700 dark:text-primary-400' : 'text-ink-muted'
                }`
              }
            >
              <Icon className="h-5 w-5 shrink-0" aria-hidden="true" />
              <span className="max-w-full truncate">{item.mobileLabel || item.label}</span>
            </NavLink>
          );
        })}
      </nav>
    </div>
  );
}

export default DashboardLayout;
