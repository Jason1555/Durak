const SDK_URL = 'https://sdk.crazygames.com/crazygames-sdk-v3.js';

interface CrazyGamesSDK {
  environment: string;
  init: () => Promise<void>;
  game: {
    settings?: { muteAudio?: boolean };
    addSettingsChangeListener: (cb: (settings: { muteAudio?: boolean }) => void) => void;
    gameplayStart: () => void | Promise<void>;
    gameplayStop: () => void | Promise<void>;
    happytime: () => void | Promise<void>;
  };
  user: {
    systemInfo?: { locale?: string };
  };
}

declare global {
  interface Window {
    CrazyGames?: { SDK?: CrazyGamesSDK };
  }
}

let sdk: CrazyGamesSDK | undefined;
let active = false;
let announced = false;
let muted = false;

export const platformMuted = (): boolean => muted;

function invoke(method: 'gameplayStart' | 'gameplayStop' | 'happytime'): void {
  try {
    Promise.resolve(sdk?.game[method]()).catch(() => {});
  } catch {
    /* The game works without the platform. */
  }
}

export function gameplay(next: boolean): void {
  active = next;
  if (sdk && announced !== active) {
    announced = active;
    invoke(active ? 'gameplayStart' : 'gameplayStop');
  }
}

export function happyTime(): void {
  invoke('happytime');
}

export async function initializePlatform(
  onLocale: (locale: string) => void,
  onMute: (muted: boolean) => void,
): Promise<void> {
  if (!window.CrazyGames?.SDK) {
    const hosted = /(^|\.)(crazygames\.com|crazygames\.dev|crazygames-qa\.com|crazygamesusercontent\.com)$/i.test(
      location.hostname,
    );
    if (!hosted && !new URLSearchParams(location.search).has('crazygames')) return;
    await new Promise<void>((resolve) => {
      const script = document.createElement('script');
      script.src = SDK_URL;
      script.onload = () => resolve();
      script.onerror = () => resolve();
      document.head.append(script);
    });
  }
  try {
    const candidate = window.CrazyGames?.SDK;
    if (!candidate) return;
    await candidate.init();
    if (!['local', 'crazygames'].includes(candidate.environment)) return;
    sdk = candidate;
    const readMute = (settings?: { muteAudio?: boolean }) => {
      muted = Boolean(settings?.muteAudio);
      onMute(muted);
    };
    readMute(sdk.game.settings);
    sdk.game.addSettingsChangeListener(readMute);
    const locale = sdk.user.systemInfo?.locale;
    if (locale) onLocale(locale);
    gameplay(active);
  } catch {
    /* Optional SDK failures do not interrupt play. */
  }
}
