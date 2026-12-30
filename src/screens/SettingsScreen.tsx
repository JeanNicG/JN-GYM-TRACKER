import type { FC } from 'react';

import { Screen } from '../components/Screen';
import { SettingOptions } from '../components/SettingOptions';
import { SyncSection } from '../components/SyncSection';
import { WEIGHT_UNITS } from '../domain/weightUnit';
import { LANGUAGES, type Language } from '../i18n/translations';
import { useSettings } from '../settings/SettingsContext';
import { THEME_NAMES } from '../theme/themes';

const LANGUAGE_NAMES: Record<Language, string> = { en: 'English', fr: 'Français' };

type SettingsScreenProps = { onDataReplaced: () => void };

export const SettingsScreen: FC<SettingsScreenProps> = ({ onDataReplaced }) => {
  const { language, themeName, translations, updateSetting, weightUnit } = useSettings();
  return (
    <Screen title={translations.settings}>
      <SettingOptions
        title={translations.language}
        options={LANGUAGES}
        selectedOption={language}
        getLabel={(option) => LANGUAGE_NAMES[option]}
        onSelect={(option) => updateSetting('language', option)}
      />
      <SettingOptions
        title={translations.theme}
        options={THEME_NAMES}
        selectedOption={themeName}
        getLabel={(option) => translations[option]}
        onSelect={(option) => updateSetting('themeName', option)}
      />
      <SettingOptions
        title={translations.defaultWeightUnit}
        options={WEIGHT_UNITS}
        selectedOption={weightUnit}
        getLabel={(option) => option}
        onSelect={(option) => updateSetting('weightUnit', option)}
      />
      <SyncSection onDataReplaced={onDataReplaced} />
    </Screen>
  );
};
