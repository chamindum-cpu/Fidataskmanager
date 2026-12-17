import { createContext, useContext, useEffect, useState } from 'react';
import { apiClient } from '../api/axiosClient';

const ThemeContext = createContext(null);

export function ThemeProvider({ children }) {
  const [theme, setThemeState] = useState(() => localStorage.getItem('fida_theme') || 'light');

  useEffect(() => {
    document.body.classList.toggle('dark-mode', theme === 'dark');
    localStorage.setItem('fida_theme', theme);
  }, [theme]);

  const setTheme = async (nextTheme, persistToServer = false) => {
    const normalized = nextTheme === 'dark' ? 'dark' : 'light';
    setThemeState(normalized);
    if (persistToServer) {
      try {
        await apiClient.put('/auth/theme', { theme: normalized });
      } catch {
        // Ignore if unauthenticated
      }
    }
  };

  const toggleTheme = () => setTheme(theme === 'dark' ? 'light' : 'dark', true);

  return (
    <ThemeContext.Provider value={{ theme, isDark: theme === 'dark', setTheme, toggleTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}

export const useTheme = () => useContext(ThemeContext);
