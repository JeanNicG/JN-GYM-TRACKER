import type { FC } from 'react';
import Svg, { Path } from 'react-native-svg';

const ICON_PATHS = {
  workout: 'M3 9v6M6 6v12M18 6v12M21 9v6M6 12h12',
  programs: 'M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01',
  calendar: 'M4 6h16v14H4zM4 10h16M8 3v4M16 3v4',
  progress: 'M4 18l5-6 4 3 7-9',
  settings: 'M4 7h9M17 7h3M4 17h3M11 17h9M15 5v4M9 15v4',
  previous: 'M15 5l-7 7 7 7',
  next: 'M9 5l7 7-7 7',
  delete: 'M6 6l12 12M18 6L6 18',
  edit: 'M4 20l1-5L16 4l4 4L9 19z',
  moveUp: 'M12 19V5M6 11l6-6 6 6',
  plus: 'M12 5v14M5 12h14',
  minus: 'M5 12h14',
} as const;

export type IconName = keyof typeof ICON_PATHS;

type IconProps = { name: IconName; color: string };

export const Icon: FC<IconProps> = ({ name, color }) => {
  return (
    <Svg width={24} height={24} viewBox="0 0 24 24" fill="none">
      <Path
        d={ICON_PATHS[name]}
        stroke={color}
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
};
