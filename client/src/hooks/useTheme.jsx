import { createContext, useContext, useEffect, useMemo, useState } from 'react';

export const PALETTES = {
  emerald: { name: 'Emerald', accent: '#35A875', accent2: '#C8A96B', accent3: '#E0C995' },
  jade: { name: 'Jade', accent: '#176B46', accent2: '#35A875', accent3: '#C8A96B' },
  champagne: { name: 'Champagne', accent: '#C8A96B', accent2: '#35A875', accent3: '#E0C995' },
};

const ThemeContext = createContext(null);

function readPreference(key, fallback) {
  try {
    return localStorage.getItem(key) || fallback;
  } catch {
    return fallback;
  }
}

export function ThemeProvider({ children }) {
  const [theme, setThemeState] = useState(() => {
    const saved = readPreference('studyroom.theme', 'dark');
    return ['light', 'dark', 'system'].includes(saved) ? saved : 'dark';
  });
  const [accent, setAccentState] = useState(() => {
    const saved = readPreference('studyroom.accent', 'emerald');
    return PALETTES[saved] ? saved : 'emerald';
  });
  const [systemDark, setSystemDark] = useState(() => window.matchMedia('(prefers-color-scheme: dark)').matches);
  const resolvedTheme = theme === 'system' ? (systemDark ? 'dark' : 'light') : theme;

  useEffect(() => {
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const update = (event) => setSystemDark(event.matches);
    setSystemDark(media.matches);
    media.addEventListener('change', update);
    return () => media.removeEventListener('change', update);
  }, []);

  useEffect(() => {
    document.documentElement.dataset.theme = resolvedTheme;
    document.documentElement.dataset.accent = accent;
    document.documentElement.style.colorScheme = resolvedTheme;
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.content = resolvedTheme === 'dark' ? '#080B09' : '#F4EBDD';
  }, [resolvedTheme, accent]);

  const setTheme = (value) => {
    const next = ['light', 'dark', 'system'].includes(value) ? value : 'dark';
    setThemeState(next);
    try {
      localStorage.setItem('studyroom.theme', next);
    } catch {}
  };

  const setAccent = (value) => {
    if (!PALETTES[value]) return;
    setAccentState(value);
    try {
      localStorage.setItem('studyroom.accent', value);
    } catch {}
  };

  const value = useMemo(() => ({
    theme,
    resolvedTheme,
    accent,
    palettes: PALETTES,
    setTheme,
    setAccent,
    toggleTheme: () => setTheme(resolvedTheme === 'dark' ? 'light' : 'dark'),
  }), [theme, resolvedTheme, accent]);

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  const context = useContext(ThemeContext);
  if (!context) throw new Error('useTheme must be used within ThemeProvider');
  return context;
}
