export type FontLevel = 1 | 2 | 3 | 4 | 5;
export const FONT_LABELS = ['小', '较小', '标准', '较大', '大'] as const;
// Reviewed discrete semantic profiles; index 2 exactly matches approved tokens.
// Constrained navigation, overview, chip and buttons intentionally grow less.
export const FONT_PROFILES = {
  '--type-display': [40,42,44,48,50],
  '--type-display-large': [44,46,48,52,56],
  '--type-navigation-title': [34,36,38,40,42],
  '--type-section-title': [32,34,36,39,42],
  '--type-card-title': [29,30,32,34,36],
  '--type-home-card-title': [31,32,34,37,40],
  '--type-body': [25,27,28,30,32],
  '--type-primary-value': [27,29,30,32,34],
  '--type-home-value': [25,27,28,30,32],
  '--type-label': [22,23,24,26,28],
  '--type-caption': [22,23,24,26,28],
  '--type-error': [24,25,26,28,30],
  '--type-label-secondary': [24,25,26,28,30],
  '--type-form-title': [29,30,32,34,36],
  '--type-button': [26,27,28,30,32],
  '--type-primary-button': [33,34,36,38,40],
  '--type-fab-button': [29,30,32,34,36],
  '--type-chip': [22,23,24,25,26],
  '--type-empty-title': [36,38,40,43,46],
  '--type-input-name': [34,36,38,40,42],
  '--type-record-label': [25,27,28,30,32],
  '--type-cleared-label': [18,19,20,21,22],
  '--type-cleared-value': [24,25,26,28,30],
  '--type-overview-label': [27,29,30,31,32],
  '--type-menu-section': [25,27,28,30,32],
  '--type-line-chip': [30,31,32,33,34],
  '--type-line-home-label': [32,33,34,37,40],
  '--type-line-home-value': [39,41,42,45,48],
  '--type-line-label': [37,39,40,43,46],
  '--type-line-input': [44,44,44,47,50],
  '--type-line-overview-title': [44,46,48,52,56],
  '--type-line-nav-content': [52,52,52,55,58]
} as const;
export function isFontLevel(value: unknown): value is FontLevel {
  return typeof value === 'number' && Number.isInteger(value) && value >= 1 && value <= 5;
}
const styles = FONT_LABELS.map((_, i) => Object.entries(FONT_PROFILES)
  .map(([token, values]) => token + ':' + values[i] + 'rpx').join(';') + ';font-size:var(--type-body);');
export function fontProfileStyle(level: FontLevel, explicit = false): string {
  // No override at standard, except preview which must mask its saved parent profile.
  return level === 3 && !explicit ? '' : styles[level - 1];
}
