import React, { useState } from 'react';
import { ART } from '../assets/art';
import { rank, suit, type CardId, type Suit } from '../engine/game';

export const suitSymbols: Record<Suit, string> = {
  h: '♥',
  s: '♠',
  d: '♦',
  c: '♣',
};

const COURT_ART: Record<'J' | 'Q' | 'K', string> = {
  J: ART.courtJack,
  Q: ART.courtQueen,
  K: ART.courtKing,
};

const CourtPortrait = React.memo(function CourtPortrait({
  value,
  symbol,
}: {
  value: 'J' | 'Q' | 'K';
  symbol: string;
}) {
  const [failed, setFailed] = useState(false);

  return (
    <span className={`court-frame ${value === 'J' ? 'is-jack' : ''}`}>
      {!failed ? (
        <img
          src={COURT_ART[value]}
          alt=""
          className="court-art"
          decoding="async"
          draggable={false}
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
        />
      ) : (
        <span className="court-fallback">
          <b>{value}</b>
          <i>{symbol}</i>
        </span>
      )}
    </span>
  );
});

const CardCenter = React.memo(function CardCenter({
  value,
  symbol,
}: {
  value: string;
  symbol: string;
}) {
  if (value === 'J' || value === 'Q' || value === 'K') {
    return <CourtPortrait value={value} symbol={symbol} />;
  }
  if (value === 'A') {
    return (
      <span className="ace">
        <span>{symbol}</span>
      </span>
    );
  }
  const pipCount = Number(value) || 0;
  return (
    <span className={`pips pips-${value}`}>
      {Array.from({ length: pipCount }, (_, idx) => (
        <i key={idx}>{symbol}</i>
      ))}
    </span>
  );
});

export const CardFace = React.memo(function CardFace({ card }: { card: CardId }) {
  const value = rank(card);
  const sign = suitSymbols[suit(card)];
  return (
    <>
      <span className="corner">
        <b>{value}</b>
        <i>{sign}</i>
      </span>
      <CardCenter value={value} symbol={sign} />
      <span className="corner inverse">
        <b>{value}</b>
        <i>{sign}</i>
      </span>
    </>
  );
});

export const CardBack = React.memo(function CardBack({ className = '' }: { className?: string }) {
  const [failed, setFailed] = useState(false);

  return (
    <span className={`card back-card ${className}`.trim()} aria-hidden="true">
      {!failed ? (
        <img
          src={ART.cardBack}
          alt=""
          className="back-card-img"
          decoding="async"
          draggable={false}
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
        />
      ) : (
        <span className="back-fallback">♠</span>
      )}
    </span>
  );
});

export const PlayingCard = React.memo(function PlayingCard({
  card,
  className = '',
  ariaLabel,
  interactive = false,
  disabled = false,
  pressed,
  onClick,
  onPointerDown,
  dataCard,
}: {
  card: CardId;
  className?: string;
  ariaLabel?: string;
  interactive?: boolean;
  disabled?: boolean;
  pressed?: boolean;
  onClick?: (e: React.MouseEvent<HTMLButtonElement>) => void;
  onPointerDown?: (e: React.PointerEvent<HTMLButtonElement>) => void;
  dataCard?: string;
}) {
  const cardSuit = suit(card);
  const fullClass = `card suit-${cardSuit} ${className}`.trim();

  if (interactive) {
    return (
      <button
        type="button"
        className={fullClass}
        aria-label={ariaLabel}
        aria-pressed={pressed}
        disabled={disabled}
        data-act="card"
        data-card={dataCard ?? card}
        onClick={onClick}
        onPointerDown={onPointerDown}
      >
        <CardFace card={card} />
      </button>
    );
  }

  return (
    <span
      className={fullClass}
      aria-label={ariaLabel}
      aria-hidden={ariaLabel ? undefined : true}
      data-card={dataCard}
    >
      <CardFace card={card} />
    </span>
  );
});

export const ReadableCard = React.memo(function ReadableCard({
  card,
  label,
  className = '',
}: {
  card: CardId;
  label: string;
  className?: string;
}) {
  return (
    <span className={`readable-card ${className}`.trim()} role="img" aria-label={label}>
      <PlayingCard card={card} />
    </span>
  );
});
