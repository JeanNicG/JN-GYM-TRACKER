import { createContext, useContext, useState, type FC, type PropsWithChildren } from 'react';
import { Appearance } from 'react-native';

import { TRANSLATIONS, type Translations } from '../i18n/translations';
import { THEMES, type Theme } from '../theme/themes';
import { loadSettings, saveSetting, type Settings } from './settingsStorage';

type SettingsContextValue = Settings & {
  theme: Theme;
  translations: Translations;
  updateSetting: <Key extends keyof Settings>(key: Key, value: Settings[Key]) => void;
};

const SettingsContext = createContext<SettingsContextValue | null>(null);

const loadAndApplySettings = (): Settings => {
  const settings = loadSettings();
  Appearance.setColorScheme(THEMES[settings.themeName].colorScheme);
  return settings;
};

export const SettingsProvider: FC<PropsWithChildren> = ({ children }) => {
  const [settings, setSettings] = useState(loadAndApplySettings);

  const updateSetting: SettingsContextValue['updateSetting'] = (key, value) => {
    saveSetting(key, value);
    setSettings(loadAndApplySettings());
  };

  return (
    <SettingsContext
      value={{
        ...settings,
        theme: THEMES[settings.themeName],
        translations: TRANSLATIONS[settings.language],
        updateSetting,
      }}
    >
      {children}
    </SettingsContext>
  );
};

export const useSettings = (): SettingsContextValue => {
  const settings = useContext(SettingsContext);
  if (!settings) {
    throw new Error('useSettings must be used inside SettingsProvider');
  }
  return settings;
};
