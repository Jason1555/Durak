import React, { useState } from 'react';
import { ART } from '../assets/art';
import type { DeckSize } from '../engine/game';
import { getLevelInfo, type PlayerProfile } from '../engine/progression';
import type { LanguageCode } from '../engine/settings';
import type { LocaleKey } from '../locales/en';
import { BrandEmblem, UiIcon } from './Icons';

interface MenuViewProps {
  t: (key: LocaleKey | string, vars?: Record<string, string | number>) => string;
  language: LanguageCode;
  opponents: 1 | 2 | 3;
  deckSize: DeckSize;
  soundEnabled: boolean;
  canResume: boolean;
  profile: PlayerProfile;
  onPlay: () => void;
  onResume: () => void;
  onNewMatch: () => void;
  onSelectOpponents: (count: 1 | 2 | 3) => void;
  onSelectDeckSize: (size: DeckSize) => void;
  onTutorial: () => void;
  onRules: () => void;
  onProfile: () => void;
  onSettings: (focusLanguage?: boolean) => void;
  onToggleSound: () => void;
}

export const MenuView = React.memo(function MenuView({
  t,
  language,
  opponents,
  deckSize,
  soundEnabled,
  canResume,
  profile,
  onPlay,
  onResume,
  onNewMatch,
  onSelectOpponents,
  onSelectDeckSize,
  onTutorial,
  onRules,
  onProfile,
  onSettings,
  onToggleSound,
}: MenuViewProps) {
  const [heroFailed, setHeroFailed] = useState(false);
  const levelInfo = getLevelInfo(profile.xp);

  return (
    <section className="menu">
      <div className="hero" aria-hidden="true">
        {!heroFailed && (
          <img
            src={ART.heroTable}
            alt=""
            className="hero-art"
            fetchPriority="high"
            draggable={false}
            referrerPolicy="no-referrer"
            onError={() => setHeroFailed(true)}
          />
        )}
      </div>

      <div className="menu-copy">
        <header className="menu-top">
          <BrandEmblem />
          <div className="menu-tools">
            <button
              type="button"
              className="btn utility nav-language"
              title={t('language')}
              aria-label={t('language')}
              onClick={() => onSettings(true)}
            >
              <UiIcon name="globe" size={17} />
              <span aria-hidden="true">{language.toUpperCase()}</span>
            </button>
            <button
              type="button"
              className="btn utility"
              title={t('profile')}
              aria-label={t('profile')}
              onClick={onProfile}
            >
              <UiIcon name="trophy" size={18} />
            </button>
            <button
              type="button"
              className="btn utility"
              title={soundEnabled ? t('soundOff') : t('soundOn')}
              aria-label={soundEnabled ? t('soundOff') : t('soundOn')}
              onClick={onToggleSound}
            >
              <UiIcon name={soundEnabled ? 'sound' : 'mute'} />
            </button>
            <button
              type="button"
              className="btn utility"
              title={t('settings')}
              aria-label={t('settings')}
              onClick={() => onSettings(false)}
            >
              <UiIcon name="gear" />
            </button>
          </div>
        </header>

        <div className="menu-main">
          <div className="suit-row" aria-hidden="true">
            <span>♠</span>
            <span>♥</span>
            <span>♣</span>
            <span>♦</span>
          </div>
          <h1>{t('title')}</h1>
          <p className="intro">{t('intro')}</p>

          <button
            type="button"
            className="profile-strip"
            onClick={onProfile}
            aria-label={t('profile')}
          >
            <div className="profile-strip-meta">
              <span className="profile-strip-rank">
                <strong>{t(levelInfo.rankKey)}</strong>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums">{t('levelLabel', { n: levelInfo.level })}</span>
                {profile.currentStreak >= 2 && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="profile-strip-streak tabular-nums">
                      {t('streakLabel', { n: profile.currentStreak })}
                    </span>
                  </>
                )}
              </span>
              <span className="profile-strip-xp tabular-nums">
                <span className="profile-strip-points">{t('pointsBalance', { n: profile.points })}</span>
                <span aria-hidden="true"> · </span>
                {t('xpProgress', {
                  xp: levelInfo.xpIntoLevel,
                  next: levelInfo.xpForNextLevel,
                })}
              </span>
            </div>
            <div className="profile-strip-bar" aria-hidden="true">
              <span style={{ width: `${levelInfo.progressPct}%` }} />
            </div>
          </button>

          {!canResume && (
            <>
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

              {opponents === 3 && (
                <div className="deck-switch" role="group" aria-label={t('deckSize')}>
                  {([36, 52] as const).map((size) => (
                    <button
                      key={size}
                      type="button"
                      className="mode-btn"
                      aria-pressed={deckSize === size}
                      onClick={() => onSelectDeckSize(size)}
                    >
                      {t(size === 36 ? 'deck36' : 'deck52')}
                    </button>
                  ))}
                </div>
              )}
            </>
          )}

          <button
            type="button"
            className="btn primary main-play"
            data-act={canResume ? 'resume' : 'play'}
            onClick={canResume ? onResume : onPlay}
          >
            <span className="play-medallion">
              <UiIcon name="play" size={18} />
            </span>
            <span>{canResume ? t('resume') : t('play')}</span>
            <UiIcon name="arrow" size={18} />
          </button>

          <div className="menu-actions">
            {canResume && (
              <button type="button" className="btn outline" onClick={onNewMatch}>
                <UiIcon name="restart" size={17} />
                <span>{t('newMatch')}</span>
              </button>
            )}
            <button
              type="button"
              className="btn outline"
              data-act="tutorial"
              onClick={onTutorial}
            >
              <UiIcon name="book" size={17} />
              <span>{t('learn')}</span>
            </button>
            {!canResume && (
              <button type="button" className="btn outline" onClick={onRules}>
                <UiIcon name="info" size={17} />
                <span>{t('rules')}</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </section>
  );
});
