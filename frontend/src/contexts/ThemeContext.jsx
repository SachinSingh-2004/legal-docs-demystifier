import React, { createContext, useContext, useState, useEffect } from 'react';

const ThemeContext = createContext(null);

export const ThemeProvider = ({ children }) => {
  const [theme, setTheme] = useState(() => {
    return localStorage.getItem('theme') || 'light';
  });

  useEffect(() => {
    const root = window.document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
      // Set CSS Variables for dark mode (Obsidian-Teal palette)
      root.style.setProperty('--bg', '#061413');
      root.style.setProperty('--surface', '#0c201f');
      root.style.setProperty('--surface-2', '#132e2c');
      root.style.setProperty('--border', '#1d403d');
      root.style.setProperty('--border-strong', '#2b5854');
      root.style.setProperty('--text-primary', '#f0fdfa');
      root.style.setProperty('--text-secondary', '#a7d7d0');
      root.style.setProperty('--text-muted', '#639b93');
    } else {
      root.classList.remove('dark');
      // Reset to light mode values
      root.style.removeProperty('--bg');
      root.style.removeProperty('--surface');
      root.style.removeProperty('--surface-2');
      root.style.removeProperty('--border');
      root.style.removeProperty('--border-strong');
      root.style.removeProperty('--text-primary');
      root.style.removeProperty('--text-secondary');
      root.style.removeProperty('--text-muted');
    }
    localStorage.setItem('theme', theme);
  }, [theme]);

  const toggleTheme = () => {
    setTheme(prev => (prev === 'light' ? 'dark' : 'light'));
  };

  return (
    <ThemeContext.Provider value={{ theme, toggleTheme }}>
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = () => {
  const context = useContext(ThemeContext);
  if (!context) throw new Error('useTheme must be used inside ThemeProvider');
  return context;
};
