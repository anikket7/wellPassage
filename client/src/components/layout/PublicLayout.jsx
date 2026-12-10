import { Suspense, useState } from 'react';
import { Link, NavLink, Outlet } from 'react-router-dom';
import { Menu, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { APP_NAME, ROLE_HOME_PATH } from '@/lib/constants';
import { useAuth } from '@/context/AuthContext';
import { BrandMark } from '@/components/shared/BrandMark';
import { ThemeToggle } from '@/components/shared/ThemeToggle';
import { LanguageSwitcher } from '@/components/shared/LanguageSwitcher';
import { buttonVariants } from '@/components/ui/Button';

export function Footer() {
  return (
    <footer className="border-t border-line bg-surface-muted text-ink-muted">
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
        {/* Clinical AI Note at Footer Top */}
        <div className="border-b border-line pb-6 text-xs leading-relaxed">
          <p>
            Clinical Scope Notice: {APP_NAME} organizes uploaded medical records into cited
            summaries for review. Clinical diagnoses and prescriptions are issued solely by licensed
            doctors. In a medical emergency, contact local emergency services (108 / 112).
          </p>
        </div>

        <div className="grid gap-8 py-8 sm:grid-cols-2 md:grid-cols-4">
          <div className="sm:col-span-2 md:col-span-2 space-y-3">
            <Link
              to="/"
              className="inline-flex items-center font-display text-lg font-bold text-ink"
            >
              <BrandMark className="text-lg" />
            </Link>
            <p className="max-w-sm text-xs leading-relaxed text-ink-muted">
              Structured medical record vaults, consent-scoped sharing, and remote medical visits in
              English, हिन्दी, and ਪੰਜਾਬੀ.
            </p>
          </div>

          <div>
            <h2 className="text-xs font-semibold text-ink">Care &amp; Practice</h2>
            <ul className="mt-3 space-y-2 text-xs">
              <li>
                <Link to="/specialists" className="hover:text-ink transition-colors">
                  Specialists
                </Link>
              </li>
              <li>
                <Link to="/how-it-works" className="hover:text-ink transition-colors">
                  How It Works
                </Link>
              </li>
              <li>
                <Link to="/pricing" className="hover:text-ink transition-colors">
                  Fees &amp; Refunds
                </Link>
              </li>
              <li>
                <Link to="/register" className="hover:text-ink transition-colors">
                  Register
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h2 className="text-xs font-semibold text-ink">Trust &amp; Policies</h2>
            <ul className="mt-3 space-y-2 text-xs">
              <li>
                <Link to="/about" className="hover:text-ink transition-colors">
                  About
                </Link>
              </li>
              <li>
                <Link to="/faq" className="hover:text-ink transition-colors">
                  FAQ
                </Link>
              </li>
              <li>
                <Link to="/privacy" className="hover:text-ink transition-colors">
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link to="/terms" className="hover:text-ink transition-colors">
                  Terms of Service
                </Link>
              </li>
              <li>
                <Link to="/disclaimer" className="hover:text-ink transition-colors">
                  Medical Disclaimer
                </Link>
              </li>
              <li>
                <Link to="/contact" className="hover:text-ink transition-colors">
                  Contact
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="flex flex-col justify-between gap-2 border-t border-line pt-6 text-xs sm:flex-row">
          <p>
            &copy; {new Date().getFullYear()} {APP_NAME}. All rights reserved.
          </p>
          <p>India &middot; English &middot; हिन्दी &middot; ਪੰਜਾਬੀ</p>
        </div>
      </div>
    </footer>
  );
}

export function PublicLayout() {
  const { t } = useTranslation();
  const { isAuthenticated, user } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);

  const navItems = [
    { to: '/specialists', label: t('nav.specialists') },
    { to: '/how-it-works', label: t('nav.howItWorks') },
    { to: '/pricing', label: t('nav.pricing') },
    { to: '/faq', label: t('nav.faq') },
    { to: '/about', label: t('nav.about') },
    { to: '/contact', label: t('nav.contact') },
  ];

  return (
    <div className="flex min-h-screen flex-col bg-surface text-ink">
      <a href="#main-content" className="skip-link">
        Skip to main content
      </a>

      <header className="sticky top-0 z-40 border-b border-line/70 bg-surface-elevated/95 pt-[env(safe-area-inset-top,0px)]">
        <div className="mx-auto flex h-12 max-w-7xl items-center justify-between gap-2 px-[max(0.75rem,env(safe-area-inset-left,0px))] pr-[max(0.75rem,env(safe-area-inset-right,0px))] sm:gap-4 sm:px-6 lg:px-8">
          <Link to="/" className="flex min-h-[36px] shrink-0 items-center tracking-tight text-ink">
            <BrandMark className="text-base sm:text-[1.0625rem]" />
          </Link>

          <nav aria-label="Primary" className="hidden lg:flex items-center gap-7">
            {navItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  `inline-flex min-h-[36px] items-center text-xs font-medium transition-colors ${
                    isActive ? 'text-ink font-semibold' : 'text-ink-muted hover:text-ink'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>

          <div className="flex items-center gap-2">
            <LanguageSwitcher />
            <ThemeToggle />

            <div className="hidden sm:flex items-center gap-2 pl-1">
              {isAuthenticated && user ? (
                <Link
                  to={ROLE_HOME_PATH[user.role] || '/patient/dashboard'}
                  className={buttonVariants({ size: 'sm', shape: 'pill' })}
                >
                  {t('nav.dashboard')}
                </Link>
              ) : (
                <>
                  <Link
                    to="/login"
                    className={buttonVariants({ variant: 'ghost', size: 'sm', shape: 'pill' })}
                  >
                    {t('nav.login')}
                  </Link>
                  <Link to="/register" className={buttonVariants({ size: 'sm', shape: 'pill' })}>
                    {t('nav.register')}
                  </Link>
                </>
              )}
            </div>

            <button
              type="button"
              onClick={() => setMobileOpen((o) => !o)}
              aria-expanded={mobileOpen}
              aria-label="Toggle navigation menu"
              className="inline-flex min-h-[36px] min-w-[36px] items-center justify-center rounded-full text-ink hover:bg-surface-muted lg:hidden"
            >
              {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {mobileOpen ? (
          <nav
            aria-label="Mobile"
            className="max-h-[calc(100dvh-3.25rem)] overflow-y-auto overscroll-contain border-t border-line bg-surface-elevated px-5 pt-4 pb-[max(1.25rem,env(safe-area-inset-bottom,0px))] lg:hidden"
          >
            <div className="flex flex-col gap-1">
              {navItems.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  onClick={() => setMobileOpen(false)}
                  className={({ isActive }) =>
                    `border-b border-line/50 py-3 text-base font-medium transition-colors ${
                      isActive ? 'text-primary-700 dark:text-primary-400' : 'text-ink'
                    }`
                  }
                >
                  {item.label}
                </NavLink>
              ))}
              <div className="mt-4 flex gap-3">
                {isAuthenticated && user ? (
                  <Link
                    to={ROLE_HOME_PATH[user.role] || '/patient/dashboard'}
                    onClick={() => setMobileOpen(false)}
                    className={buttonVariants({ shape: 'pill', className: 'w-full' })}
                  >
                    {t('nav.dashboard')}
                  </Link>
                ) : (
                  <>
                    <Link
                      to="/login"
                      onClick={() => setMobileOpen(false)}
                      className={buttonVariants({
                        variant: 'outline',
                        shape: 'pill',
                        className: 'flex-1',
                      })}
                    >
                      {t('nav.login')}
                    </Link>
                    <Link
                      to="/register"
                      onClick={() => setMobileOpen(false)}
                      className={buttonVariants({ shape: 'pill', className: 'flex-1' })}
                    >
                      {t('nav.register')}
                    </Link>
                  </>
                )}
              </div>
            </div>
          </nav>
        ) : null}
      </header>

      <main id="main-content" tabIndex={-1} className="flex-1 outline-none">
        <Suspense fallback={<div className="p-8 text-sm text-ink-muted">Loading...</div>}>
          <Outlet />
        </Suspense>
      </main>

      <Footer />
    </div>
  );
}

export default PublicLayout;
