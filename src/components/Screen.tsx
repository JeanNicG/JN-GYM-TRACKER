import type { FC, PropsWithChildren } from 'react';
import { ScrollView, StyleSheet } from 'react-native';

import { SPACING } from '../theme/layout';
import { AppText } from './AppText';

type ScreenProps = PropsWithChildren<{ title?: string }>;

export const Screen: FC<ScreenProps> = ({ title, children }) => {
  return (
    <ScrollView
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
      automaticallyAdjustKeyboardInsets
    >
      {title !== undefined && (
        <AppText size="title" bold accessibilityRole="header">
          {title}
        </AppText>
      )}
      {children}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  content: { padding: SPACING.lg, paddingTop: SPACING.sm, gap: SPACING.xl },
});
