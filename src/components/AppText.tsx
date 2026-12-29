import type { FC } from 'react';
import { Text, type TextProps } from 'react-native';

import { useSettings } from '../settings/SettingsContext';
import { FONT_FAMILY, FONT_SIZE } from '../theme/layout';

type AppTextProps = TextProps & {
  size?: keyof typeof FONT_SIZE;
  color?: 'text' | 'mutedText' | 'accent' | 'onAccent';
  bold?: boolean;
};

export const AppText: FC<AppTextProps> = ({
  size = 'body',
  color = 'text',
  bold = false,
  style,
  ...textProps
}) => {
  const { theme } = useSettings();
  return (
    <Text
      style={[
        {
          fontSize: FONT_SIZE[size],
          color: theme[color],
          fontFamily: bold ? FONT_FAMILY.bold : FONT_FAMILY.regular,
          fontVariant: ['tabular-nums'],
        },
        style,
      ]}
      {...textProps}
    />
  );
};
