import React, { useMemo } from 'react';
import { RANKS, rank, suit, SUITS, type CardId, type GameState, type Move } from '../engine/game';
import { PEEK_CARD_COST } from '../engine/progression';
import type { HandSort } from '../engine/settings';
import { PlayingCard } from './PlayingCard';
import { UiIcon } from './Icons';
import { seatNameKeys } from '../i18n';
import type { LocaleKey } from '../locales/en';

interface HandTrayProps {
  t: (key: LocaleKey | string, vars?: Record<string, string | number>) => string;
  game: GameState;
  learning: boolean;
  humanCanAct: boolean;
  neededLessonMove?: string | null;
  moves: Move[];
  selection: CardId | null;
  feedback: string | null;
  hint: string | null;
  sortBy: HandSort;
  quickPlay: boolean;
  draggingCard: CardId | null;
  shakingCard: CardId | null;
  confirmBtnRef?: React.RefObject<HTMLButtonElement | null>;
  onCardClick: (card: CardId, viaPointer?: boolean) => void;
  onCardPointerDown: (card: CardId, e: React.PointerEvent<HTMLButtonElement>) => void;
  onConfirm: () => void;
  onTake: () => void;
  onPass: () => void;
  onHideHint: () => void;
  onToggleSort: () => void;
}

export function sortHand(hand: CardId[], trump: GameState['trump'], sortBy: HandSort): CardId[] {
  return [...hand].sort((a, b) => {
    const trumpDiff = Number(suit(a) === trump) - Number(suit(b) === trump);
    const suitDiff = SUITS.indexOf(suit(a)) - SUITS.indexOf(suit(b));
    const rankDiff = RANKS.indexOf(rank(a)) - RANKS.indexOf(rank(b));
    return trumpDiff || (sortBy === 'rank' ? rankDiff || suitDiff : suitDiff || rankDiff);
  });
}

function getStatusText(
  t: (key: LocaleKey | string, vars?: Record<string, string | number>) => string,
  game: GameState,
  learning: boolean,
): [string, string] {
  if (game.phase === 'finished' && game.result) {
    return [
      t(game.result.loser === null ? 'draw' : game.result.loser === 0 ? 'lose' : 'win'),
      '',
    ];
  }
  if (game.phase === 'resolve') {
    return [
      game.taking
        ? game.defender === 0
          ? t('pickingYou')
          : t('picking', { name: t(seatNameKeys[game.defender]) })
        : t('clearing'),
      '',
    ];
  }
  if (learning && game.actor !== null && game.actor > 0) {
    return [
      `${t(seatNameKeys[game.actor])} · ${t(game.actor === game.defender ? 'covering' : 'leading')}`,
      '',
    ];
  }
  if (game.actor !== 0) {
    return [
      game.actor !== null ? t('acting', { name: t(seatNameKeys[game.actor]) }) : '',
      !game.deck.length ? t('noStock') : '',
    ];
  }
  if (game.phase === 'open') return [t('openStatus'), t('openHelp')];
  if (game.phase === 'defend') return [t('defendStatus'), t('defendHelp')];
  return [t(game.phase === 'taking' ? 'takingStatus' : 'offerStatus'), t('offerHelp')];
}

export const HandTray = React.memo(function HandTray({
  t,
  game,
  learning,
  humanCanAct,
  neededLessonMove,
  moves,
  selection,
  feedback,
  hint,
  sortBy,
  quickPlay,
  draggingCard,
  shakingCard,
  confirmBtnRef,
  onCardClick,
  onCardPointerDown,
  onConfirm,
  onTake,
  onPass,
  onHideHint,
  onToggleSort,
}: HandTrayProps) {
  const sorted = useMemo(
    () => sortHand(game.hands[0], game.trump, sortBy),
    [game.hands, game.trump, sortBy],
  );

  const cardMoveType =
    moves.find((move) => move.card)?.type ??
    (humanCanAct && neededLessonMove === 'defend' ? 'defend' : null);
  const selectedMove = moves.find((move) => move.card && move.card === selection);
  const canTake = moves.some((move) => move.type === 'take');
  const canPass = moves.some((move) => move.type === 'pass');
  const hasAnyCardMove = moves.some((move) => Boolean(move.card));
  const [heading, help] = getStatusText(t, game, learning);

  const hintKey =
    game.phase === 'defend' ? 'hintDefend' : game.phase === 'open' ? 'hintOpen' : 'hintOffer';
  const showHint = !learning && humanCanAct && hint === hintKey && !feedback;

  const sublineMode = feedback
    ? 'error'
    : showHint
      ? 'hint'
      : humanCanAct && game.phase === 'defend' && !hasAnyCardMove && !learning
        ? 'warn'
        : 'help';

  const sublineText =
    sublineMode === 'error'
      ? t(feedback!, { cost: PEEK_CARD_COST })
      : sublineMode === 'hint'
        ? t(hintKey)
        : sublineMode === 'warn'
          ? t('noDefense')
          : learning
            ? '\u00A0'
            : help || '\u00A0';

  const count = sorted.length;
  const mid = (count - 1) / 2;
  const angleStep = Math.min(3, 16 / Math.max(1, count));
  const arcStep = mid > 0 ? Math.min(2.2, 22 / (mid * mid)) : 0;

  return (
    <section className="player-tray">
      <div className="turn" data-zone="actions" data-your-turn={humanCanAct || undefined}>
        <div className="turn-message" role="status" aria-live="polite">
          <strong>{heading}</strong>
          <div
            className={`turn-subline ${sublineMode === 'error' ? 'is-error' : sublineMode === 'hint' ? 'is-hint' : ''}`.trim()}
          >
            {sublineMode === 'hint' && <UiIcon name="spark" size={14} />}
            <span>{sublineText}</span>
            {sublineMode === 'hint' && (
              <button
                type="button"
                className="btn utility"
                style={{ minHeight: 24, minWidth: 24 }}
                aria-label={t('hideHint')}
                title={t('hideHint')}
                onClick={onHideHint}
              >
                <UiIcon name="close" size={14} />
              </button>
            )}
          </div>
        </div>

        <div className="actions">
          {canTake && (
            <button
              type="button"
              className={`btn ${hasAnyCardMove && cardMoveType ? 'outline' : 'warning'}`}
              data-act="take"
              onClick={onTake}
            >
              <UiIcon name="take" size={17} />
              <span>{t('take')}</span>
            </button>
          )}
          {canPass && (
            <button
              type="button"
              className={`btn ${quickPlay ? 'primary' : 'outline'}`}
              data-act="pass"
              onClick={onPass}
            >
              <UiIcon name="check" size={17} />
              <span>{t('pass')}</span>
            </button>
          )}
          {cardMoveType && (!quickPlay || learning) && (
            <button
              ref={confirmBtnRef}
              type="button"
              className="btn primary"
              data-act="confirm"
              disabled={!selectedMove}
              onClick={onConfirm}
            >
              <UiIcon name={cardMoveType === 'defend' ? 'spark' : 'arrow'} size={17} />
              <span>{t(cardMoveType)}</span>
            </button>
          )}
        </div>
      </div>

      <div className="hand-area" data-zone="hand">
        <div className="hand-bar">
          <div className="hand-label tabular-nums">
            {t('yourHand')} <b>{count}</b>
          </div>
          {count > 1 && (
            <button
              type="button"
              className="sort-toggle"
              onClick={onToggleSort}
              title={sortBy === 'suit' ? t('sortRank') : t('sortSuit')}
            >
              <UiIcon name="sort" size={15} />
              <span>{sortBy === 'suit' ? t('sortSuit') : t('sortRank')}</span>
            </button>
          )}
        </div>

        <div
          className={`hand ${count > 6 ? 'dense-hand' : ''}`.trim()}
          style={{ '--hand-count': count } as React.CSSProperties}
          role="group"
          aria-label={t('yourHand')}
        >
          {count > 0 ? (
            sorted.map((card, index) => {
              const isLegal = moves.some((move) => move.card === card);
              const isChosen = card === selection;
              const isEnabled =
                humanCanAct &&
                neededLessonMove !== 'take' &&
                (!learning || Boolean(neededLessonMove));
              const signed = t('card', { rank: rank(card), suit: t(suit(card)) });
              const ariaLabel = signed + (isLegal ? ` · ${t('legalCard')}` : '');
              const isDraggingThis = draggingCard === card;
              const isShaking = shakingCard === card;

              const offset = index - mid;
              const fanRot = count > 1 ? offset * angleStep : 0;
              const fanY = count > 2 ? Math.pow(offset, 2) * arcStep : 0;

              return (
                <div
                  key={card}
                  className={`card-slot ${isChosen ? 'is-chosen' : ''} ${isDraggingThis ? 'is-dragging-slot' : ''}`.trim()}
                  style={
                    {
                      '--fan-rot': `${fanRot.toFixed(2)}deg`,
                      '--fan-y': `${fanY.toFixed(1)}px`,
                    } as React.CSSProperties
                  }
                >
                  <div className="card-throw-wrap" data-hand-card={card}>
                    <PlayingCard
                      card={card}
                      interactive
                      disabled={!isEnabled}
                      pressed={isChosen}
                      ariaLabel={ariaLabel}
                      className={`${isLegal ? 'legal' : isEnabled ? 'dimmed' : ''} ${isChosen ? 'selected' : ''} ${isDraggingThis ? 'is-dragging' : ''} ${isShaking ? 'card-shake' : ''}`.trim()}
                      onClick={(e) => onCardClick(card, e.detail > 0)}
                      onPointerDown={(e) => onCardPointerDown(card, e)}
                    />
                  </div>
                </div>
              );
            })
          ) : (
            <p className="hand-empty">{t(game.out?.includes(0) ? 'out' : 'handEmpty')}</p>
          )}
        </div>
      </div>
    </section>
  );
});
