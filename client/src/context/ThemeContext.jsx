import { createContext, useContext, useEffect, useState } from 'react';

const ThemeContext = createContext(null);

export function ThemeProvider({ children }) {
  const [theme, setThemeState] = useState(() => {
    try {
      const saved = localStorage.getItem('sehatsetu-theme');
      if (saved === 'light' || saved === 'dark') return saved;
      return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    } catch {
      return 'light';
    }
  });

  const [lowBandwidth, setLowBandwidth] = useState(() => {
    try {
      return localStorage.getItem('sehatsetu-low-bandwidth') === 'true';
    } catch {
      return false;
    }
  });

  const [largeText, setLargeText] = useState(() => {
    try {
      return localStorage.getItem('sehatsetu-large-text') === 'true';
    } catch {
      return false;
    }
  });

  useEffect(() => {
    const root = document.documentElement;
    root.classList.remove('light', 'dark');
    root.classList.add(theme);
    root.style.colorScheme = theme;
    const color = theme === 'dark' ? '#000000' : '#ffffff';
    document.querySelectorAll('meta[name="theme-color"]').forEach((meta) => {
      meta.setAttribute('content', color);
    });
    try {
      localStorage.setItem('sehatsetu-theme', theme);
    } catch {
      // ignore storage errors
    }
  }, [theme]);

  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('low-bandwidth', lowBandwidth);
    try {
      localStorage.setItem('sehatsetu-low-bandwidth', String(lowBandwidth));
    } catch {
      // ignore
    }
  }, [lowBandwidth]);

  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('large-text', largeText);
    try {
      localStorage.setItem('sehatsetu-large-text', String(largeText));
    } catch {
      // ignore
    }
  }, [largeText]);

  useEffect(() => {
    const media = window.matchMedia?.('(prefers-color-scheme: dark)');
    if (!media?.addEventListener) return undefined;
    const handler = (e) => {
      try {
        if (!localStorage.getItem('sehatsetu-theme')) {
          setThemeState(e.matches ? 'dark' : 'light');
        }
      } catch {
        // ignore
      }
    };
    media.addEventListener('change', handler);
    return () => media.removeEventListener('change', handler);
  }, []);

  const toggleTheme = () => setThemeState((prev) => (prev === 'dark' ? 'light' : 'dark'));

  return (
    <ThemeContext.Provider
      value={{
        theme,
        setTheme: setThemeState,
        toggleTheme,
        lowBandwidth,
        setLowBandwidth,
        largeText,
        setLargeText,
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useTheme must be used within ThemeProvider');
  return ctx;
}
