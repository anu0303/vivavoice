// Design tokens. Palette is based on a classroom chalkboard: board green + chalk yellow.
export const colors = {
  board: '#1C3D33', // primary brand colour (chalkboard green)
  boardDeep: '#132B24',
  boardSoft: '#E4EEEA',
  chalk: '#F3C746', // highlight (progress, streak)
  chalkSoft: '#FBF1D0',
  bg: '#F4F6F5',
  surface: '#FFFFFF',
  ink: '#16221E',
  muted: '#68786F',
  faint: '#9AA8A1',
  line: '#E1E7E4',
  good: '#1F9D63',
  goodSoft: '#DDF3E8',
  warn: '#C9820F',
  warnSoft: '#FBEFD8',
  bad: '#CF4339',
  badSoft: '#FBE3E1',
};

export const radius = { lg: 22, md: 14, sm: 10, pill: 999 };

export const space = (n) => n * 4;

export const type = {
  display: { fontSize: 30, fontWeight: '800', color: colors.ink, letterSpacing: -0.6 },
  title: { fontSize: 22, fontWeight: '800', color: colors.ink, letterSpacing: -0.3 },
  heading: { fontSize: 17, fontWeight: '700', color: colors.ink },
  body: { fontSize: 15, color: colors.ink, lineHeight: 22 },
  small: { fontSize: 13, color: colors.muted },
  tiny: { fontSize: 12, color: colors.muted, fontWeight: '600' },
};
