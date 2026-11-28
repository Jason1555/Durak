import { rank, suit, type GameState } from './game';
import type { CardBackId, Difficulty, FeltThemeId } from './settings';

export type ModeKey = '1v1' | '3p' | '4p_36' | '4p_52';

export type AchievementId =
  | 'first_win'
  | 'duelist'
  | 'full_house_52'
  | 'untouchable'
  | 'iron_shield'
  | 'sharp_trump'
  | 'streak_5'
  | 'scholar';

export type MissionKind =
  | 'win_matches'
  | 'play_matches'
  | 'defend_cards'
  | 'clean_rounds'
  | 'non_trump_defend'
  | 'play_52';

export interface DailyMissionState {
  id: MissionKind;
  progress: number;
  target: number;
  rewardXp: number;
  completed: boolean;
}

export interface ModeRecord {
  matches: number;
  wins: number;
}

export interface PlayerProfile {
  xp: number;
  points: number;
  totalPointsEarned: number;
  totalPeeks: number;
  matches: number;
  wins: number;
  losses: number;
  draws: number;
  currentStreak: number;
  bestStreak: number;
  dailyStreak: number;
  lastPlayedDay: string | null;
  fastestWinRounds: number | null;
  bestMatchDefenses: number;
  totalAttacks: number;
  totalDefenses: number;
  totalNonTrumpDefenses: number;
  totalCleanDefenses: number;
  totalPickups: number;
  tutorialCompleted: boolean;
  modes: Record<ModeKey, ModeRecord>;
  achievements: Record<AchievementId, number | null>;
  daily: {
    date: string;
    missions: DailyMissionState[];
  };
}

export interface XpBreakdown {
  base: number;
  outcome: number;
  modeBonus: number;
  cleanBonus: number;
  streakBonus: number;
  missionBonus: number;
  achievementBonus: number;
  total: number;
}

export interface MatchSummaryReward {
  modeKey: ModeKey;
  outcome: 'win' | 'lose' | 'draw';
  rounds: number;
  durationSec: number;
  attacksPlayed: number;
  defensesPlayed: number;
  cleanDefenses: number;
  pickups: number;
  xpBreakdown: XpBreakdown;
  pointsGained: number;
  levelBefore: number;
  levelAfter: number;
  xpIntoLevel: number;
  xpForNextLevel: number;
  leveledUp: boolean;
  completedMissions: MissionKind[];
  unlockedAchievements: AchievementId[];
}

export interface LevelInfo {
  level: number;
  rankKey: string;
  xpIntoLevel: number;
  xpForNextLevel: number;
  progressPct: number;
}

export interface AchievementDef {
  id: AchievementId;
  rewardXp: number;
}

export interface CosmeticDef<T extends string> {
  id: T;
  unlockLevel: number;
  unlockAchievement?: AchievementId;
}

export const PROFILE_STORAGE_KEY = 'durak.profile.v1';
export const PEEK_CARD_COST = 30;
export const STARTING_POINTS = 60;

export const ACHIEVEMENTS: readonly AchievementDef[] = [
  { id: 'first_win', rewardXp: 50 },
  { id: 'duelist', rewardXp: 70 },
  { id: 'full_house_52', rewardXp: 90 },
  { id: 'untouchable', rewardXp: 85 },
  { id: 'iron_shield', rewardXp: 65 },
  { id: 'sharp_trump', rewardXp: 80 },
  { id: 'streak_5', rewardXp: 110 },
  { id: 'scholar', rewardXp: 45 },
] as const;

export const CARD_BACKS: readonly CosmeticDef<CardBackId>[] = [
  { id: 'classic', unlockLevel: 1 },
  { id: 'royal', unlockLevel: 2, unlockAchievement: 'first_win' },
  { id: 'gilded', unlockLevel: 4, unlockAchievement: 'untouchable' },
  { id: 'crimson', unlockLevel: 6, unlockAchievement: 'streak_5' },
] as const;

export const FELT_THEMES: readonly CosmeticDef<FeltThemeId>[] = [
  { id: 'emerald', unlockLevel: 1 },
  { id: 'mahogany', unlockLevel: 2 },
  { id: 'sapphire', unlockLevel: 4, unlockAchievement: 'duelist' },
  { id: 'burgundy', unlockLevel: 6, unlockAchievement: 'full_house_52' },
] as const;

const MISSION_TEMPLATES: readonly { id: MissionKind; target: number; rewardXp: number }[] = [
  { id: 'win_matches', target: 2, rewardXp: 75 },
  { id: 'play_matches', target: 3, rewardXp: 55 },
  { id: 'defend_cards', target: 10, rewardXp: 65 },
  { id: 'clean_rounds', target: 5, rewardXp: 70 },
  { id: 'non_trump_defend', target: 6, rewardXp: 75 },
  { id: 'play_52', target: 1, rewardXp: 85 },
];

const RANK_THRESHOLDS: readonly { minLevel: number; key: string }[] = [
  { minLevel: 15, key: 'rankGrandmaster' },
  { minLevel: 10, key: 'rankBaron' },
  { minLevel: 7, key: 'rankMaster' },
  { minLevel: 5, key: 'rankCardsharp' },
  { minLevel: 3, key: 'rankTactician' },
  { minLevel: 2, key: 'rankRegular' },
  { minLevel: 1, key: 'rankNovice' },
];

export function xpNeededForLevel(level: number): number {
  return 100 + Math.max(0, level - 1) * 50;
}

export function getLevelInfo(xp: number): LevelInfo {
  let remaining = Math.max(0, Math.floor(xp));
  let level = 1;
  while (remaining >= xpNeededForLevel(level)) {
    remaining -= xpNeededForLevel(level);
    level += 1;
  }
  const xpForNextLevel = xpNeededForLevel(level);
  const rankKey =
    RANK_THRESHOLDS.find((entry) => level >= entry.minLevel)?.key ?? 'rankNovice';
  return {
    level,
    rankKey,
    xpIntoLevel: remaining,
    xpForNextLevel,
    progressPct: Math.min(100, Math.round((remaining / xpForNextLevel) * 100)),
  };
}

export function isCosmeticUnlocked<T extends string>(
  item: CosmeticDef<T>,
  profile: PlayerProfile,
): boolean {
  const { level } = getLevelInfo(profile.xp);
  if (level >= item.unlockLevel) return true;
  if (item.unlockAchievement && profile.achievements[item.unlockAchievement] !== null) return true;
  return false;
}

export function todayKey(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function yesterdayKey(date = new Date()): string {
  const prev = new Date(date.getFullYear(), date.getMonth(), date.getDate() - 1);
  return todayKey(prev);
}

function buildDailyMissions(dateStr: string): DailyMissionState[] {
  let hash = 0;
  for (let i = 0; i < dateStr.length; i++) {
    hash = (hash * 31 + dateStr.charCodeAt(i)) >>> 0;
  }
  const pool = [...MISSION_TEMPLATES];
  const picked: DailyMissionState[] = [];
  for (let i = 0; i < 3; i++) {
    const idx = (hash + i * 7) % pool.length;
    const [tpl] = pool.splice(idx, 1);
    picked.push({
      id: tpl.id,
      progress: 0,
      target: tpl.target,
      rewardXp: tpl.rewardXp,
      completed: false,
    });
  }
  return picked;
}

export function createDefaultProfile(today = todayKey()): PlayerProfile {
  return {
    xp: 0,
    points: STARTING_POINTS,
    totalPointsEarned: STARTING_POINTS,
    totalPeeks: 0,
    matches: 0,
    wins: 0,
    losses: 0,
    draws: 0,
    currentStreak: 0,
    bestStreak: 0,
    dailyStreak: 0,
    lastPlayedDay: null,
    fastestWinRounds: null,
    bestMatchDefenses: 0,
    totalAttacks: 0,
    totalDefenses: 0,
    totalNonTrumpDefenses: 0,
    totalCleanDefenses: 0,
    totalPickups: 0,
    tutorialCompleted: false,
    modes: {
      '1v1': { matches: 0, wins: 0 },
      '3p': { matches: 0, wins: 0 },
      '4p_36': { matches: 0, wins: 0 },
      '4p_52': { matches: 0, wins: 0 },
    },
    achievements: {
      first_win: null,
      duelist: null,
      full_house_52: null,
      untouchable: null,
      iron_shield: null,
      sharp_trump: null,
      streak_5: null,
      scholar: null,
    },
    daily: {
      date: today,
      missions: buildDailyMissions(today),
    },
  };
}

export function refreshDailyIfNeeded(
  profile: PlayerProfile,
  today = todayKey(),
): PlayerProfile {
  if (profile.daily?.date === today && Array.isArray(profile.daily.missions) && profile.daily.missions.length === 3) {
    return profile;
  }
  return {
    ...profile,
    daily: {
      date: today,
      missions: buildDailyMissions(today),
    },
  };
}

export function loadProfile(): PlayerProfile {
  const today = todayKey();
  const base = createDefaultProfile(today);
  try {
    const raw = JSON.parse(localStorage.getItem(PROFILE_STORAGE_KEY) || 'null');
    if (!raw || typeof raw !== 'object') return base;
    const merged: PlayerProfile = {
      ...base,
      ...raw,
      points:
        typeof raw.points === 'number' && Number.isFinite(raw.points)
          ? Math.max(0, Math.floor(raw.points))
          : base.points,
      totalPointsEarned:
        typeof raw.totalPointsEarned === 'number' && Number.isFinite(raw.totalPointsEarned)
          ? Math.max(0, Math.floor(raw.totalPointsEarned))
          : base.totalPointsEarned,
      totalPeeks:
        typeof raw.totalPeeks === 'number' && Number.isFinite(raw.totalPeeks)
          ? Math.max(0, Math.floor(raw.totalPeeks))
          : 0,
      modes: {
        ...base.modes,
        ...(raw.modes && typeof raw.modes === 'object' ? raw.modes : {}),
      },
      achievements: {
        ...base.achievements,
        ...(raw.achievements && typeof raw.achievements === 'object' ? raw.achievements : {}),
      },
      daily:
        raw.daily &&
        typeof raw.daily === 'object' &&
        raw.daily.date === today &&
        Array.isArray(raw.daily.missions) &&
        raw.daily.missions.length === 3
          ? raw.daily
          : base.daily,
    };
    return merged;
  } catch {
    return base;
  }
}

export function saveProfile(profile: PlayerProfile): void {
  try {
    localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(profile));
  } catch {
    /* Ignore storage errors */
  }
}

export function modeKeyForState(state: GameState): ModeKey {
  const opps = state.hands.length - 1;
  if (opps <= 1) return '1v1';
  if (opps === 2) return '3p';
  return state.deckSize === 52 ? '4p_52' : '4p_36';
}

export function markTutorialCompleted(profile: PlayerProfile): {
  profile: PlayerProfile;
  unlockedScholar: boolean;
} {
  const fresh = refreshDailyIfNeeded(profile);
  const alreadyScholar = fresh.achievements.scholar !== null;
  if (fresh.tutorialCompleted && alreadyScholar) {
    return { profile: fresh, unlockedScholar: false };
  }
  const now = Date.now();
  const pointsBonus = alreadyScholar ? 0 : 30;
  const next: PlayerProfile = {
    ...fresh,
    tutorialCompleted: true,
    xp: fresh.xp + (alreadyScholar ? 0 : 45),
    points: fresh.points + pointsBonus,
    totalPointsEarned: fresh.totalPointsEarned + pointsBonus,
    achievements: {
      ...fresh.achievements,
      scholar: fresh.achievements.scholar ?? now,
    },
  };
  saveProfile(next);
  return { profile: next, unlockedScholar: !alreadyScholar };
}

export function spendPointsForPeek(
  rawProfile: PlayerProfile,
  cost = PEEK_CARD_COST,
): { ok: boolean; profile: PlayerProfile } {
  const profile = refreshDailyIfNeeded(rawProfile);
  if (profile.points < cost) {
    return { ok: false, profile };
  }
  const next: PlayerProfile = {
    ...profile,
    points: profile.points - cost,
    totalPeeks: profile.totalPeeks + 1,
  };
  saveProfile(next);
  return { ok: true, profile: next };
}

export function recordMatchOutcome(
  rawProfile: PlayerProfile,
  state: GameState,
  difficulty: Difficulty,
): { profile: PlayerProfile; summary: MatchSummaryReward } {
  const today = todayKey();
  const yest = yesterdayKey();
  const profile = refreshDailyIfNeeded(rawProfile, today);
  const levelBefore = getLevelInfo(profile.xp).level;

  const outcome: 'win' | 'lose' | 'draw' =
    state.result?.loser === null ? 'draw' : state.result?.loser === 0 ? 'lose' : 'win';
  const modeKey = modeKeyForState(state);
  const stats = state.stats;
  const durationSec = Math.max(1, Math.round((Date.now() - stats.startedAt) / 1000));

  const nextStreak =
    outcome === 'win' ? profile.currentStreak + 1 : outcome === 'lose' ? 0 : profile.currentStreak;
  const bestStreak = Math.max(profile.bestStreak, nextStreak);

  let nextDailyStreak = profile.dailyStreak;
  if (profile.lastPlayedDay === null) nextDailyStreak = 1;
  else if (profile.lastPlayedDay === yest) nextDailyStreak += 1;
  else if (profile.lastPlayedDay !== today) nextDailyStreak = 1;

  const modePrev = profile.modes[modeKey] ?? { matches: 0, wins: 0 };
  const nextModes: Record<ModeKey, ModeRecord> = {
    ...profile.modes,
    [modeKey]: {
      matches: modePrev.matches + 1,
      wins: modePrev.wins + (outcome === 'win' ? 1 : 0),
    },
  };

  // Evaluate Daily Missions
  const completedMissions: MissionKind[] = [];
  let missionBonus = 0;
  const nextMissions = profile.daily.missions.map((mission) => {
    if (mission.completed) return mission;
    let delta = 0;
    if (mission.id === 'win_matches' && outcome === 'win') delta = 1;
    else if (mission.id === 'play_matches') delta = 1;
    else if (mission.id === 'defend_cards') delta = stats.defensesPlayed;
    else if (mission.id === 'clean_rounds') delta = stats.cleanDefenses;
    else if (mission.id === 'non_trump_defend') delta = stats.nonTrumpDefenses;
    else if (mission.id === 'play_52' && modeKey === '4p_52') delta = 1;

    if (delta <= 0) return mission;
    const progress = Math.min(mission.target, mission.progress + delta);
    const completed = progress >= mission.target;
    if (completed) {
      completedMissions.push(mission.id);
      missionBonus += mission.rewardXp;
    }
    return { ...mission, progress, completed };
  });

  // Evaluate Achievements
  const now = Date.now();
  const nextAchievements = { ...profile.achievements };
  const unlockedAchievements: AchievementId[] = [];
  let achievementBonus = 0;

  const unlock = (id: AchievementId) => {
    if (nextAchievements[id] !== null) return;
    nextAchievements[id] = now;
    unlockedAchievements.push(id);
    const def = ACHIEVEMENTS.find((a) => a.id === id);
    if (def) achievementBonus += def.rewardXp;
  };

  if (outcome === 'win') unlock('first_win');
  if (nextModes['1v1'].wins >= 3) unlock('duelist');
  if (outcome === 'win' && modeKey === '4p_52') unlock('full_house_52');
  if (outcome === 'win' && stats.pickups === 0) unlock('untouchable');
  if (stats.maxRoundDefendedCards >= 4) unlock('iron_shield');
  if (
    outcome === 'win' &&
    stats.winningCard &&
    suit(stats.winningCard) === state.trump &&
    rank(stats.winningCard) === (state.deckSize === 52 ? '2' : '6')
  ) {
    unlock('sharp_trump');
  }
  if (bestStreak >= 5) unlock('streak_5');
  if (profile.tutorialCompleted) unlock('scholar');

  // XP & Points Breakdown
  const base = 25;
  const outcomeXp = outcome === 'win' ? 55 : outcome === 'draw' ? 25 : 5;
  const modeBonus =
    (modeKey === '3p' ? 15 : modeKey === '4p_36' ? 25 : modeKey === '4p_52' ? 40 : 0) +
    (difficulty === 'standard' && outcome === 'win' ? 15 : 0);
  const cleanBonus = outcome === 'win' && stats.pickups === 0 ? 20 : 0;
  const streakBonus = outcome === 'win' && nextStreak >= 2 ? Math.min(5, nextStreak) * 10 : 0;
  const totalXpGained =
    base + outcomeXp + modeBonus + cleanBonus + streakBonus + missionBonus + achievementBonus;

  const basePts = 10;
  const outcomePts = outcome === 'win' ? 35 : outcome === 'draw' ? 15 : 5;
  const modePts =
    (modeKey === '3p' ? 10 : modeKey === '4p_36' ? 15 : modeKey === '4p_52' ? 25 : 0) +
    (difficulty === 'standard' && outcome === 'win' ? 10 : 0);
  const cleanPts = outcome === 'win' && stats.pickups === 0 ? 15 : 0;
  const streakPts = outcome === 'win' && nextStreak >= 2 ? Math.min(5, nextStreak) * 5 : 0;
  const missionPts = completedMissions.length * 25;
  const achievementPts = unlockedAchievements.length * 35;
  const totalPointsGained =
    basePts + outcomePts + modePts + cleanPts + streakPts + missionPts + achievementPts;

  const nextProfile: PlayerProfile = {
    ...profile,
    xp: profile.xp + totalXpGained,
    points: profile.points + totalPointsGained,
    totalPointsEarned: profile.totalPointsEarned + totalPointsGained,
    matches: profile.matches + 1,
    wins: profile.wins + (outcome === 'win' ? 1 : 0),
    losses: profile.losses + (outcome === 'lose' ? 1 : 0),
    draws: profile.draws + (outcome === 'draw' ? 1 : 0),
    currentStreak: nextStreak,
    bestStreak,
    dailyStreak: nextDailyStreak,
    lastPlayedDay: today,
    fastestWinRounds:
      outcome === 'win'
        ? profile.fastestWinRounds === null
          ? state.round
          : Math.min(profile.fastestWinRounds, state.round)
        : profile.fastestWinRounds,
    bestMatchDefenses: Math.max(profile.bestMatchDefenses, stats.defensesPlayed),
    totalAttacks: profile.totalAttacks + stats.attacksPlayed,
    totalDefenses: profile.totalDefenses + stats.defensesPlayed,
    totalNonTrumpDefenses: profile.totalNonTrumpDefenses + stats.nonTrumpDefenses,
    totalCleanDefenses: profile.totalCleanDefenses + stats.cleanDefenses,
    totalPickups: profile.totalPickups + stats.pickups,
    modes: nextModes,
    achievements: nextAchievements,
    daily: {
      date: today,
      missions: nextMissions,
    },
  };

  saveProfile(nextProfile);

  const afterInfo = getLevelInfo(nextProfile.xp);

  return {
    profile: nextProfile,
    summary: {
      modeKey,
      outcome,
      rounds: state.round,
      durationSec,
      attacksPlayed: stats.attacksPlayed,
      defensesPlayed: stats.defensesPlayed,
      cleanDefenses: stats.cleanDefenses,
      pickups: stats.pickups,
      xpBreakdown: {
        base,
        outcome: outcomeXp,
        modeBonus,
        cleanBonus,
        streakBonus,
        missionBonus,
        achievementBonus,
        total: totalXpGained,
      },
      pointsGained: totalPointsGained,
      levelBefore,
      levelAfter: afterInfo.level,
      xpIntoLevel: afterInfo.xpIntoLevel,
      xpForNextLevel: afterInfo.xpForNextLevel,
      leveledUp: afterInfo.level > levelBefore,
      completedMissions,
      unlockedAchievements,
    },
  };
}
