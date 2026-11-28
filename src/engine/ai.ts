import { rank, strength, suit, type CardId, type Move, type PublicPosition } from './game';
import type { Difficulty } from './settings';

// The policy sees its own hand, legal moves and public information only.
export function chooseMove(
  position: PublicPosition,
  difficulty: Difficulty,
  random: () => number = Math.random,
): Move {
  const { phase, deckSize, trump, hand, counts, defender, deckCount, pairs, moves } = position;
  const cards = moves.filter((move): move is Move & { card: CardId } => Boolean(move.card));
  if (!cards.length) return moves[0];
  const value = (card: CardId) => strength(card) + (suit(card) === trump ? 13 : 0);

  if (difficulty === 'casual') {
    const sorted = [...cards].sort((a, b) => value(a.card) - value(b.card));
    if (random() < 0.19) return moves[Math.floor(random() * moves.length)];
    return sorted[0];
  }

  if (phase === 'defend') {
    const [best] = [...cards].sort((a, b) => value(a.card) - value(b.card));
    const spendsTrump =
      suit(best.card) === trump && suit(pairs[pairs.length - 1].attack) !== trump;
    // In 36-card deck strength('J') === 9; in 52-card deck preserve high-trump conservation.
    const conserveRankIndex = deckSize === 52 ? 8 : 9;
    if (
      deckCount > 0 &&
      spendsTrump &&
      strength(best.card) >= conserveRankIndex &&
      pairs.length === 1 &&
      hand.length >= 4
    ) {
      return moves.find((move) => move.type === 'take') ?? best;
    }
    return best;
  }

  const score = ({ card }: { card: CardId }) =>
    value(card) -
    1.5 * hand.filter((other) => other !== card && rank(other) === rank(card)).length -
    (deckCount === 0 && phase === 'open' && counts[defender] === 1 ? 1.7 * value(card) : 0);

  const [best] = [...cards].sort((a, b) => score(a) - score(b));
  const pass = moves.find((move) => move.type === 'pass');
  if (pass && suit(best.card) === trump && hand.length > 1 && (deckCount > 0 || phase === 'taking')) {
    return pass;
  }
  return best;
}
