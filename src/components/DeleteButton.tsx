import type { FC } from 'react';

import { useSettings } from '../settings/SettingsContext';
import { IconButton } from './IconButton';

type DeleteButtonProps = { itemLabel: string; onPress: () => void };

export const DeleteButton: FC<DeleteButtonProps> = ({ itemLabel, onPress }) => {
  const { translations } = useSettings();
  return (
    <IconButton
      isMuted
      icon="delete"
      label={`${translations.delete}${translations.labelSeparator}${itemLabel}`}
      onPress={onPress}
    />
  );
};
