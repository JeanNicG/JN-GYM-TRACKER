import { Component, type FC, type PropsWithChildren } from 'react';
import { StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useSettings } from '../settings/SettingsContext';
import { SPACING } from '../theme/layout';
import { AppText } from './AppText';
import { PrimaryButton } from './PrimaryButton';

/** Catches database errors, which useDatabaseQuery throws. Trying again reopens the database. */
export class ErrorBoundary extends Component<PropsWithChildren, { hasFailed: boolean }> {
  state = { hasFailed: false };

  static getDerivedStateFromError() {
    return { hasFailed: true };
  }

  render() {
    return this.state.hasFailed ? (
      <ErrorScreen onRetry={() => this.setState({ hasFailed: false })} />
    ) : (
      this.props.children
    );
  }
}

type ErrorScreenProps = { onRetry: () => void };

const ErrorScreen: FC<ErrorScreenProps> = ({ onRetry }) => {
  const { theme, translations } = useSettings();
  return (
    <SafeAreaView style={[styles.screen, { backgroundColor: theme.background }]}>
      <AppText size="heading" bold accessibilityRole="alert">
        {translations.loadFailed}
      </AppText>
      <PrimaryButton label={translations.retry} onPress={onRetry} />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  screen: { flex: 1, justifyContent: 'center', gap: SPACING.xl, padding: SPACING.lg },
});
