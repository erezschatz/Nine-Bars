// The app's colours, in one place: a light set and a dark one. The phone's own setting
// picks between them (useLook.ts).

export interface Colors {
  field: string; // the board
  strip: string; // everything round it
  line: string; // the diamond, and round "next batter"
  key: string;
  keyDown: string;
  text: string; // also the bases
  chip: string; // a chip, and the number on an outlined one
  ink: string; // the number on a filled chip
  accent: string; // OUT, the chip selected, the note
}

export type Look = 'light' | 'dark';

export const looks: Record<Look, Colors> = {
  light: {
    field: '#dce8d8',
    strip: '#f7f5ec',
    line: '#557768',
    key: '#d3e0d0',
    keyDown: '#b3c9b3',
    text: '#12291f',
    chip: '#17352a',
    ink: '#f7f5ec',
    accent: '#9a3f00',
  },
  dark: {
    field: '#17352a',
    strip: '#0f241c',
    line: '#7d9f90',
    key: '#24493b',
    keyDown: '#33614f',
    text: '#f4f1e6',
    chip: '#f4f1e6',
    ink: '#17352a',
    accent: '#f2b134',
  },
};

// One file's styles, made once for each look.
export function inBothLooks<Styles>(make: (colors: Colors) => Styles): Record<Look, Styles> {
  return { light: make(looks.light), dark: make(looks.dark) };
}
