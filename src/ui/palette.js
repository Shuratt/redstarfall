/**
 * Game Boy 4-Shade Palettes (Reference Mint-Sage 4-Tone + Red Starfall Accent).
 * Dependencies: None.
 */
export const PALETTES = {
  RED_STARFALL: {
    id: 'RED_STARFALL',
    name: 'Red Starfall',
    c0: '#e0f8d0', // Brightest mint-cream highlight
    c1: '#88c070', // Sage green primary ground
    c2: '#346856', // Deep teal-forest mid-dark
    c3: '#081820', // Deepest near-black outline & shadow
    accent: '#c92a2a', // Crimson starlight accent
  },
  CLASSIC_DMG: {
    id: 'CLASSIC_DMG',
    name: 'Classic DMG',
    c0: '#9bbc0f',
    c1: '#8bac0f',
    c2: '#306230',
    c3: '#0f380f',
    accent: '#0f380f',
  },
  POCKET_GRAY: {
    id: 'POCKET_GRAY',
    name: 'GB Pocket',
    c0: '#e0e4cc',
    c1: '#a8b09c',
    c2: '#545c4c',
    c3: '#181c18',
    accent: '#8c2828',
  },
};

export const PALETTE_ORDER = ['RED_STARFALL', 'CLASSIC_DMG', 'POCKET_GRAY'];
