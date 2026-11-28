import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { languages, seatNameKeys } from '../i18n';
import type { DeckSize } from '../engine/game';
import {
  ACHIEVEMENTS,
  CARD_BACKS,
  FELT_THEMES,
  getLevelInfo,
  isCosmeticUnlocked,
  PEEK_CARD_COST,
  type MatchSummaryReward,
  type ModeKey,
  type PlayerProfile,
} from '../engine/progression';
import {
  themes,
  type CardBackId,
  type CardTheme,
  type Difficulty,
  type FeltThemeId,
  type GameSpeed,
  type LanguageCode,
  type Preferences,
  type SerbianScript,
} from '../engine/settings';
import { CardBack, PlayingCard } from './PlayingCard';
import { UiIcon } from './Icons';
import type { LocaleKey } from '../locales/en';

export type ModalType =
  | 'settings'
  | 'rules'
  | 'confirmNew'
  | 'pause'
  | 'lessonMenu'
  | 'result'
  | 'profile'
  | null;

type ProfileTab = 'stats' | 'missions' | 'achievements' | 'customize';

interface GameModalsProps {
  t: (key: LocaleKey | string, vars?: Record<string, string | number>) => string;
  modal: ModalType;
  prefs: Preferences;
  themePreview: CardTheme | null;
  loser: number | null;
  rounds: number;
  profile: PlayerProfile;
  matchReward: MatchSummaryReward | null;
  focusLanguageOnOpen?: boolean;
  onClose: () => void;
  onUpdatePref: <K extends keyof Preferences>(key: K, value: Preferences[K]) => void;
  onPreviewTheme: (theme: CardTheme) => void;
  onSaveSettings: () => void;
  onStartNewMatch: () => void;
  onOpenConfirmNew: () => void;
  onOpenProfile: () => void;
  onRematch: () => void;
  onGoMenu: () => void;
  onLessonRestart: () => void;
  onLessonSkip: () => void;
}

function formatDuration(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return m > 0 ? `${m}:${String(s).padStart(2, '0')}` : `${s}s`;
}

const MODE_LABELS: { key: ModeKey; labelKey: LocaleKey }[] = [
  { key: '1v1', labelKey: 'mode1v1' },
  { key: '3p', labelKey: 'mode3p' },
  { key: '4p_36', labelKey: 'mode4p36' },
  { key: '4p_52', labelKey: 'mode4p52' },
];

export function GameModals({
  t,
  modal,
  prefs,
  themePreview,
  loser,
  rounds,
  profile,
  matchReward,
  focusLanguageOnOpen,
  onClose,
  onUpdatePref,
  onPreviewTheme,
  onSaveSettings,
  onStartNewMatch,
  onOpenConfirmNew,
  onOpenProfile,
  onRematch,
  onGoMenu,
  onLessonRestart,
  onLessonSkip,
}: GameModalsProps) {
  const titleRef = useRef<HTMLHeadingElement>(null);
  const languageRef = useRef<HTMLSelectElement>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [profileTab, setProfileTab] = useState<ProfileTab>('stats');

  const isOpen = modal !== null;

  useLayoutEffect(() => {
    const dialog = dialogRef.current;
    if (!isOpen || !dialog) return;
    const prevFocus = document.activeElement;
    if (!dialog.open) {
      dialog.showModal();
    }
    return () => {
      if (dialog.open) dialog.close();
      if (prevFocus instanceof HTMLElement && prevFocus.isConnected) {
        requestAnimationFrame(() => {
          if (document.activeElement === document.body) {
            prevFocus.focus({ preventScroll: true });
          }
        });
      }
    };
  }, [isOpen]);

  useLayoutEffect(() => {
    if (!modal) return;
    if (modal === 'settings' && focusLanguageOnOpen && languageRef.current) {
      languageRef.current.focus({ preventScroll: true });
    } else if (titleRef.current) {
      titleRef.current.focus({ preventScroll: true });
    }
  }, [modal, focusLanguageOnOpen]);

  useEffect(() => {
    if (modal !== 'profile') return;
    setProfileTab((prev) => prev);
  }, [modal]);

  if (!modal) return null;

  let headingKey: LocaleKey = 'paused';
  if (modal === 'settings') headingKey = 'settings';
  else if (modal === 'rules') headingKey = 'rules';
  else if (modal === 'confirmNew') headingKey = 'abandon';
  else if (modal === 'lessonMenu') headingKey = 'tutorial';
  else if (modal === 'profile') headingKey = 'profile';
  else if (modal === 'result') {
    headingKey = loser === null ? 'draw' : loser === 0 ? 'lose' : 'win';
  }

  const activePreview = themePreview ?? prefs.theme;
  const levelInfo = getLevelInfo(profile.xp);
  const winRate =
    profile.matches > 0 ? Math.round((profile.wins / profile.matches) * 100) : 0;

  return (
    <dialog
      ref={dialogRef}
      className={`modal ${modal === 'result' ? 'result' : ''} ${modal === 'profile' ? 'modal-wide' : ''}`.trim()}
      aria-labelledby="dialog-title"
      data-modal={modal}
      onCancel={(e) => {
        e.preventDefault();
        if (modal !== 'result') onClose();
      }}
      onClick={(e) => {
        if (e.target !== e.currentTarget || modal === 'result') return;
        const rect = e.currentTarget.getBoundingClientRect();
        if (
          e.clientX < rect.left ||
          e.clientX > rect.right ||
          e.clientY < rect.top ||
          e.clientY > rect.bottom
        ) {
          onClose();
        }
      }}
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

            {prefs.opponents === 3 && (
              <label className="field">
                <span>{t('deckSize')}</span>
                <select
                  id="pref-deck-size"
                  value={prefs.deckSize}
                  onChange={(e) => onUpdatePref('deckSize', Number(e.target.value) as DeckSize)}
                >
                  <option value={36}>{t('deck36')}</option>
                  <option value={52}>{t('deck52')}</option>
                </select>
              </label>
            )}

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
                ['info', 'ruleControls'],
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
          <span className="result-round tabular-nums">{t('round', { n: rounds })}</span>
          <p>
            {t(`${headingKey}Body`, {
              name: loser === null ? '' : t(seatNameKeys[loser]),
            })}
          </p>
          <div className="result-art" aria-hidden="true">
            <PlayingCard card={headingKey === 'lose' ? 'Js' : 'As'} />
            <PlayingCard card={headingKey === 'lose' ? '6d' : 'Qh'} />
          </div>

          {matchReward && (
            <div className="result-summary">
              <div className="result-metrics tabular-nums">
                <div>
                  <span>{t('statRounds')}</span>
                  <strong>{matchReward.rounds}</strong>
                </div>
                <div>
                  <span>{t('statDefended')}</span>
                  <strong>{matchReward.defensesPlayed}</strong>
                </div>
                <div>
                  <span>{t('statAttacks')}</span>
                  <strong>{matchReward.attacksPlayed}</strong>
                </div>
                <div>
                  <span>{t('statPickups')}</span>
                  <strong>{matchReward.pickups}</strong>
                </div>
                <div>
                  <span>{t('statDuration')}</span>
                  <strong>{formatDuration(matchReward.durationSec)}</strong>
                </div>
              </div>

              <div className="result-xp-card">
                <div className="result-xp-head">
                  <span>
                    <strong>{t(levelInfo.rankKey)}</strong>
                    <span aria-hidden="true"> · </span>
                    <span className="tabular-nums">{t('levelLabel', { n: levelInfo.level })}</span>
                    {matchReward.leveledUp && (
                      <>
                        <span aria-hidden="true"> · </span>
                        <span className="result-level-up">
                          {t('levelUpBadge', { n: matchReward.levelAfter })}
                        </span>
                      </>
                    )}
                  </span>
                  <span className="result-rewards-right tabular-nums">
                    <strong className="result-xp-gain">
                      {t('xpGained', { xp: matchReward.xpBreakdown.total })}
                    </strong>
                    <span aria-hidden="true"> · </span>
                    <strong className="result-points-gain">
                      {t('pointsGained', { n: matchReward.pointsGained })}
                    </strong>
                  </span>
                </div>
                <div className="xp-bar" aria-hidden="true">
                  <span
                    style={{
                      width: `${Math.min(100, Math.round((matchReward.xpIntoLevel / matchReward.xpForNextLevel) * 100))}%`,
                    }}
                  />
                </div>
                <div className="result-xp-sources tabular-nums">
                  <span>{t('xpBase')} +{matchReward.xpBreakdown.base}</span>
                  {matchReward.xpBreakdown.outcome > 0 && (
                    <span> · {t('xpWin')} +{matchReward.xpBreakdown.outcome}</span>
                  )}
                  {matchReward.xpBreakdown.modeBonus > 0 && (
                    <span> · {t('xpMode')} +{matchReward.xpBreakdown.modeBonus}</span>
                  )}
                  {matchReward.xpBreakdown.cleanBonus > 0 && (
                    <span> · {t('xpClean')} +{matchReward.xpBreakdown.cleanBonus}</span>
                  )}
                  {matchReward.xpBreakdown.streakBonus > 0 && (
                    <span> · {t('xpStreak')} +{matchReward.xpBreakdown.streakBonus}</span>
                  )}
                  {matchReward.xpBreakdown.missionBonus > 0 && (
                    <span> · {t('xpMissions')} +{matchReward.xpBreakdown.missionBonus}</span>
                  )}
                  {matchReward.xpBreakdown.achievementBonus > 0 && (
                    <span> · {t('xpAchievements')} +{matchReward.xpBreakdown.achievementBonus}</span>
                  )}
                </div>

                {(matchReward.completedMissions.length > 0 ||
                  matchReward.unlockedAchievements.length > 0) && (
                  <div className="result-unlocks">
                    {matchReward.unlockedAchievements.map((id) => (
                      <div key={id} className="result-unlock-row">
                        <UiIcon name="award" size={16} />
                        <span>{t(`ach_${id}`)}</span>
                      </div>
                    ))}
                    {matchReward.completedMissions.map((id) => {
                      const def = profile.daily.missions.find((m) => m.id === id);
                      return (
                        <div key={id} className="result-unlock-row">
                          <UiIcon name="target" size={16} />
                          <span>{t(`mission_${id}`, { n: def?.target ?? 1 })}</span>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          )}

          <div className="dialog-actions">
            <button type="button" className="btn primary" onClick={onRematch}>
              <UiIcon name="play" />
              <span>{t('rematch')}</span>
            </button>
            <button type="button" className="btn outline" onClick={onOpenProfile}>
              <UiIcon name="trophy" size={17} />
              <span>{t('profile')}</span>
            </button>
            <button type="button" className="btn outline" onClick={onGoMenu}>
              {t('menu')}
            </button>
          </div>
        </>
      )}

      {modal === 'profile' && (
        <div className="profile-modal">
          <div className="profile-banner">
            <div className="profile-banner-top">
              <div>
                <div className="profile-rank-title">{t(levelInfo.rankKey)}</div>
                <div className="profile-rank-sub tabular-nums">
                  {t('levelLabel', { n: levelInfo.level })}
                  <span aria-hidden="true"> · </span>
                  {t('xpProgress', {
                    xp: levelInfo.xpIntoLevel,
                    next: levelInfo.xpForNextLevel,
                  })}
                  {profile.dailyStreak > 0 && (
                    <>
                      <span aria-hidden="true"> · </span>
                      {t('dailyStreakLabel', { n: profile.dailyStreak })}
                    </>
                  )}
                </div>
              </div>
              <div className="profile-banner-right">
                <div className="profile-points-num tabular-nums">
                  <UiIcon name="coins" size={16} />
                  <span>{t('pointsBalance', { n: profile.points })}</span>
                </div>
                {profile.currentStreak > 0 && (
                  <div className="profile-streak-num tabular-nums">
                    <UiIcon name="flame" size={16} />
                    <span>{t('streakLabel', { n: profile.currentStreak })}</span>
                  </div>
                )}
              </div>
            </div>
            <div className="xp-bar" aria-hidden="true">
              <span style={{ width: `${levelInfo.progressPct}%` }} />
            </div>
            <p className="profile-points-hint">{t('pointsHint', { cost: PEEK_CARD_COST })}</p>
          </div>

          <div className="profile-tabs" role="tablist" aria-label={t('profile')}>
            {(
              [
                ['stats', 'tabStats', 'trophy'],
                ['missions', 'tabMissions', 'target'],
                ['achievements', 'tabAchievements', 'award'],
                ['customize', 'tabCustomize', 'palette'],
              ] as const
            ).map(([tabId, labelKey, iconName]) => (
              <button
                key={tabId}
                type="button"
                role="tab"
                className="profile-tab-btn"
                aria-selected={profileTab === tabId}
                onClick={() => setProfileTab(tabId)}
              >
                <UiIcon name={iconName} size={15} />
                <span>{t(labelKey)}</span>
              </button>
            ))}
          </div>

          {profileTab === 'stats' && (
            <div className="profile-panel">
              <div className="stats-kpi-grid tabular-nums">
                <div className="stats-kpi">
                  <span>{t('matchesPlayed')}</span>
                  <strong>{profile.matches}</strong>
                </div>
                <div className="stats-kpi">
                  <span>{t('winsCount')}</span>
                  <strong>{profile.wins}</strong>
                </div>
                <div className="stats-kpi">
                  <span>{t('winRate')}</span>
                  <strong>{winRate}%</strong>
                </div>
                <div className="stats-kpi">
                  <span>{t('bestStreak')}</span>
                  <strong>{profile.bestStreak}</strong>
                </div>
              </div>

              <div className="stats-records-row tabular-nums">
                <div>
                  <span>{t('fastestWin')}</span>
                  <strong>
                    {profile.fastestWinRounds !== null
                      ? t('roundsUnit', { n: profile.fastestWinRounds })
                      : '—'}
                  </strong>
                </div>
                <div>
                  <span>{t('bestDefenses')}</span>
                  <strong>{profile.bestMatchDefenses}</strong>
                </div>
                <div>
                  <span>{t('cleanRoundsTotal')}</span>
                  <strong>{profile.totalCleanDefenses}</strong>
                </div>
                <div>
                  <span>{t('totalPeeksLabel')}</span>
                  <strong>{profile.totalPeeks}</strong>
                </div>
              </div>

              <div className="mode-records">
                <h3>{t('modeBreakdown')}</h3>
                <div className="mode-records-list">
                  {MODE_LABELS.map(({ key, labelKey }) => {
                    const rec = profile.modes[key] ?? { matches: 0, wins: 0 };
                    const pct = rec.matches > 0 ? Math.round((rec.wins / rec.matches) * 100) : 0;
                    return (
                      <div key={key} className="mode-record-row">
                        <div className="mode-record-meta">
                          <span>{t(labelKey)}</span>
                          <span className="tabular-nums">
                            {t('modeWins', { wins: rec.wins, matches: rec.matches })}
                          </span>
                        </div>
                        <div className="xp-bar slim" aria-hidden="true">
                          <span style={{ width: `${pct}%` }} />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {profileTab === 'missions' && (
            <div className="profile-panel">
              <p className="panel-note">{t('dailyMissionsTitle')}</p>
              <div className="missions-list">
                {profile.daily.missions.map((mission) => {
                  const pct = Math.min(100, Math.round((mission.progress / mission.target) * 100));
                  return (
                    <div
                      key={mission.id}
                      className={`mission-row ${mission.completed ? 'is-done' : ''}`.trim()}
                    >
                      <div className="mission-head">
                        <span className="mission-title">
                          {t(`mission_${mission.id}`, { n: mission.target })}
                        </span>
                        <span className="mission-reward tabular-nums">
                          {mission.completed
                            ? t('missionCompleted')
                            : t('xpGained', { xp: mission.rewardXp })}
                        </span>
                      </div>
                      <div className="mission-progress-line">
                        <div className="xp-bar slim" aria-hidden="true">
                          <span style={{ width: `${pct}%` }} />
                        </div>
                        <span className="tabular-nums">
                          {mission.progress}/{mission.target}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {profileTab === 'achievements' && (
            <div className="profile-panel">
              <div className="achievements-grid">
                {ACHIEVEMENTS.map((ach) => {
                  const unlocked = profile.achievements[ach.id] !== null;
                  return (
                    <div
                      key={ach.id}
                      className={`achievement-card ${unlocked ? 'is-unlocked' : 'is-locked'}`.trim()}
                    >
                      <div className="achievement-icon">
                        <UiIcon name={unlocked ? 'award' : 'lock'} size={18} />
                      </div>
                      <div className="achievement-body">
                        <div className="achievement-title">
                          <strong>{t(`ach_${ach.id}`)}</strong>
                          <span className="tabular-nums">
                            {unlocked ? t('unlocked') : t('xpGained', { xp: ach.rewardXp })}
                          </span>
                        </div>
                        <p>{t(`ach_${ach.id}_desc`)}</p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {profileTab === 'customize' && (
            <div className="profile-panel customize-panel">
              <fieldset className="themes">
                <legend>{t('feltTitle')}</legend>
                <div className="cosmetic-grid">
                  {FELT_THEMES.map((item) => {
                    const unlocked = isCosmeticUnlocked(item, profile);
                    const active = prefs.feltTheme === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        className={`cosmetic-option ${!unlocked ? 'is-locked' : ''}`.trim()}
                        aria-pressed={active}
                        disabled={!unlocked}
                        onClick={() => onUpdatePref('feltTheme', item.id as FeltThemeId)}
                      >
                        <span className={`felt-swatch felt-preview-${item.id}`} aria-hidden="true" />
                        <span className="cosmetic-name">{t(`felt_${item.id}`)}</span>
                        <span className="cosmetic-status tabular-nums">
                          {active
                            ? t('equipped')
                            : unlocked
                              ? t('unlocked')
                              : item.unlockAchievement
                                ? t('unlockRequirementAch', { n: item.unlockLevel })
                                : t('unlockRequirementLevel', { n: item.unlockLevel })}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </fieldset>

              <fieldset className="themes">
                <legend>{t('cardBackTitle')}</legend>
                <div className="cosmetic-grid">
                  {CARD_BACKS.map((item) => {
                    const unlocked = isCosmeticUnlocked(item, profile);
                    const active = prefs.cardBack === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        className={`cosmetic-option ${!unlocked ? 'is-locked' : ''}`.trim()}
                        aria-pressed={active}
                        disabled={!unlocked}
                        onClick={() => onUpdatePref('cardBack', item.id as CardBackId)}
                      >
                        <span className="back-preview" data-back={item.id}>
                          <CardBack />
                        </span>
                        <span className="cosmetic-name">{t(`back_${item.id}`)}</span>
                        <span className="cosmetic-status tabular-nums">
                          {active
                            ? t('equipped')
                            : unlocked
                              ? t('unlocked')
                              : item.unlockAchievement
                                ? t('unlockRequirementAch', { n: item.unlockLevel })
                                : t('unlockRequirementLevel', { n: item.unlockLevel })}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </fieldset>
            </div>
          )}
        </div>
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
          <button type="button" className="btn outline" onClick={onOpenProfile}>
            <UiIcon name="trophy" size={17} />
            <span>{t('profile')}</span>
          </button>
          <button type="button" className="btn outline" onClick={onOpenConfirmNew}>
            {t('newMatch')}
          </button>
          <button type="button" className="btn outline" onClick={onGoMenu}>
            {t('menu')}
          </button>
        </div>
      )}
    </dialog>
  );
}
