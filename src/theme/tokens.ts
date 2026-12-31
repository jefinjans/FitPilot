export const spacing = { xs: 6, sm: 10, md: 16, lg: 24, xl: 32 };

export const palettes = {
  dark: {
    background: '#101310', surface: '#191E18', border: '#343D32', text: '#F3F6EC',
    muted: '#B0BBAA', accent: '#D2F875', onAccent: '#172008', danger: '#FFAEA1',
  },
  light: {
    background: '#F4F6ED', surface: '#FFFFFF', border: '#D3DBCC', text: '#1A2216',
    muted: '#505D4B', accent: '#385718', onAccent: '#FFFFFF', danger: '#A13225',
  },
};

export type Palette = (typeof palettes)['dark'];
