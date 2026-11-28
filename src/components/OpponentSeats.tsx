import React from 'react';
import type { GameState } from '../engine/game';
import { PEEK_CARD_COST } from '../engine/progression';
import { seatNameKeys } from '../i18n';
import type { LocaleKey } from '../locales/en';
import { sortHand } from './HandTray';
import { UiIcon } from './Icons';
import { PlayingCard } from './PlayingCard';

export interface SeatActionBadge {
  seat: number;
  key: 'passed' | 'took';
  seq: number;
}

interface OpponentSeatsProps {
  t: (key: LocaleKey | string, vars?: Record<string, string | number>) => string;
  game: GameState;
  seatBadge: SeatActionBadge | null;
  canPeek?: boolean;
  points?: number;
  peekCost?: number;
  onPeekSeat?: (seat: number) => void;
}

const SEAT_MARKS = ['♣', '♦', '♠'] as const;
const THREE_POSITIONS = ['west', 'north', 'east'] as const;

export const OpponentSeats = React.memo(function OpponentSeats({
  t,
  game,
  seatBadge,
  canPeek = false,
  points = 0,
  peekCost = PEEK_CARD_COST,
  onPeekSeat,
}: OpponentSeatsProps) {
  const opponentHands = game.hands.slice(1);
  const oppCount = opponentHands.length;
  const seatsClass = oppCount === 3 ? 'is-three' : oppCount === 2 ? 'is-two' : 'is-one';

  return (
    <section
      className={`seats ${seatsClass}`}
      data-zone="opponents"
      aria-label={t('opponents')}
    >
      {opponentHands.map((hand, index) => {
        const seat = index + 1;
        const isOut = Boolean(game.out?.includes(seat));
        const role = isOut
          ? 'out'
          : game.attacker === seat
            ? 'leading'
            : game.defender === seat
              ? 'covering'
              : null;
        const isActing = game.actor === seat;
        const isPeeked = Boolean(canPeek && game.peekedSeats?.includes(seat) && hand.length > 0);
        const showPeekButton = Boolean(canPeek && onPeekSeat && !isOut && hand.length > 0 && !isPeeked);
        const canAfford = points >= peekCost;
        const badge = seatBadge && seatBadge.seat === seat ? seatBadge : null;
        const fanCount = Math.min(hand.length, 5);
        const fanMid = (fanCount - 1) / 2;
        const seatPos =
          oppCount === 3
            ? THREE_POSITIONS[index]
            : oppCount === 2
              ? index === 0
                ? 'top-left'
                : 'top-right'
              : 'north';

        const revealedCards = isPeeked ? sortHand(hand, game.trump, 'suit') : [];

        return (
          <div
            key={seat}
            data-seat={seat}
            data-pos={seatPos}
            className={`seat ${isActing ? 'acting-seat' : ''} ${isOut ? 'out-seat' : ''} ${isPeeked ? 'is-peeked' : ''}`.trim()}
          >
            <div className="seat-mark" aria-hidden="true">
              {SEAT_MARKS[index] ?? '♠'}
            </div>
            <div className="seat-info">
              <strong>{t(seatNameKeys[seat])}</strong>
              <small>{role ? t(role) : '\u00A0'}</small>
            </div>
            <div className="seat-fan">
              {fanCount > 0 && (
                <span className="seat-fan-cards" aria-hidden="true">
                  {Array.from({ length: fanCount }, (_, idx) => {
                    const rot = (idx - fanMid) * 6;
                    const dy = Math.abs(idx - fanMid) * 1.2;
                    return (
                      <i
                        key={idx}
                        style={{
                          transform: `rotate(${rot}deg) translateY(${dy}px)`,
                        }}
                      />
                    );
                  })}
                </span>
              )}
              <span className="seat-count tabular-nums">{hand.length}</span>
            </div>

            {showPeekButton && (
              <div className="seat-peek-row">
                <button
                  type="button"
                  className={`seat-peek-btn ${canAfford ? '' : 'is-unaffordable'}`.trim()}
                  title={t('peekActionTitle', { cost: peekCost })}
                  aria-label={`${t(seatNameKeys[seat])}: ${t('peekActionTitle', { cost: peekCost })}`}
                  onClick={() => onPeekSeat?.(seat)}
                >
                  <UiIcon name="eye" size={14} />
                  <span>{t('peekCards')}</span>
                  <span aria-hidden="true">·</span>
                  <span className="seat-peek-cost tabular-nums">{peekCost}</span>
                </button>
              </div>
            )}

            {isPeeked && (
              <div className="seat-revealed-hand" aria-label={`${t(seatNameKeys[seat])}: ${t('peekActive')}`}>
                <div className="seat-revealed-caption">
                  <UiIcon name="eye" size={12} />
                  <span>{t('peekActive')}</span>
                </div>
                <div className="seat-revealed-cards">
                  {revealedCards.map((card) => (
                    <PlayingCard key={card} card={card} />
                  ))}
                </div>
              </div>
            )}

            {badge && (
              <span key={badge.seq} className="seat-action-note">
                {t(badge.key)}
              </span>
            )}
          </div>
        );
      })}
    </section>
  );
});
