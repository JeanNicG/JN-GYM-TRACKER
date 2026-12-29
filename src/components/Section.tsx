import type { FC, PropsWithChildren } from 'react';
import { StyleSheet, View } from 'react-native';

import { SPACING } from '../theme/layout';
import { AppText } from './AppText';

type SectionProps = PropsWithChildren<{ title?: string }>;

export const Section: FC<SectionProps> = ({ title, children }) => {
  return (
    <View style={styles.section}>
      {title !== undefined && (
        <AppText size="heading" bold accessibilityRole="header">
          {title}
        </AppText>
      )}
      {children}
    </View>
  );
};

const styles = StyleSheet.create({ section: { gap: SPACING.md } });
