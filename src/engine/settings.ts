import type { DeckSize } from './game';

export const themes = ['classic', 'midnight', 'forest', 'contrast'] as const;
export type CardTheme = (typeof themes)[number];
export type LanguageCode = 'en' | 'ru' | 'sr' | 'bg' | 'fr' | 'de';
export type SerbianScript = 'cyr' | 'lat';
export type Difficulty = 'casual' | 'standard';
export type GameSpeed = 'normal' | 'fast';
export type HandSort = 'suit' | 'rank';

export type CardBackId = 'classic' | 'royal' | 'gilded' | 'crimson';
export type FeltThemeId = 'emerald' | 'mahogany' | 'sapphire' | 'burgundy';

export interface Preferences {
  language: LanguageCode;
  script: SerbianScript;
  theme: CardTheme;
  cardBack: CardBackId;
  feltTheme: FeltThemeId;
  sound: boolean;
  difficulty: Difficulty;
  opponents: 1 | 2 | 3;
  deckSize: DeckSize;
  reduced: boolean;
  hints: boolean;
  quickPlay: boolean;
  speed: GameSpeed;
  sortBy: HandSort;
  completed: boolean;
  firstMatch: boolean;
  chosenLanguage: boolean;
}

export const defaults: Preferences = {
  language: 'en',
  script: 'cyr',
  theme: 'classic',
  cardBack: 'classic',
  feltTheme: 'emerald',
  sound: true,
  difficulty: 'standard',
  opponents: 1,
  deckSize: 36,
  reduced: false,
  hints: true,
  quickPlay: false,
  speed: 'normal',
  sortBy: 'suit',
  completed: false,
  firstMatch: false,
  chosenLanguage: false,
};

export const STORAGE_KEY = 'durak.preferences.v1';

export function loadSettings(): Preferences {
  let saved: Record<string, unknown> | null = null;
  try {
    saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
  } catch {
    return { ...defaults };
  }
  if (!saved || typeof saved !== 'object') return { ...defaults };
  const settings: Preferences = { ...defaults };
  const options: Record<string, readonly unknown[]> = {
    language: ['en', 'ru', 'sr', 'bg', 'fr', 'de'],
    script: ['cyr', 'lat'],
    theme: themes,
    cardBack: ['classic', 'royal', 'gilded', 'crimson'],
    feltTheme: ['emerald', 'mahogany', 'sapphire', 'burgundy'],
    difficulty: ['casual', 'standard'],
    opponents: [1, 2, 3],
    deckSize: [36, 52],
    speed: ['normal', 'fast'],
    sortBy: ['suit', 'rank'],
  };
  for (const key of Object.keys(defaults) as (keyof Preferences)[]) {
    const val = saved[key];
    if (options[key]?.includes(val)) {
      (settings as unknown as Record<string, unknown>)[key] = val;
    } else if (typeof defaults[key] === 'boolean' && typeof val === 'boolean') {
      (settings as unknown as Record<string, unknown>)[key] = val;
    }
  }
  return settings;
}

export function saveSettings(prefs: Preferences): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs));
  } catch {
    /* Keep in-memory settings. */
  }
}
