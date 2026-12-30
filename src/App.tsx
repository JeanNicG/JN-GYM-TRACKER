import { SQLiteProvider } from 'expo-sqlite';
import { StatusBar } from 'expo-status-bar';
import { useFonts } from 'expo-font';
import { useCallback, useState, type FC } from 'react';
import { Keyboard, KeyboardAvoidingView, Platform, StyleSheet, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';

import FamiljenGroteskBold from '../assets/fonts/FamiljenGrotesk-Bold.ttf';
import FamiljenGroteskRegular from '../assets/fonts/FamiljenGrotesk-Regular.ttf';
import { ErrorBoundary } from './components/ErrorBoundary';
import { TabBar, TABS, type Tab } from './components/TabBar';
import { DATABASE_NAME, initializeDatabase } from './database/schema';
import { useBackAction } from './hooks/useBackAction';
import { CalendarScreen } from './screens/CalendarScreen';
import { ProgramsScreen } from './screens/ProgramsScreen';
import { ProgressScreen } from './screens/ProgressScreen';
import { SettingsScreen } from './screens/SettingsScreen';
import { WorkoutScreen } from './screens/WorkoutScreen';
import { SettingsProvider, useSettings } from './settings/SettingsContext';
import { FONT_FAMILY } from './theme/layout';

// useDatabaseQuery relies on change events to refresh the screens.
const DATABASE_OPTIONS = { enableChangeListener: true };

const FONTS = {
  [FONT_FAMILY.regular]: FamiljenGroteskRegular,
  [FONT_FAMILY.bold]: FamiljenGroteskBold,
};

type TabScreenProps = { isVisible: boolean; onDataReplaced: () => void };

const SCREENS: Record<Tab, FC<TabScreenProps>> = {
  workout: WorkoutScreen,
  programs: ProgramsScreen,
  calendar: CalendarScreen,
  progress: ProgressScreen,
  settings: SettingsScreen,
};

export const App: FC = () => {
  const [areFontsLoaded, fontError] = useFonts(FONTS);
  // The app stays usable with the system font if ours cannot be loaded.
  if (!areFontsLoaded && !fontError) {
    return null;
  }

  return (
    <SafeAreaProvider>
      <SettingsProvider>
        <ErrorBoundary>
          <SQLiteProvider
            databaseName={DATABASE_NAME}
            options={DATABASE_OPTIONS}
            onInit={initializeDatabase}
          >
            <TabbedScreens />
          </SQLiteProvider>
        </ErrorBoundary>
      </SettingsProvider>
    </SafeAreaProvider>
  );
};

const TabbedScreens: FC = () => {
  const { theme } = useSettings();
  const [activeTab, setActiveTab] = useState<Tab>('workout');
  const [dataRevision, setDataRevision] = useState(0);

  const changeTab = (tab: Tab) => {
    Keyboard.dismiss();
    setActiveTab(tab);
  };

  const showWorkout = useCallback(() => setActiveTab('workout'), []);
  useBackAction(activeTab !== 'workout', showWorkout);

  return (
    <SafeAreaView style={[styles.app, { backgroundColor: theme.background }]}>
      <StatusBar style={theme.colorScheme === 'dark' ? 'light' : 'dark'} />
      {/* On iOS each screen makes room for the keyboard itself, in Screen. */}
      <KeyboardAvoidingView
        behavior="padding"
        enabled={Platform.OS === 'android'}
        style={styles.app}
      >
        {/* Hidden screens stay mounted so a half-typed set survives a tab change. */}
        {TABS.map((tab) => {
          const TabScreen = SCREENS[tab];
          const isVisible = tab === activeTab;
          return (
            <View key={tab} style={isVisible ? styles.app : styles.hidden}>
              <TabScreen
                // Synced data reuses row ids, so an open edit could otherwise change another row.
                key={tab === 'settings' ? tab : dataRevision}
                isVisible={isVisible}
                onDataReplaced={() => setDataRevision((revision) => revision + 1)}
              />
            </View>
          );
        })}
      </KeyboardAvoidingView>
      <TabBar activeTab={activeTab} onTabChange={changeTab} />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  app: { flex: 1 },
  hidden: { display: 'none' },
});
