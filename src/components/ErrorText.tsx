import type { FC, PropsWithChildren } from 'react';

import { AppText } from './AppText';

export const ErrorText: FC<PropsWithChildren> = ({ children }) => {
  return (
    <AppText bold accessibilityRole="alert" accessibilityLiveRegion="polite">
      {children}
    </AppText>
  );
};
