import React from 'react';
import { rank, suit, type CardId, type GameState } from '../engine/game';
import { CardBack, ReadableCard, suitSymbols } from './PlayingCard';
import { UiIcon } from './Icons';
import { seatNameKeys } from '../i18n';
import type { LocaleKey } from '../locales/en';

interface TableArenaProps {
  t: (key: LocaleKey | string, vars?: Record<string, string | number>) => string;
  game: GameState;
  selectedMoveType: 'attack' | 'defend' | null;
  draggingCard: CardId | null;
  draggingLegal: boolean;
  arenaRef: React.RefObject<HTMLElement | null>;
  onConfirmTableTarget: () => void;
}

function cardTilt(card: CardId, base = 0): number {
  const code = card.charCodeAt(0) + card.charCodeAt(card.length - 1) * 3;
  return base + ((code % 7) - 3) * 1.2;
}

export const TableArena = React.memo(function TableArena({
  t,
  game,
  selectedMoveType,
  draggingCard,
  draggingLegal,
  arenaRef,
  onConfirmTableTarget,
}: TableArenaProps) {
  const hasStock = game.deck.length > 0;
  const signed = (card: CardId) => t('card', { rank: rank(card), suit: t(suit(card)) });

  const duelTitle = t('against', {
    a: t(seatNameKeys[game.attacker]),
    b: t(seatNameKeys[game.defender]),
    n: game.pairs.length,
    max: game.limit,
  });

  const canDropToTable = Boolean(draggingCard && draggingLegal);
  const canAttackTarget =
    game.pairs.length === 0 &&
    (selectedMoveType === 'attack' || (canDropToTable && game.phase === 'open'));
  const canThrowTarget =
    game.pairs.length > 0 &&
    (game.phase === 'offer' || game.phase === 'taking') &&
    (selectedMoveType === 'attack' || canDropToTable);

  const isRedTrump = game.trump === 'h' || game.trump === 'd';

  return (
    <div className="table-middle">
      {/* Draw Pile & Trump */}
      <div className="pile stock" data-zone="stock">
        <span className="trump" title={t(suit(game.indicator))}>
          {t('trump')} <b className={isRedTrump ? 'is-red-suit' : ''}>{suitSymbols[game.trump]}</b>
        </span>
        <div className={`pile-visual ${hasStock ? 'has-cards' : 'pile-empty'}`}>
          {hasStock ? (
            <>
              <ReadableCard
                card={game.indicator}
                label={signed(game.indicator)}
                className={game.deck.length > 1 ? 'indicator under-stock' : 'indicator'}
              />
              {game.deck.length > 7 && <CardBack className="pile-depth-2" />}
              {game.deck.length > 1 && <CardBack />}
            </>
          ) : (
            <span
              className={`empty-trump-mark ${isRedTrump ? 'is-red' : ''}`}
              aria-hidden="true"
            >
              {suitSymbols[game.trump]}
            </span>
          )}
        </div>
        <span className="pile-label tabular-nums">
          {t('stockLabel')} <b>{game.deck.length}</b>
        </span>
      </div>

      {/* Center Attack Arena */}
      <section
        ref={arenaRef}
        className={`arena ${canDropToTable ? 'drop-ready' : ''}`.trim()}
        data-zone="arena"
        aria-label={t('arenaLabel')}
        onClick={() => {
          if (canThrowTarget && !draggingCard) {
            onConfirmTableTarget();
          }
        }}
      >
        <div className="duel tabular-nums">{duelTitle}</div>

        {game.phase === 'resolve' && (
          <div
            className={`table-stamp ${game.taking ? 'is-take' : 'is-bito'}`}
            aria-hidden="true"
          >
            {game.taking
              ? game.defender === 0
                ? t('pickingYou')
                : t('picking', { name: t(seatNameKeys[game.defender]) })
              : t('bito')}
          </div>
        )}

        {game.pairs.length > 0 ? (
          <div
            className={`pairs ${game.pairs.length > 3 ? 'many-pairs' : ''}`}
            style={{ '--pairs': game.pairs.length } as React.CSSProperties}
          >
            {game.pairs.map(({ attack, defense }, index) => {
              const isLiveUncovered =
                !defense && index === game.pairs.length - 1 && game.phase === 'defend';
              const canDefendThis =
                isLiveUncovered &&
                (selectedMoveType === 'defend' || (canDropToTable && game.phase === 'defend'));

              const attackRot = cardTilt(attack, 0);
              const defenseRot = defense ? cardTilt(defense, 8) : 0;

              return (
                <div
                  key={attack}
                  className={`pair ${isLiveUncovered ? 'uncovered' : ''}`}
                >
                  <div
                    className="pair-slot-attack"
                    style={{ '--card-tilt': `${attackRot}deg` } as React.CSSProperties}
                  >
                    <div className="card-throw-wrap" data-table-card={attack}>
                      <ReadableCard card={attack} label={signed(attack)} className="attack-card" />
                    </div>
                  </div>
                  {defense ? (
                    <div
                      className="pair-slot-defense"
                      style={{ '--card-tilt': `${defenseRot}deg` } as React.CSSProperties}
                    >
                      <div className="card-throw-wrap" data-table-card={defense}>
                        <ReadableCard card={defense} label={signed(defense)} className="defense-card" />
                      </div>
                    </div>
                  ) : (
                    <span className="cover-guide" aria-hidden="true" />
                  )}
                  {canDefendThis && (
                    <button
                      type="button"
                      className="table-target"
                      data-act="confirm"
                      aria-label={t('defend')}
                      onClick={(e) => {
                        e.stopPropagation();
                        onConfirmTableTarget();
                      }}
                    />
                  )}
                </div>
              );
            })}
          </div>
        ) : (
          <div className="empty-table">
            {canAttackTarget && !draggingCard ? (
              <button
                type="button"
                className="btn target-button"
                data-act="confirm"
                onClick={onConfirmTableTarget}
              >
                <UiIcon name="arrow" />
                <span>{t('attack')}</span>
              </button>
            ) : (
              <>
                <span className="empty-table-suits" aria-hidden="true">
                  {suitSymbols[game.trump]}
                </span>
                <small>{canDropToTable ? t('dropAttack') : t('emptyTable')}</small>
              </>
            )}
          </div>
        )}
      </section>

      {/* Discard Pile */}
      <div className="pile discard" data-zone="discard">
        <div className={`pile-visual ${game.discard.length ? 'has-cards' : 'pile-empty'}`}>
          {game.discard.length ? (
            <>
              {game.discard.length > 4 && <CardBack className="pile-depth-2" />}
              <CardBack />
            </>
          ) : (
            <span className="empty-discard-mark" aria-hidden="true">♠</span>
          )}
        </div>
        <span className="pile-label tabular-nums">
          {t('discard')} <b>{game.discard.length}</b>
        </span>
      </div>
    </div>
  );
});
