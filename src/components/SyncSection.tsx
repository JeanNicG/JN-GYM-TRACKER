import { useSQLiteContext } from 'expo-sqlite';
import { useState, type FC } from 'react';
import { Alert, Keyboard } from 'react-native';

import type { Translations } from '../i18n/translations';
import { forgetDraftIds } from '../settings/draftStorage';
import { useSettings } from '../settings/SettingsContext';
import { loadSync, saveSync } from '../settings/syncStorage';
import { syncData, type KeptCopy, type SyncResult } from '../sync/syncData';
import { normalizeUrl, parseSyncLink } from '../sync/syncLink';
import { ErrorText } from './ErrorText';
import { LabeledInput } from './LabeledInput';
import { PrimaryButton } from './PrimaryButton';
import { Section } from './Section';

type SyncMessage = Exclude<SyncResult['status'], 'conflict'> | 'failed';

const SYNC_MESSAGES = {
  upToDate: 'syncUpToDate',
  sent: 'syncSent',
  received: 'syncReceived',
  wrongToken: 'syncWrongToken',
  appOutdated: 'syncAppOutdated',
  failed: 'syncFailed',
} as const satisfies Record<SyncMessage, keyof Translations>;

type SyncSectionProps = { onDataReplaced: () => void };

export const SyncSection: FC<SyncSectionProps> = ({ onDataReplaced }) => {
  const database = useSQLiteContext();
  const { translations } = useSettings();
  const [initialSync] = useState(loadSync);
  const [url, setUrl] = useState(initialSync.url);
  const [token, setToken] = useState(initialSync.token);
  const [isSyncing, setIsSyncing] = useState(false);
  const [message, setMessage] = useState<SyncMessage>();
  const connection = { url: normalizeUrl(url), token: token.trim() };

  /** The link given by the server's setup holds both: https://address/#token */
  const changeAddress = (text: string) => {
    const { url: address, token: linkToken } = parseSyncLink(text);
    setUrl(address);
    if (linkToken !== undefined) {
      setToken(linkToken);
    }
  };

  const runSync = async (keptCopy?: KeptCopy): Promise<SyncResult['status']> => {
    const stored = loadSync();
    // Another server has its own history.
    const lastSyncedText = stored.url === connection.url ? stored.lastSyncedText : undefined;
    const result = await syncData({ database, connection, lastSyncedText, keptCopy });
    if (result.status === 'received') {
      // Must come first: the screens reload the draft as soon as the data is replaced.
      forgetDraftIds();
      onDataReplaced();
    }
    if ('syncedText' in result) {
      saveSync({ ...connection, lastSyncedText: result.syncedText });
    }
    return result.status;
  };

  const askWhichCopyToKeep = () =>
    Alert.alert(translations.syncConflictTitle, translations.syncConflictMessage, [
      { text: translations.cancel, style: 'cancel' },
      { text: translations.keepServer, onPress: () => void sync('server') },
      { text: translations.keepPhone, onPress: () => void sync('phone') },
    ]);

  const sync = async (keptCopy?: KeptCopy) => {
    Keyboard.dismiss();
    setIsSyncing(true);
    setMessage(undefined);
    try {
      const status = await runSync(keptCopy);
      if (status === 'conflict') {
        askWhichCopyToKeep();
      } else {
        setMessage(status);
      }
    } catch {
      setMessage('failed');
    } finally {
      setIsSyncing(false);
    }
  };

  return (
    <Section title={translations.sync}>
      <LabeledInput
        label={translations.serverAddress}
        placeholder="https://gym.example.com"
        autoCapitalize="none"
        keyboardType="url"
        editable={!isSyncing}
        value={url}
        onChangeText={changeAddress}
      />
      <LabeledInput
        label={translations.serverToken}
        autoCapitalize="none"
        secureTextEntry
        editable={!isSyncing}
        value={token}
        onChangeText={setToken}
      />
      <PrimaryButton
        label={isSyncing ? translations.syncing : translations.syncNow}
        disabled={isSyncing || connection.url === '' || connection.token === ''}
        onPress={() => void sync()}
      />
      {message !== undefined && <ErrorText>{translations[SYNC_MESSAGES[message]]}</ErrorText>}
    </Section>
  );
};
