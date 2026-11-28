import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import {
  legalMoves,
  newMatch,
  playMove,
  publicPosition,
  RANKS,
  resolveRound,
  suit,
  SUITS,
  validateMove,
  type CardId,
  type GameState,
  type Move,
} from './engine/game';
import { chooseMove } from './engine/ai';
import { lessonOutcome, lessons, lessonState } from './engine/tutorial';
import { languages, localeFor, translate } from './i18n';
import {
  loadSettings,
  saveSettings,
  type CardTheme,
  type LanguageCode,
  type Preferences,
} from './engine/settings';
import { gameplay, happyTime, initializePlatform, platformMuted } from './engine/platform';
import { setAudio, sound, unlockAudio } from './engine/audio';
import { BrandEmblem, UiIcon } from './components/Icons';
import { MenuView } from './components/MenuView';
import { LessonPanel } from './components/LessonPanel';
import { OpponentSeats, type SeatActionBadge } from './components/OpponentSeats';
import { TableArena } from './components/TableArena';
import { HandTray } from './components/HandTray';
import { GameModals, type ModalType } from './components/GameModals';
import { PlayingCard } from './components/PlayingCard';
import { preloadGameArt } from './assets/art';
import {
  animateCardThrow,
  animateDepartingSweep,
  animateHumanDealCards,
  animateOpponentDealBacks,
  captureTableSnapshots,
  type DepartingSnapshot,
} from './utils/cardFlight';

type Screen = 'menu' | 'game' | 'tutorial';

interface TutorialProgress {
  step: number;
  game: GameState;
  complete: boolean;
  feedback: string | null;
}

interface ActiveDragInfo {
  card: CardId;
  canPlay: boolean;
  startX: number;
  startY: number;
  x: number;
  y: number;
  active: boolean;
  arenaRect: DOMRect | null;
}

export default function App() {
  const [prefs, setPrefs] = useState<Preferences>(() => loadSettings());
  const [screen, setScreen] = useState<Screen>('menu');
  const [game, setGame] = useState<GameState | null>(null);
  const [tutorial, setTutorial] = useState<TutorialProgress | null>(null);
  const [modal, setModal] = useState<ModalType>(null);
  const [themePreview, setThemePreview] = useState<CardTheme | null>(null);
  const [focusLangOnModal, setFocusLangOnModal] = useState(false);

  const [selection, setSelection] = useState<CardId | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [hint, setHint] = useState<string | null>(null);
  const [shakingCard, setShakingCard] = useState<CardId | null>(null);
  const [seatBadge, setSeatBadge] = useState<SeatActionBadge | null>(null);
  const [draggingCard, setDraggingCard] = useState<CardId | null>(null);

  const tipsRef = useRef(false);
  const seenHintsRef = useRef<Set<string>>(new Set());
  const badgeSeqRef = useRef(0);
  const badgeTimerRef = useRef<number | undefined>(undefined);
  const shakeTimerRef = useRef<number | undefined>(undefined);
  const aiTimerRef = useRef<number | undefined>(undefined);
  const didDragRef = useRef(false);

  // Zero-rerender drag refs
  const dragInfoRef = useRef<ActiveDragInfo | null>(null);
  const lastOverRef = useRef(false);
  const rafRef = useRef<number | undefined>(undefined);
  const ghostRef = useRef<HTMLDivElement | null>(null);

  // Card flight refs
  const shellRef = useRef<HTMLDivElement | null>(null);
  const flightLayerRef = useRef<HTMLDivElement | null>(null);
  const pendingSourceRectRef = useRef<DOMRect | null>(null);
  const pendingSnapshotsRef = useRef<DepartingSnapshot[]>([]);
  const lastAnimatedGameRef = useRef<GameState | null>(null);

  const arenaRef = useRef<HTMLElement | null>(null);
  const lessonTitleRef = useRef<HTMLHeadingElement | null>(null);
  const lessonNextRef = useRef<HTMLButtonElement | null>(null);
  const confirmBtnRef = useRef<HTMLButtonElement | null>(null);

  const locale = localeFor(prefs);
  const t = useCallback(
    (key: string, vars?: Record<string, string | number>) => translate(locale, key, vars),
    [locale],
  );

  // Reduced motion check (OS + manual preference)
  const [osReduced, setOsReduced] = useState(
    () =>
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  );
  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = () => setOsReduced(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);
  const reduced = prefs.reduced || osReduced;

  // Keep <html lang> in sync
  useEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);

  // Audio sync
  const syncAudio = useCallback(
    (currentPrefs = prefs, currentModal = modal) => {
      setAudio(currentPrefs.sound && !platformMuted() && !document.hidden && !currentModal);
    },
    [prefs, modal],
  );

  useEffect(() => {
    syncAudio();
  }, [syncAudio]);

  // CrazyGames gameplay signal
  const isPlaying =
    screen === 'tutorial' || (screen === 'game' && Boolean(game) && !game?.result);
  useEffect(() => {
    gameplay(isPlaying && !modal);
  }, [isPlaying, modal]);

  // Platform initialization & eager background art decoding
  useEffect(() => {
    preloadGameArt();
    initializePlatform(
      (detectedLocale) => {
        setPrefs((prev) => {
          if (prev.chosenLanguage) return prev;
          const [lang, script] = detectedLocale.split(/[-_]/);
          if (lang in languages) {
            const next: Preferences = {
              ...prev,
              language: lang as LanguageCode,
              script: lang === 'sr' && script === 'Latn' ? 'lat' : prev.script,
            };
            saveSettings(next);
            return next;
          }
          return prev;
        });
      },
      () => syncAudio(),
    );
  }, [syncAudio]);

  const triggerShake = useCallback((card: CardId) => {
    window.clearTimeout(shakeTimerRef.current);
    setShakingCard(card);
    shakeTimerRef.current = window.setTimeout(() => setShakingCard(null), 260);
  }, []);

  const showSeatAction = useCallback((seat: number, key: 'passed' | 'took') => {
    window.clearTimeout(badgeTimerRef.current);
    badgeSeqRef.current += 1;
    setSeatBadge({ seat, key, seq: badgeSeqRef.current });
    badgeTimerRef.current = window.setTimeout(() => {
      setSeatBadge(null);
    }, 1450);
  }, []);

  const computeHintForTurn = useCallback(
    (state: GameState, currentPrefs: Preferences): string | null => {
      if (!tipsRef.current || !currentPrefs.hints || state.actor !== 0) return null;
      const key =
        state.phase === 'open' ? 'hintOpen' : state.phase === 'defend' ? 'hintDefend' : 'hintOffer';
      if (!seenHintsRef.current.has(key)) {
        seenHintsRef.current.add(key);
        return key;
      }
      return null;
    },
    [],
  );

  const startMatch = useCallback(
    ({ guided = false }: { guided?: boolean } = {}) => {
      unlockAudio();
      const willUseTips = guided || (prefs.completed && !prefs.firstMatch);
      tipsRef.current = willUseTips;
      seenHintsRef.current = new Set();

      let nextPrefs = prefs;
      if (prefs.completed && !prefs.firstMatch) {
        nextPrefs = { ...prefs, firstMatch: true };
        setPrefs(nextPrefs);
        saveSettings(nextPrefs);
      }

      pendingSnapshotsRef.current = [];
      pendingSourceRectRef.current = null;
      const freshGame = newMatch({ opponents: nextPrefs.opponents });
      setGame(freshGame);
      setScreen('game');
      setModal(null);
      setThemePreview(null);
      setSelection(null);
      setFeedback(null);
      setSeatBadge(null);
      setHint(computeHintForTurn(freshGame, nextPrefs));
      sound('deal');
    },
    [prefs, computeHintForTurn],
  );

  const startLesson = useCallback((step: number) => {
    unlockAudio();
    pendingSnapshotsRef.current = [];
    pendingSourceRectRef.current = null;
    setScreen('tutorial');
    setTutorial({
      step,
      game: lessonState(step),
      complete: false,
      feedback: null,
    });
    setSelection(null);
    setFeedback(null);
    setModal(null);
    setSeatBadge(null);
    window.setTimeout(() => lessonTitleRef.current?.focus({ preventScroll: true }), 0);
  }, []);

  const leaveTutorial = useCallback(
    (completedAll: boolean) => {
      if (completedAll && !prefs.completed) {
        const nextPrefs = { ...prefs, completed: true };
        setPrefs(nextPrefs);
        saveSettings(nextPrefs);
      }
      if (game && !game.result) {
        setScreen('game');
        setModal(null);
        setSelection(null);
        setFeedback(null);
      } else {
        startMatch({ guided: completedAll });
      }
    },
    [prefs, game, startMatch],
  );

  const advanceGame = useCallback(
    (nextState: GameState) => {
      setGame((prev) => {
        if (prev === nextState) return prev;
        return nextState;
      });
      setSelection(null);
      setFeedback(null);

      if (nextState.event.seat && nextState.event.seat > 0) {
        if (nextState.event.type === 'pass') showSeatAction(nextState.event.seat, 'passed');
        else if (nextState.event.type === 'take') showSeatAction(nextState.event.seat, 'took');
      }

      sound(nextState.event.type);

      if (nextState.result) {
        setHint(null);
        setModal('result');
        sound(nextState.result.loser === 0 ? 'lose' : 'win');
        if (nextState.result.loser !== null && nextState.result.loser !== 0) {
          happyTime();
        }
      } else {
        setHint(computeHintForTurn(nextState, prefs));
      }
    },
    [prefs, computeHintForTurn, showSeatAction],
  );

  // AI & Round Resolution Scheduling
  useEffect(() => {
    window.clearTimeout(aiTimerRef.current);

    const scheduleTurn = () => {
      if (screen !== 'game' || modal || document.hidden || !game || game.phase === 'finished') {
        return;
      }
      if (game.actor === 0) return;

      const isFast = prefs.speed === 'fast';
      const delay =
        game.phase === 'resolve'
          ? isFast
            ? 560
            : 1050
          : isFast
            ? 420 + Math.random() * 160
            : 760 + Math.random() * 320;

      aiTimerRef.current = window.setTimeout(() => {
        if (document.hidden || modal || screen !== 'game') return;
        if (game.phase === 'resolve') {
          pendingSnapshotsRef.current = captureTableSnapshots(shellRef.current);
          advanceGame(resolveRound(game));
        } else {
          const move = chooseMove(publicPosition(game), prefs.difficulty);
          advanceGame(playMove(game, game.actor!, move));
        }
      }, delay);
    };

    scheduleTurn();

    const onVisChange = () => {
      window.clearTimeout(aiTimerRef.current);
      syncAudio();
      if (!document.hidden) scheduleTurn();
    };
    document.addEventListener('visibilitychange', onVisChange);
    return () => {
      window.clearTimeout(aiTimerRef.current);
      document.removeEventListener('visibilitychange', onVisChange);
    };
  }, [screen, modal, game, prefs.difficulty, prefs.speed, advanceGame, syncAudio]);

  // Active state depending on game vs tutorial
  const learning = screen === 'tutorial';
  const activeGame = learning ? tutorial?.game ?? null : game;
  const activeLesson = learning && tutorial ? lessons[tutorial.step] : null;
  const neededMove = activeLesson?.move ?? null;

  // GPU Compositor FLIP / Card Flight animations whenever activeGame transitions
  useLayoutEffect(() => {
    if (!activeGame || screen === 'menu') {
      lastAnimatedGameRef.current = null;
      return;
    }
    if (lastAnimatedGameRef.current === activeGame) return;
    lastAnimatedGameRef.current = activeGame;

    if (reduced || !shellRef.current) {
      pendingSnapshotsRef.current = [];
      pendingSourceRectRef.current = null;
      return;
    }

    const root = shellRef.current;
    const event = activeGame.event;
    const fast = prefs.speed === 'fast';

    if (event.type === 'deal') {
      const stockEl = root.querySelector<HTMLElement>('[data-zone="stock"] .pile-visual');
      const stockRect = stockEl?.getBoundingClientRect() ?? null;
      animateHumanDealCards(root, activeGame.hands[0], stockRect, {
        duration: fast ? 240 : 380,
        stagger: fast ? 42 : 72,
      });
      const seatCounts = activeGame.hands.slice(1).map((hand, idx) => {
        const seat = idx + 1;
        const rect = root.querySelector<HTMLElement>(`[data-seat="${seat}"]`)?.getBoundingClientRect() ?? null;
        return { seat, count: hand.length, rect };
      });
      animateOpponentDealBacks(flightLayerRef.current, stockRect, seatCounts, {
        duration: fast ? 220 : 340,
        stagger: fast ? 30 : 52,
      });
    } else if ((event.type === 'attack' || event.type === 'defend') && event.card) {
      const targetCard = root.querySelector<HTMLElement>(`[data-table-card="${event.card}"]`);
      let fromRect = event.seat === 0 ? pendingSourceRectRef.current : null;
      if (!fromRect && event.seat !== undefined && event.seat > 0) {
        fromRect =
          root.querySelector<HTMLElement>(`[data-seat="${event.seat}"]`)?.getBoundingClientRect() ??
          null;
      } else if (!fromRect && event.seat === 0) {
        fromRect =
          root
            .querySelector<HTMLElement>(`[data-hand-card="${event.card}"]`)
            ?.getBoundingClientRect() ?? null;
      }
      animateCardThrow(targetCard, fromRect, {
        duration: fast ? 220 : 340,
        isHuman: event.seat === 0,
        tiltDeg: event.type === 'defend' ? 8 : 0,
      });
    } else if (event.type === 'cleared' || event.type === 'pickedUp') {
      const snapshots = pendingSnapshotsRef.current;
      let destRect: DOMRect | null = null;
      if (event.type === 'cleared') {
        destRect =
          root.querySelector<HTMLElement>('[data-zone="discard"] .pile-visual')?.getBoundingClientRect() ??
          null;
      } else if (event.seat === 0) {
        destRect = root.querySelector<HTMLElement>('[data-zone="hand"]')?.getBoundingClientRect() ?? null;
      } else if (event.seat !== undefined) {
        destRect =
          root.querySelector<HTMLElement>(`[data-seat="${event.seat}"]`)?.getBoundingClientRect() ??
          null;
      }

      animateDepartingSweep(flightLayerRef.current, snapshots, destRect, {
        toDiscard: event.type === 'cleared',
        duration: fast ? 280 : 440,
        isHumanReceiver: event.seat === 0,
      });

      // Animate newly drawn cards from stock slightly after table sweep begins
      if (event.draw) {
        const stockRect =
          root.querySelector<HTMLElement>('[data-zone="stock"] .pile-visual')?.getBoundingClientRect() ??
          null;
        const refillDelay = fast ? 70 : 140;
        if (event.draw[0]?.length) {
          animateHumanDealCards(root, event.draw[0], stockRect, {
            duration: fast ? 230 : 340,
            stagger: fast ? 42 : 68,
            delayOffset: refillDelay,
          });
        }
        const seatDraws = event.draw.slice(1).map((cards, idx) => {
          const seat = idx + 1;
          const rect =
            root.querySelector<HTMLElement>(`[data-seat="${seat}"]`)?.getBoundingClientRect() ??
            null;
          return { seat, count: cards.length, rect };
        });
        animateOpponentDealBacks(flightLayerRef.current, stockRect, seatDraws, {
          duration: fast ? 220 : 310,
          stagger: fast ? 34 : 52,
          delayOffset: refillDelay,
        });
      }
    }

    pendingSnapshotsRef.current = [];
    pendingSourceRectRef.current = null;
  }, [activeGame, screen, reduced, prefs.speed]);

  const humanCanAct = useMemo(() => {
    if (!activeGame) return false;
    return activeGame.actor === 0 && (!learning || Boolean(neededMove && !tutorial?.complete));
  }, [activeGame, learning, neededMove, tutorial?.complete]);

  const activeMoves = useMemo<Move[]>(() => {
    if (!activeGame || !humanCanAct) return [];
    return legalMoves(activeGame, 0).filter((move) => !learning || neededMove === move.type);
  }, [activeGame, humanCanAct, learning, neededMove]);

  const submitMove = useCallback(
    (
      type: 'attack' | 'defend' | 'take' | 'pass' | 'confirm',
      cardOverride?: CardId,
      sourceRectOverride?: DOMRect | null,
    ) => {
      if (modal || document.hidden || !activeGame) return;
      unlockAudio();
      const resolvedType =
        type === 'confirm' ? (activeGame.phase === 'defend' ? 'defend' : 'attack') : type;
      const moveCard =
        resolvedType === 'attack' || resolvedType === 'defend'
          ? (cardOverride ?? selection ?? undefined)
          : undefined;

      const move: Move = { type: resolvedType, card: moveCard };
      const error = validateMove(activeGame, 0, move);
      if (error) {
        if (moveCard) triggerShake(moveCard);
        sound('error');
        if (learning && tutorial) {
          setTutorial({ ...tutorial, feedback: error });
        } else {
          setFeedback(error);
        }
        return;
      }

      if (moveCard) {
        if (sourceRectOverride) {
          pendingSourceRectRef.current = sourceRectOverride;
        } else {
          pendingSourceRectRef.current =
            shellRef.current
              ?.querySelector<HTMLElement>(`[data-hand-card="${moveCard}"]`)
              ?.getBoundingClientRect() ?? null;
        }
      }

      if (!learning) {
        advanceGame(playMove(activeGame, 0, move));
        return;
      }

      if (!tutorial || !activeLesson || tutorial.complete || resolvedType !== activeLesson.move) {
        return;
      }

      const nextTutGame = lessonOutcome(activeGame, move);
      const successMsg =
        resolvedType === 'take'
          ? 'successTake'
          : resolvedType === 'defend'
            ? suit(move.card ?? '') === activeGame.trump
              ? 'successTrump'
              : 'successSame'
            : activeGame.phase === 'open'
              ? 'successAttack'
              : 'successThrow';

      setTutorial({
        ...tutorial,
        game: nextTutGame,
        complete: true,
        feedback: successMsg,
      });
      setSelection(null);
      sound(resolvedType);
      window.setTimeout(() => lessonNextRef.current?.focus({ preventScroll: true }), 0);
    },
    [modal, activeGame, selection, learning, tutorial, activeLesson, advanceGame, triggerShake],
  );

  const handleCardClick = useCallback(
    (card: CardId) => {
      if (didDragRef.current) {
        didDragRef.current = false;
        return;
      }
      if (!activeGame || !humanCanAct) return;
      unlockAudio();
      const type = activeGame.phase === 'defend' ? 'defend' : 'attack';
      const error = validateMove(activeGame, 0, { type, card });

      if (error) {
        sound('error');
        triggerShake(card);
        if (learning && tutorial) {
          setTutorial({ ...tutorial, feedback: error });
        } else {
          setFeedback(error);
        }
        setSelection(null);
        return;
      }

      if ((prefs.quickPlay && !learning) || selection === card) {
        submitMove(type, card);
        return;
      }

      if (learning && tutorial) {
        setTutorial({ ...tutorial, feedback: null });
      } else {
        setFeedback(null);
      }
      setSelection(card);
      sound('select');
    },
    [activeGame, humanCanAct, learning, tutorial, prefs.quickPlay, selection, submitMove, triggerShake],
  );

  const activeGameRef = useRef<GameState | null>(activeGame);
  const submitMoveRef = useRef(submitMove);
  useEffect(() => {
    activeGameRef.current = activeGame;
    submitMoveRef.current = submitMove;
  });

  const handleConfirm = useCallback(() => submitMoveRef.current('confirm'), []);
  const handleTake = useCallback(() => submitMoveRef.current('take'), []);
  const handlePass = useCallback(() => submitMoveRef.current('pass'), []);
  const handleHideHint = useCallback(() => setHint(null), []);

  // Zero-rerender Pointer Drag & Drop
  const handleCardPointerDown = useCallback(
    (card: CardId, e: React.PointerEvent<HTMLButtonElement>) => {
      if (e.button !== 0 || !humanCanAct || !activeGame) return;
      didDragRef.current = false;
      lastOverRef.current = false;
      const canPlay = activeMoves.some((move) => move.card === card);
      dragInfoRef.current = {
        card,
        canPlay,
        startX: e.clientX,
        startY: e.clientY,
        x: e.clientX,
        y: e.clientY,
        active: false,
        arenaRect: arenaRef.current ? arenaRef.current.getBoundingClientRect() : null,
      };
    },
    [humanCanAct, activeGame, activeMoves],
  );

  useEffect(() => {
    const pad = 28;
    const isHit = (x: number, y: number, rect: DOMRect | null) =>
      Boolean(
        rect &&
          x >= rect.left - pad &&
          x <= rect.right + pad &&
          y >= rect.top - pad &&
          y <= rect.bottom + pad,
      );

    const updateGhostPosition = () => {
      rafRef.current = undefined;
      const info = dragInfoRef.current;
      const ghost = ghostRef.current;
      if (!info || !info.active || !ghost) return;
      ghost.style.transform = `translate3d(${info.x}px, ${info.y}px, 0) translate(-50%, -62%) rotate(-3deg) scale(1.06)`;
    };

    const onPointerMove = (e: PointerEvent) => {
      const info = dragInfoRef.current;
      if (!info) return;

      info.x = e.clientX;
      info.y = e.clientY;

      if (!info.active) {
        const dist = Math.hypot(e.clientX - info.startX, e.clientY - info.startY);
        if (dist <= 6) return;
        info.active = true;
        didDragRef.current = true;
        if (arenaRef.current) {
          info.arenaRect = arenaRef.current.getBoundingClientRect();
        }
        if (ghostRef.current) {
          ghostRef.current.style.transform = `translate3d(${info.x}px, ${info.y}px, 0) translate(-50%, -62%) rotate(-3deg) scale(1.06)`;
        }
        setDraggingCard(info.card);
      }

      const nowOver = info.canPlay && isHit(e.clientX, e.clientY, info.arenaRect);
      if (nowOver !== lastOverRef.current) {
        lastOverRef.current = nowOver;
        arenaRef.current?.classList.toggle('drop-active', nowOver);
      }

      if (rafRef.current === undefined) {
        rafRef.current = window.requestAnimationFrame(updateGhostPosition);
      }
    };

    const onPointerUp = (e: PointerEvent) => {
      const info = dragInfoRef.current;
      if (!info) return;

      if (rafRef.current !== undefined) {
        window.cancelAnimationFrame(rafRef.current);
        rafRef.current = undefined;
      }

      arenaRef.current?.classList.remove('drop-active');

      const curGame = activeGameRef.current;
      if (info.active && curGame) {
        const rect = info.arenaRect ?? (arenaRef.current ? arenaRef.current.getBoundingClientRect() : null);
        if (isHit(e.clientX, e.clientY, rect)) {
          const ghostRect = ghostRef.current?.getBoundingClientRect() ?? null;
          const type = curGame.phase === 'defend' ? 'defend' : 'attack';
          submitMoveRef.current(type, info.card, ghostRect);
        }
      }

      dragInfoRef.current = null;
      lastOverRef.current = false;
      setDraggingCard(null);
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerUp);
    return () => {
      if (rafRef.current !== undefined) window.cancelAnimationFrame(rafRef.current);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerUp);
    };
  }, []);

  const closeModal = useCallback(() => {
    if (!modal || modal === 'result') return;
    setThemePreview(null);
    setFocusLangOnModal(false);
    setModal(modal === 'confirmNew' && screen === 'game' ? 'pause' : null);
  }, [modal, screen]);

  const updatePref = useCallback(<K extends keyof Preferences>(key: K, value: Preferences[K]) => {
    setPrefs((prev) => {
      const next = { ...prev, [key]: value };
      saveSettings(next);
      return next;
    });
    if (key === 'hints' && !value) setHint(null);
  }, []);

  const toggleSort = useCallback(() => {
    updatePref('sortBy', prefs.sortBy === 'suit' ? 'rank' : 'suit');
    sound('select');
  }, [prefs.sortBy, updatePref]);

  const handleSelectOpponents = useCallback(
    (count: 1 | 2 | 3) => {
      updatePref('opponents', count);
      sound('select');
    },
    [updatePref],
  );

  // Keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (modal) {
          closeModal();
        } else if (screen === 'game') {
          setModal('pause');
        } else if (screen === 'tutorial') {
          setModal('lessonMenu');
        }
        return;
      }

      if (modal || screen === 'menu' || !activeGame) return;
      const targetTag = (e.target as HTMLElement)?.tagName;
      if (targetTag === 'INPUT' || targetTag === 'SELECT') return;

      if (e.key === 's' || e.key === 'S') {
        toggleSort();
        return;
      }

      if (!humanCanAct) return;

      if ((e.key === 't' || e.key === 'T') && activeMoves.some((m) => m.type === 'take')) {
        e.preventDefault();
        submitMove('take');
        return;
      }

      if ((e.key === 'p' || e.key === 'P') && activeMoves.some((m) => m.type === 'pass')) {
        e.preventDefault();
        submitMove('pass');
        return;
      }

      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
        const sortedCards = [...activeGame.hands[0]].sort((a, b) =>
          prefs.sortBy === 'rank'
            ? Number(suit(a) === activeGame.trump) - Number(suit(b) === activeGame.trump) ||
              RANKS.indexOf(a.slice(0, -1) as (typeof RANKS)[number]) -
                RANKS.indexOf(b.slice(0, -1) as (typeof RANKS)[number])
            : Number(suit(a) === activeGame.trump) - Number(suit(b) === activeGame.trump) ||
              SUITS.indexOf(suit(a)) - SUITS.indexOf(suit(b)) ||
              RANKS.indexOf(a.slice(0, -1) as (typeof RANKS)[number]) -
                RANKS.indexOf(b.slice(0, -1) as (typeof RANKS)[number]),
        );
        const legalList = sortedCards.filter((c) => activeMoves.some((m) => m.card === c));
        if (!legalList.length) return;
        e.preventDefault();
        const curIdx = selection ? legalList.indexOf(selection) : -1;
        const delta = e.key === 'ArrowRight' ? 1 : -1;
        const nextIdx =
          curIdx === -1
            ? delta > 0
              ? 0
              : legalList.length - 1
            : (curIdx + delta + legalList.length) % legalList.length;
        setSelection(legalList[nextIdx]);
        sound('select');
        return;
      }

      if ((e.key === 'Enter' || e.key === ' ') && selection && targetTag !== 'BUTTON') {
        e.preventDefault();
        submitMove('confirm');
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    modal,
    screen,
    activeGame,
    humanCanAct,
    activeMoves,
    selection,
    prefs.sortBy,
    closeModal,
    submitMove,
    toggleSort,
  ]);

  const activeTheme = themePreview ?? prefs.theme;
  const selectedMoveType =
    activeMoves.find((move) => move.card && move.card === selection)?.type ?? null;
  const draggingLegal = Boolean(
    draggingCard && activeMoves.some((move) => move.card === draggingCard),
  );

  return (
    <main id="app">
      <div
        ref={shellRef}
        className="shell"
        data-theme={activeTheme}
        data-reduced={reduced ? 'true' : undefined}
      >
        {screen === 'menu' ? (
          <MenuView
            t={t}
            language={prefs.language}
            opponents={prefs.opponents}
            soundEnabled={prefs.sound}
            canResume={Boolean(game && !game.result)}
            onPlay={() => startMatch()}
            onResume={() => {
              unlockAudio();
              setScreen('game');
              setModal(null);
            }}
            onNewMatch={() => setModal('confirmNew')}
            onSelectOpponents={handleSelectOpponents}
            onTutorial={() => startLesson(0)}
            onGuided={() => startMatch({ guided: true })}
            onRules={() => setModal('rules')}
            onSettings={(focusLang) => {
              setThemePreview(prefs.theme);
              setFocusLangOnModal(Boolean(focusLang));
              setModal('settings');
            }}
            onToggleSound={() => {
              const nextSound = !prefs.sound;
              updatePref('sound', nextSound);
              setAudio(nextSound && !platformMuted() && !document.hidden);
              if (nextSound) {
                unlockAudio();
                sound('select');
              }
            }}
          />
        ) : activeGame ? (
          <section
            className={`game felt ${learning ? 'learning' : ''} ${activeGame.hands.length === 4 ? 'is-four-seat' : activeGame.hands.length === 3 ? 'is-three-seat' : 'is-two-seat'}`.trim()}
            data-highlight={activeLesson?.focus}
          >
            <div className="table-border" aria-hidden="true" />
            <header className="game-header">
              <button
                type="button"
                className="btn utility"
                data-act={learning ? 'lessonMenu' : 'pause'}
                title={t(learning ? 'tutorial' : 'pause')}
                aria-label={t(learning ? 'tutorial' : 'pause')}
                onClick={() => setModal(learning ? 'lessonMenu' : 'pause')}
              >
                <UiIcon name={learning ? 'menu' : 'pause'} />
              </button>

              <div className="game-brand">
                <BrandEmblem />
                <span>Durak</span>
                <span className="header-round-sep" aria-hidden="true">·</span>
                <span className="round-label tabular-nums">
                  {t('round', { n: activeGame.round })}
                </span>
              </div>

              <div className="game-nav">
                <button
                  type="button"
                  className="btn utility"
                  title={t('rules')}
                  aria-label={t('rules')}
                  onClick={() => setModal('rules')}
                >
                  <UiIcon name="book" />
                </button>
                <button
                  type="button"
                  className="btn utility"
                  title={t('settings')}
                  aria-label={t('settings')}
                  onClick={() => {
                    setThemePreview(prefs.theme);
                    setFocusLangOnModal(false);
                    setModal('settings');
                  }}
                >
                  <UiIcon name="gear" />
                </button>
              </div>
            </header>

            {learning && tutorial && (
              <LessonPanel
                t={t}
                step={tutorial.step}
                complete={tutorial.complete}
                feedback={tutorial.feedback}
                titleRef={lessonTitleRef}
                nextBtnRef={lessonNextRef}
                onBack={() => startLesson(Math.max(0, tutorial.step - 1))}
                onUndo={() => startLesson(tutorial.step)}
                onNext={() => {
                  if (lessons[tutorial.step].move && !tutorial.complete) return;
                  if (tutorial.step === lessons.length - 1) {
                    leaveTutorial(true);
                  } else {
                    startLesson(tutorial.step + 1);
                  }
                }}
              />
            )}

            <div
              className={`playfield ${activeGame.hands.length === 4 ? 'has-three-opp' : activeGame.hands.length === 3 ? 'has-two-opp' : 'has-one-opp'}`}
            >
              <OpponentSeats t={t} game={activeGame} seatBadge={seatBadge} />

              <TableArena
                t={t}
                game={activeGame}
                selectedMoveType={
                  selectedMoveType === 'attack' || selectedMoveType === 'defend'
                    ? selectedMoveType
                    : null
                }
                draggingCard={draggingCard}
                draggingLegal={draggingLegal}
                arenaRef={arenaRef}
                onConfirmTableTarget={handleConfirm}
              />
            </div>

            <HandTray
              t={t}
              game={activeGame}
              learning={learning}
              humanCanAct={humanCanAct}
              neededLessonMove={neededMove}
              moves={activeMoves}
              selection={selection}
              feedback={learning ? null : feedback}
              hint={hint}
              sortBy={prefs.sortBy}
              quickPlay={prefs.quickPlay}
              draggingCard={draggingCard}
              shakingCard={shakingCard}
              confirmBtnRef={confirmBtnRef}
              onCardClick={handleCardClick}
              onCardPointerDown={handleCardPointerDown}
              onConfirm={handleConfirm}
              onTake={handleTake}
              onPass={handlePass}
              onHideHint={handleHideHint}
              onToggleSort={toggleSort}
            />
          </section>
        ) : null}

        <GameModals
          t={t}
          modal={modal}
          prefs={prefs}
          themePreview={themePreview}
          loser={game?.result?.loser ?? null}
          focusLanguageOnOpen={focusLangOnModal}
          onClose={closeModal}
          onUpdatePref={updatePref}
          onPreviewTheme={setThemePreview}
          onSaveSettings={() => {
            if (themePreview) {
              updatePref('theme', themePreview);
            }
            closeModal();
          }}
          onStartNewMatch={() => startMatch()}
          onOpenConfirmNew={() => setModal('confirmNew')}
          onRematch={() => startMatch()}
          onGoMenu={() => {
            setScreen('menu');
            setModal(null);
            setSelection(null);
            setFeedback(null);
          }}
          onLessonRestart={() => startLesson(0)}
          onLessonSkip={() => leaveTutorial(false)}
        />

        {/* Dedicated GPU flight overlay layer */}
        <div ref={flightLayerRef} className="flight-layer" aria-hidden="true" />

        {/* Zero-rerender floating drag ghost */}
        <div
          ref={ghostRef}
          className="drag-ghost"
          style={{
            visibility: draggingCard ? 'visible' : 'hidden',
            opacity: draggingCard ? 1 : 0,
          }}
          aria-hidden="true"
        >
          {draggingCard && (
            <PlayingCard card={draggingCard} className={draggingLegal ? 'legal' : ''} />
          )}
        </div>
      </div>
    </main>
  );
}
