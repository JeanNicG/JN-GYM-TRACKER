import type { FC, PropsWithChildren } from 'react';
import { StyleSheet, View } from 'react-native';

import { useSettings } from '../settings/SettingsContext';
import { MIN_TOUCH_SIZE, SPACING } from '../theme/layout';

export const ListRow: FC<PropsWithChildren> = ({ children }) => {
  const { theme } = useSettings();
  return <View style={[styles.row, { borderColor: theme.border }]}>{children}</View>;
};

const styles = StyleSheet.create({
  row: {
    minHeight: MIN_TOUCH_SIZE,
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
    borderTopWidth: 1,
  },
});
