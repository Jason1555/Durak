import React from 'react';
import type { GameState } from '../engine/game';
import { seatNameKeys } from '../i18n';
import type { LocaleKey } from '../locales/en';

export interface SeatActionBadge {
  seat: number;
  key: 'passed' | 'took';
  seq: number;
}

interface OpponentSeatsProps {
  t: (key: LocaleKey | string, vars?: Record<string, string | number>) => string;
  game: GameState;
  seatBadge: SeatActionBadge | null;
}

const SEAT_MARKS = ['♣', '♦', '♠'] as const;
const THREE_POSITIONS = ['west', 'north', 'east'] as const;

export const OpponentSeats = React.memo(function OpponentSeats({
  t,
  game,
  seatBadge,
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
        const isOut = game.out?.includes(seat);
        const role = isOut
          ? 'out'
          : game.attacker === seat
            ? 'leading'
            : game.defender === seat
              ? 'covering'
              : null;
        const isActing = game.actor === seat;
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

        return (
          <div
            key={seat}
            data-seat={seat}
            data-pos={seatPos}
            className={`seat ${isActing ? 'acting-seat' : ''} ${isOut ? 'out-seat' : ''}`.trim()}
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
