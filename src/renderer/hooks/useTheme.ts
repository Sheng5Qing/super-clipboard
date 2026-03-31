import { useState, useEffect } from 'react';

export type ThemeId = 'nord-light' | 'mocha';

interface ThemeColors {
  bg: string; sidebar: string; surface: string; surface2: string;
  snow: string; muted: string; grey: string;
  frost: string; frost2: string;
  green: string; amber: string; blue: string; purple: string; red: string; orange: string;
}

const THEMES: Record<ThemeId, { label: string; colors: ThemeColors }> = {
  'nord-light': {
    label: 'Nord Light',
    colors: {
      bg: '#ECEFF4', sidebar: '#E5E9F0', surface: '#D8DEE9', surface2: '#C8CED8',
      snow: '#2E3440', muted: '#3B4252', grey: '#7B88A1',
      frost: '#5E81AC', frost2: '#4C6C8C',
      green: '#78A55A', amber: '#C08B30', blue: '#5E81AC', purple: '#9A6D8A', red: '#BF616A', orange: '#D08770',
    },
  },
  'mocha': {
    label: 'Catppuccin',
    colors: {
      bg: '#1E1E2E', sidebar: '#181825', surface: '#313244', surface2: '#45475A',
      snow: '#CDD6F4', muted: '#BAC2DE', grey: '#585B70',
      frost: '#89B4FA', frost2: '#74C7EC',
      green: '#A6E3A1', amber: '#F9E2AF', blue: '#89B4FA', purple: '#CBA6F7', red: '#F38BA8', orange: '#FAB387',
    },
  },
};

export const THEME_LIST = Object.entries(THEMES).map(([id, t]) => ({ id: id as ThemeId, label: t.label }));

function applyTheme(colors: ThemeColors) {
  const root = document.documentElement;
  for (const [key, value] of Object.entries(colors)) {
    root.style.setProperty(`--color-nord-${key}`, value);
  }
}

export function useTheme() {
  const [themeId, setThemeId] = useState<ThemeId>(() => {
    const saved = localStorage.getItem('superclip-theme') as ThemeId;
    return (saved && saved in THEMES) ? saved : 'nord-light';
  });

  useEffect(() => {
    applyTheme(THEMES[themeId].colors);
    localStorage.setItem('superclip-theme', themeId);
  }, [themeId]);

  return { themeId, setThemeId, themes: THEME_LIST };
}
