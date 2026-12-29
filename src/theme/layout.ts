export const SPACING = { xs: 4, sm: 8, md: 12, lg: 20, xl: 32 } as const;
export const FONT_SIZE = { small: 15, body: 17, heading: 24, title: 38 } as const;
/** Android ignores fontWeight on custom fonts, so each weight is its own family. */
export const FONT_FAMILY = { regular: 'FamiljenGrotesk-Regular', bold: 'FamiljenGrotesk-Bold' } as const;
export const CORNER_RADIUS = 6;
export const RULE_WIDTH = 2;
export const MIN_TOUCH_SIZE = 48;
/** Lines up a 24dp icon in a 48dp button with the right margin. */
export const ICON_ROW_STYLE = { flexDirection: 'row', marginRight: -12 } as const;
export const PRESSED_STYLE = { opacity: 0.6 } as const;
