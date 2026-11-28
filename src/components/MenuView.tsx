import React, { useState } from 'react';
import { ART } from '../assets/art';
import { BrandEmblem, UiIcon } from './Icons';
import type { LanguageCode } from '../engine/settings';
import type { LocaleKey } from '../locales/en';

interface MenuViewProps {
  t: (key: LocaleKey | string, vars?: Record<string, string | number>) => string;
  language: LanguageCode;
  opponents: 1 | 2 | 3;
  soundEnabled: boolean;
  canResume: boolean;
  onPlay: () => void;
  onResume: () => void;
  onNewMatch: () => void;
  onSelectOpponents: (count: 1 | 2 | 3) => void;
  onTutorial: () => void;
  onGuided: () => void;
  onRules: () => void;
  onSettings: (focusLanguage?: boolean) => void;
  onToggleSound: () => void;
}

export const MenuView = React.memo(function MenuView({
  t,
  language,
  opponents,
  soundEnabled,
  canResume,
  onPlay,
  onResume,
  onNewMatch,
  onSelectOpponents,
  onTutorial,
  onGuided,
  onRules,
  onSettings,
  onToggleSound,
}: MenuViewProps) {
  const [heroFailed, setHeroFailed] = useState(false);

  return (
    <section className="menu">
      <div className="menu-copy">
        <header className="menu-top">
          <div className="brand-mark" aria-hidden="true">
            <BrandEmblem />
          </div>
          <nav>
            <button
              type="button"
              className="btn utility nav-language"
              title={t('language')}
              aria-label={t('language')}
              onClick={() => onSettings(true)}
            >
              <UiIcon name="globe" />
            </button>
            <span className="language-code" aria-hidden="true">
              {language.toUpperCase()}
            </span>
            <button
              type="button"
              className="btn utility"
              title={soundEnabled ? t('soundOff') : t('soundOn')}
              aria-label={soundEnabled ? t('soundOff') : t('soundOn')}
              onClick={onToggleSound}
            >
              <UiIcon name={soundEnabled ? 'sound' : 'mute'} />
            </button>
          </nav>
        </header>

        <div className="menu-main">
          <div className="suit-row" aria-hidden="true">
            <span>♠</span>
            <span>♥</span>
            <span>♣</span>
            <span>♦</span>
          </div>
          <h1>
            Durak<span>.</span>
          </h1>
          <p className="tagline">{t('tagline')}</p>
          <p className="intro">{t('intro')}</p>

          {!canResume && (
            <div className="mode-switch" role="group" aria-label={t('opponentCount')}>
              {([1, 2, 3] as const).map((count) => (
                <button
                  key={count}
                  type="button"
                  className="mode-btn"
                  aria-pressed={opponents === count}
                  onClick={() => onSelectOpponents(count)}
                >
                  {t(count === 1 ? 'mode1v1' : count === 2 ? 'mode3p' : 'mode4p')}
                </button>
              ))}
            </div>
          )}

          <div className="menu-actions">
            <button
              type="button"
              className="btn primary main-play"
              data-act={canResume ? 'resume' : 'play'}
              onClick={canResume ? onResume : onPlay}
            >
              <UiIcon name="play" />
              <span>{canResume ? t('resume') : t('play')}</span>
            </button>
            <button
              type="button"
              className="btn outline"
              data-act="tutorial"
              onClick={onTutorial}
            >
              <UiIcon name="book" />
              <span>{t('learn')}</span>
            </button>
          </div>

          <button
            type="button"
            className="btn link"
            onClick={canResume ? onNewMatch : onGuided}
          >
            <span>{canResume ? t('newMatch') : t('guided')}</span>
          </button>
        </div>

        <footer className="menu-foot">
          <button type="button" className="btn text" onClick={onRules}>
            <UiIcon name="book" />
            <span>{t('rules')}</span>
          </button>
          <button type="button" className="btn text" onClick={() => onSettings(false)}>
            <UiIcon name="gear" />
            <span>{t('settings')}</span>
          </button>
        </footer>
      </div>

      <div className="hero felt" aria-hidden="true">
        {!heroFailed && (
          <img
            src={ART.heroTable}
            alt=""
            className="hero-art"
            decoding="async"
            draggable={false}
            referrerPolicy="no-referrer"
            onError={() => setHeroFailed(true)}
          />
        )}
        <div className="hero-vignette" />
        <div className="hero-frame">
          <i />
          <i />
          <i />
          <i />
        </div>
      </div>
    </section>
  );
});
