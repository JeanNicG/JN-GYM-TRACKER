export const THEME_NAMES = ['light', 'dark', 'everforest'] as const;
export type ThemeName = (typeof THEME_NAMES)[number];

export type Theme = {
  /** Applied to native UI such as the system bars. */
  colorScheme: 'light' | 'dark';
  background: string;
  surface: string;
  border: string;
  text: string;
  mutedText: string;
  accent: string;
  onAccent: string;
};

export const THEMES: Record<ThemeName, Theme> = {
  light: {
    colorScheme: 'light',
    background: '#e6ebdf',
    surface: '#d5ddcc',
    border: '#aab6a3',
    text: '#232a2e',
    mutedText: '#505c57',
    accent: '#3f5f1c',
    onAccent: '#f4f7ee',
  },
  dark: {
    colorScheme: 'dark',
    background: '#121816',
    surface: '#1e2724',
    border: '#3a4742',
    text: '#e4dcc6',
    mutedText: '#98a69e',
    accent: '#dbbc7f',
    onAccent: '#121816',
  },
  everforest: {
    colorScheme: 'dark',
    background: '#2d353b',
    surface: '#343f44',
    border: '#4f585e',
    text: '#d3c6aa',
    mutedText: '#9da9a0',
    accent: '#a7c080',
    onAccent: '#2d353b',
  },
};
