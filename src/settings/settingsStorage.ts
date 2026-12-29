import Storage from 'expo-sqlite/kv-store';

import { WEIGHT_UNITS, type WeightUnit } from '../domain/weightUnit';
import { LANGUAGES, type Language } from '../i18n/translations';
import { THEME_NAMES, type ThemeName } from '../theme/themes';

export type Settings = { language: Language; themeName: ThemeName; weightUnit: WeightUnit };

const getDeviceLanguage = (): Language =>
  Intl.DateTimeFormat().resolvedOptions().locale.startsWith('fr') ? 'fr' : 'en';

const readOption = <Option extends string>(
  key: keyof Settings,
  options: readonly Option[],
  defaultOption: Option,
): Option => {
  const storedValue = Storage.getItemSync(key);
  return options.find((option) => option === storedValue) ?? defaultOption;
};

// Synchronous so the first frame already has the right theme and language.
export const loadSettings = (): Settings => ({
  language: readOption('language', LANGUAGES, getDeviceLanguage()),
  themeName: readOption('themeName', THEME_NAMES, 'everforest'),
  weightUnit: readOption('weightUnit', WEIGHT_UNITS, 'kg'),
});

export const saveSetting = <Key extends keyof Settings>(key: Key, value: Settings[Key]): void => {
  Storage.setItemSync(key, value);
};
