import { useEffect } from 'react';
import { Globe } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { authApi } from '@/api/auth.api';
import { useAuth } from '@/context/AuthContext';

const LANGUAGES = [
  { code: 'en', fullName: 'English' },
  { code: 'hi', fullName: 'हिन्दी' },
  { code: 'pa', fullName: 'ਪੰਜਾਬੀ' },
];

export function LanguageSwitcher({ onLanguageChange }) {
  const { i18n } = useTranslation();
  const { isAuthenticated } = useAuth();
  const current = (i18n.resolvedLanguage || i18n.language || 'en').slice(0, 2);

  useEffect(() => {
    document.documentElement.lang = current;
  }, [current]);

  const handleChange = (e) => {
    const nextLang = e.target.value;
    i18n.changeLanguage(nextLang);
    document.documentElement.lang = nextLang;
    if (isAuthenticated && authApi.updateLanguage) {
      authApi.updateLanguage(nextLang).catch(() => {});
    }
    if (onLanguageChange) onLanguageChange(nextLang);
  };

  return (
    <div className="inline-flex min-h-[38px] items-center gap-1 rounded-md border border-line bg-surface-elevated px-2 sm:gap-1.5 sm:px-2.5 text-sm">
      <Globe className="h-4 w-4 shrink-0 text-ink-muted" aria-hidden="true" />
      <label htmlFor="language-select" className="sr-only">
        Select language
      </label>
      <select
        id="language-select"
        value={current}
        onChange={handleChange}
        className="min-h-[36px] cursor-pointer bg-transparent py-1 pr-0.5 text-sm sm:text-xs font-medium text-ink outline-none"
      >
        {LANGUAGES.map((lang) => (
          <option key={lang.code} value={lang.code} className="bg-surface-elevated text-ink">
            {lang.fullName}
          </option>
        ))}
      </select>
    </div>
  );
}

export default LanguageSwitcher;
