import type { FC } from 'react';
import { Pressable, StyleSheet } from 'react-native';

import { useSettings } from '../settings/SettingsContext';
import { MIN_TOUCH_SIZE, PRESSED_STYLE } from '../theme/layout';
import { Icon, type IconName } from './Icon';

type IconButtonProps = { icon: IconName; label: string; isMuted?: boolean; onPress: () => void };

export const IconButton: FC<IconButtonProps> = ({ icon, label, isMuted = false, onPress }) => {
  const { theme } = useSettings();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={({ pressed }) => [styles.button, pressed && PRESSED_STYLE]}
    >
      <Icon name={icon} color={isMuted ? theme.mutedText : theme.text} />
    </Pressable>
  );
};

const styles = StyleSheet.create({
  button: {
    width: MIN_TOUCH_SIZE,
    height: MIN_TOUCH_SIZE,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
