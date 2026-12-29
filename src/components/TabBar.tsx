import type { FC } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { useSettings } from '../settings/SettingsContext';
import { MIN_TOUCH_SIZE, PRESSED_STYLE, SPACING } from '../theme/layout';
import { AppText } from './AppText';
import { Icon } from './Icon';

export const TABS = ['workout', 'programs', 'calendar', 'progress', 'settings'] as const;
export type Tab = (typeof TABS)[number];

type TabBarProps = { activeTab: Tab; onTabChange: (tab: Tab) => void };

export const TabBar: FC<TabBarProps> = ({ activeTab, onTabChange }) => {
  const { theme, translations } = useSettings();
  return (
    <View
      accessibilityRole="tablist"
      style={[styles.tabBar, { borderColor: theme.border }]}
    >
      {TABS.map((tab) => {
        const isActive = tab === activeTab;
        return (
          <Pressable
            key={tab}
            accessibilityRole="tab"
            accessibilityState={{ selected: isActive }}
            onPress={() => onTabChange(tab)}
            style={({ pressed }) => [
              styles.tab,
              pressed && PRESSED_STYLE,
            ]}
          >
            <Icon name={tab} color={isActive ? theme.accent : theme.mutedText} />
            <AppText
              size="small"
              color={isActive ? 'accent' : 'mutedText'}
              bold={isActive}
              numberOfLines={1}
              adjustsFontSizeToFit
              maxFontSizeMultiplier={1.3}
              style={styles.label}
            >
              {translations[tab]}
            </AppText>
          </Pressable>
        );
      })}
    </View>
  );
};

const styles = StyleSheet.create({
  // The longest French label has to fit a fifth of a small screen.
  label: { fontSize: 13 },
  tabBar: { flexDirection: 'row', borderTopWidth: 1 },
  tab: {
    flex: 1,
    minHeight: MIN_TOUCH_SIZE,
    alignItems: 'center',
    justifyContent: 'center',
    gap: SPACING.xs,
    paddingVertical: SPACING.sm,
  },
});
