import React, { useEffect, useRef } from 'react';
import { languages, seatNameKeys } from '../i18n';
import {
  themes,
  type CardTheme,
  type Difficulty,
  type GameSpeed,
  type LanguageCode,
  type Preferences,
  type SerbianScript,
} from '../engine/settings';
import { PlayingCard } from './PlayingCard';
import { UiIcon } from './Icons';
import type { LocaleKey } from '../locales/en';

export type ModalType = 'settings' | 'rules' | 'confirmNew' | 'pause' | 'lessonMenu' | 'result' | null;

interface GameModalsProps {
  t: (key: LocaleKey | string, vars?: Record<string, string | number>) => string;
  modal: ModalType;
  prefs: Preferences;
  themePreview: CardTheme | null;
  loser: number | null;
  focusLanguageOnOpen?: boolean;
  onClose: () => void;
  onUpdatePref: <K extends keyof Preferences>(key: K, value: Preferences[K]) => void;
  onPreviewTheme: (theme: CardTheme) => void;
  onSaveSettings: () => void;
  onStartNewMatch: () => void;
  onOpenConfirmNew: () => void;
  onRematch: () => void;
  onGoMenu: () => void;
  onLessonRestart: () => void;
  onLessonSkip: () => void;
}

export function GameModals({
  t,
  modal,
  prefs,
  themePreview,
  loser,
  focusLanguageOnOpen,
  onClose,
  onUpdatePref,
  onPreviewTheme,
  onSaveSettings,
  onStartNewMatch,
  onOpenConfirmNew,
  onRematch,
  onGoMenu,
  onLessonRestart,
  onLessonSkip,
}: GameModalsProps) {
  const titleRef = useRef<HTMLHeadingElement>(null);
  const languageRef = useRef<HTMLSelectElement>(null);

  useEffect(() => {
    if (!modal) return;
    if (modal === 'settings' && focusLanguageOnOpen && languageRef.current) {
      languageRef.current.focus({ preventScroll: true });
    } else if (titleRef.current) {
      titleRef.current.focus({ preventScroll: true });
    }
  }, [modal, focusLanguageOnOpen]);

  if (!modal) return null;

  let headingKey: LocaleKey = 'paused';
  if (modal === 'settings') headingKey = 'settings';
  else if (modal === 'rules') headingKey = 'rules';
  else if (modal === 'confirmNew') headingKey = 'abandon';
  else if (modal === 'lessonMenu') headingKey = 'tutorial';
  else if (modal === 'result') {
    headingKey = loser === null ? 'draw' : loser === 0 ? 'lose' : 'win';
  }

  const activePreview = themePreview ?? prefs.theme;

  return (
    <div
      className="modal-backdrop"
      role="presentation"
      onClick={(e) => {
        if (e.target === e.currentTarget && modal !== 'result') {
          onClose();
        }
      }}
    >
      <div
        className={`modal ${modal === 'result' ? 'result' : ''}`.trim()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="dialog-title"
        data-modal={modal}
      >
        <header>
          <h2 id="dialog-title" ref={titleRef} tabIndex={-1}>
            {t(headingKey)}
          </h2>
          {modal !== 'result' && (
            <button
              type="button"
              className="btn utility"
              title={t('close')}
              aria-label={t('close')}
              onClick={onClose}
            >
              <UiIcon name="close" />
            </button>
          )}
        </header>

        {modal === 'settings' && (
          <div className="preferences">
            <div className="field-grid">
              <label className="field">
                <span>{t('language')}</span>
                <select
                  id="pref-language"
                  ref={languageRef}
                  value={prefs.language}
                  onChange={(e) => {
                    onUpdatePref('language', e.target.value as LanguageCode);
                    onUpdatePref('chosenLanguage', true);
                  }}
                >
                  {Object.entries(languages).map(([code, label]) => (
                    <option key={code} value={code}>
                      {label}
                    </option>
                  ))}
                </select>
              </label>

              {prefs.language === 'sr' && (
                <label className="field">
                  <span>{t('script')}</span>
                  <select
                    id="pref-script"
                    value={prefs.script}
                    onChange={(e) => onUpdatePref('script', e.target.value as SerbianScript)}
                  >
                    <option value="cyr">{t('cyr')}</option>
                    <option value="lat">{t('lat')}</option>
                  </select>
                </label>
              )}

              <label className="field">
                <span>{t('difficulty')}</span>
                <select
                  id="pref-difficulty"
                  value={prefs.difficulty}
                  onChange={(e) => onUpdatePref('difficulty', e.target.value as Difficulty)}
                >
                  <option value="casual">{t('casual')}</option>
                  <option value="standard">{t('standard')}</option>
                </select>
              </label>

              <label className="field">
                <span>{t('opponentCount')}</span>
                <select
                  id="pref-opponents"
                  value={prefs.opponents}
                  onChange={(e) => onUpdatePref('opponents', Number(e.target.value) as 1 | 2 | 3)}
                >
                  <option value={1}>1 · {t('mode1v1')}</option>
                  <option value={2}>2 · {t('mode3p')}</option>
                  <option value={3}>3 · {t('mode4p')}</option>
                </select>
              </label>

              <label className="field">
                <span>{t('speed')}</span>
                <select
                  id="pref-speed"
                  value={prefs.speed}
                  onChange={(e) => onUpdatePref('speed', e.target.value as GameSpeed)}
                >
                  <option value="normal">{t('normal')}</option>
                  <option value="fast">{t('fast')}</option>
                </select>
              </label>
            </div>

            <fieldset className="themes">
              <legend>{t('theme')}</legend>
              <div className="theme-grid">
                {themes.map((key) => (
                  <button
                    key={key}
                    type="button"
                    className="theme-option"
                    aria-pressed={activePreview === key}
                    onClick={() => onPreviewTheme(key)}
                  >
                    <span className="samples" data-theme={key}>
                      <PlayingCard card="Qh" />
                      <PlayingCard card="As" />
                    </span>
                    <span>{t(key)}</span>
                  </button>
                ))}
              </div>
            </fieldset>

            <div className="field-grid toggles">
              <label className="field toggle">
                <span>{t('quickPlay')}</span>
                <input
                  type="checkbox"
                  checked={prefs.quickPlay}
                  onChange={(e) => onUpdatePref('quickPlay', e.target.checked)}
                />
              </label>
              <label className="field toggle">
                <span>{t('sound')}</span>
                <input
                  type="checkbox"
                  checked={prefs.sound}
                  onChange={(e) => onUpdatePref('sound', e.target.checked)}
                />
              </label>
              <label className="field toggle">
                <span>{t('hints')}</span>
                <input
                  type="checkbox"
                  checked={prefs.hints}
                  onChange={(e) => onUpdatePref('hints', e.target.checked)}
                />
              </label>
              <label className="field toggle">
                <span>{t('reduced')}</span>
                <input
                  type="checkbox"
                  checked={prefs.reduced}
                  onChange={(e) => onUpdatePref('reduced', e.target.checked)}
                />
              </label>
            </div>

            <button type="button" className="btn primary" onClick={onSaveSettings}>
              <UiIcon name="check" />
              <span>{t('done')}</span>
            </button>
          </div>
        )}

        {modal === 'rules' && (
          <>
            <div className="rules-list">
              {(
                [
                  ['flag', 'ruleGoal'],
                  ['arrow', 'ruleAttack'],
                  ['spark', 'ruleDefend'],
                  ['play', 'ruleRound'],
                ] as const
              ).map(([iconName, key]) => (
                <div key={key}>
                  <UiIcon name={iconName} />
                  <p>{t(key)}</p>
                </div>
              ))}
            </div>
            <div className="dialog-actions" style={{ justifyContent: 'flex-end' }}>
              <button type="button" className="btn primary" onClick={onClose}>
                {t('done')}
              </button>
            </div>
          </>
        )}

        {modal === 'confirmNew' && (
          <>
            <p>{t('abandonBody')}</p>
            <div className="dialog-actions" style={{ justifyContent: 'flex-end' }}>
              <button type="button" className="btn outline" onClick={onClose}>
                {t('cancel')}
              </button>
              <button type="button" className="btn primary" onClick={onStartNewMatch}>
                {t('newMatch')}
              </button>
            </div>
          </>
        )}

        {modal === 'result' && (
          <>
            <p>
              {t(`${headingKey}Body`, {
                name: loser === null ? '' : t(seatNameKeys[loser]),
              })}
            </p>
            <div className="result-art" aria-hidden="true">
              <PlayingCard card={headingKey === 'lose' ? 'Js' : 'As'} />
              <PlayingCard card={headingKey === 'lose' ? '6d' : 'Qh'} />
            </div>
            <div className="dialog-actions">
              <button type="button" className="btn primary" onClick={onRematch}>
                <UiIcon name="play" />
                <span>{t('rematch')}</span>
              </button>
              <button type="button" className="btn outline" onClick={onGoMenu}>
                {t('menu')}
              </button>
            </div>
          </>
        )}

        {modal === 'lessonMenu' && (
          <div className="dialog-actions vertical">
            <button type="button" className="btn primary" onClick={onClose}>
              {t('resume')}
            </button>
            <button type="button" className="btn outline" onClick={onLessonRestart}>
              {t('restartTutorial')}
            </button>
            <button type="button" className="btn outline" onClick={onLessonSkip}>
              {t('skip')}
            </button>
            <button type="button" className="btn text" onClick={onGoMenu}>
              {t('menu')}
            </button>
          </div>
        )}

        {modal === 'pause' && (
          <div className="dialog-actions vertical">
            <button type="button" className="btn primary" onClick={onClose}>
              <UiIcon name="play" />
              <span>{t('resume')}</span>
            </button>
            <button type="button" className="btn outline" onClick={onOpenConfirmNew}>
              {t('newMatch')}
            </button>
            <button type="button" className="btn outline" onClick={onGoMenu}>
              {t('menu')}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
