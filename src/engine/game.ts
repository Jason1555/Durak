// Card IDs are rank followed by suit. The exposed trump is always the last draw.
export const SUITS = ['c', 'd', 's', 'h'] as const;
export const RANKS = ['6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A'] as const;
export const MAX_ATTACK = 6;
export const HAND_SIZE = 6;

export type Suit = (typeof SUITS)[number];
export type Rank = (typeof RANKS)[number];
export type CardId = string;

export interface TablePair {
  attack: CardId;
  defense: CardId | null;
}

export type MoveType = 'attack' | 'defend' | 'take' | 'pass';

export interface Move {
  type: MoveType;
  card?: CardId;
}

export type GamePhase = 'open' | 'defend' | 'offer' | 'taking' | 'resolve' | 'finished';

export interface GameEvent {
  type: 'deal' | 'attack' | 'defend' | 'take' | 'pass' | 'cleared' | 'pickedUp';
  seat?: number;
  card?: CardId;
  cards?: CardId[];
  draw?: CardId[][];
}

export interface GameState {
  hands: CardId[][];
  deck: CardId[];
  indicator: CardId;
  trump: Suit;
  discard: CardId[];
  round: number;
  attacker: number;
  defender: number;
  actor: number | null;
  pairs: TablePair[];
  phase: GamePhase;
  limit: number;
  taking?: boolean;
  out?: number[];
  result: { loser: number | null } | null;
  event: GameEvent;
}

export const rank = (card: CardId): Rank => card.slice(0, -1) as Rank;
export const suit = (card: CardId): Suit => card.slice(-1) as Suit;
export const strength = (card: CardId): number => RANKS.indexOf(rank(card));
export const makeDeck = (): CardId[] => SUITS.flatMap((symbol) => RANKS.map((value) => value + symbol));

export function shuffle(cards: CardId[], random: () => number = Math.random): CardId[] {
  const deck = [...cards];
  for (let index = deck.length - 1; index > 0; index--) {
    const swap = Math.floor(random() * (index + 1));
    [deck[swap], deck[index]] = [deck[index], deck[swap]];
  }
  return deck;
}

export function beats(attack: CardId, defense: CardId, trump: Suit): boolean {
  if (suit(attack) === suit(defense)) return strength(defense) > strength(attack);
  return suit(defense) === trump;
}

export function clockwise(length: number, start: number): number[] {
  return Array.from({ length }, (_, index) => (start + index) % length);
}

export function startRound(
  state: Omit<GameState, 'attacker' | 'defender' | 'actor' | 'pairs' | 'phase' | 'limit'>,
  attacker: number,
): GameState {
  const defender = clockwise(state.hands.length, attacker + 1).find((seat) => state.hands[seat].length) ?? 0;
  return {
    ...state,
    attacker,
    defender,
    actor: attacker,
    pairs: [],
    phase: 'open',
    limit: Math.min(MAX_ATTACK, state.hands[defender].length),
  };
}

export function newMatch({
  opponents = 3,
  random = Math.random,
}: { opponents?: number; random?: () => number } = {}): GameState {
  if (![1, 2, 3].includes(opponents)) throw new RangeError('Expected one, two, or three opponents');
  const deck = shuffle(makeDeck(), random);
  const hands: CardId[][] = Array.from({ length: opponents + 1 }, () => []);
  for (let card = 0; card < HAND_SIZE; card++) {
    for (const hand of hands) {
      const next = deck.shift();
      if (next) hand.push(next);
    }
  }
  const indicator = deck[deck.length - 1];
  const trump = suit(indicator);
  const lowest = hands.map((hand) => Math.min(...hand.filter((card) => suit(card) === trump).map(strength)));
  const best = Math.min(...lowest);
  const attacker = Number.isFinite(best) ? lowest.indexOf(best) : 0;
  return startRound(
    {
      hands,
      deck,
      indicator,
      trump,
      discard: [],
      round: 1,
      result: null,
      event: { type: 'deal' },
    },
    attacker,
  );
}

function legalAttacks(state: GameState, hand: CardId[]): CardId[] {
  if (state.phase === 'open') return hand;
  if (state.pairs.length >= state.limit) return [];
  const ranks = new Set(
    state.pairs.flatMap(({ attack, defense }) => (defense ? [rank(attack), rank(defense)] : [rank(attack)])),
  );
  return hand.filter((card) => ranks.has(rank(card)));
}

export function legalMoves(state: GameState, seat: number | null = state.actor): Move[] {
  if (seat === null || seat !== state.actor || ['resolve', 'finished'].includes(state.phase)) return [];
  const hand = state.hands[seat];
  if (state.phase === 'defend') {
    const attack = state.pairs[state.pairs.length - 1].attack;
    return [
      ...hand.filter((card) => beats(attack, card, state.trump)).map((card): Move => ({ type: 'defend', card })),
      { type: 'take' },
    ];
  }
  const attacks = legalAttacks(state, hand).map((card): Move => ({ type: 'attack', card }));
  return state.phase === 'open' ? attacks : [...attacks, { type: 'pass' }];
}

export function validateMove(state: GameState, seat: number, move: Move | null | undefined): string | null {
  if (!move || seat !== state.actor || ['resolve', 'finished'].includes(state.phase)) return 'errTurn';
  if (legalMoves(state, seat).some(({ type, card }) => type === move.type && card === move.card)) return null;
  if (move.card && !state.hands[seat].includes(move.card)) return 'errCard';
  if (move.type === 'defend' && state.phase === 'defend') {
    return suit(state.pairs[state.pairs.length - 1].attack) === state.trump ? 'errTrump' : 'errBeat';
  }
  if (move.type === 'attack' && ['offer', 'taking'].includes(state.phase)) return 'errRank';
  return 'errTurn';
}

function offer(state: GameState, offset: number, taking: boolean): GameState {
  const next: GameState = { ...state, phase: taking ? 'taking' : 'offer' };
  const order = clockwise(state.hands.length, state.attacker).filter((seat) => seat !== state.defender);
  const actor = order.slice(offset).find((seat) => legalAttacks(next, state.hands[seat]).length > 0);
  return actor === undefined
    ? { ...state, phase: 'resolve', actor: null, taking }
    : { ...next, actor, taking };
}

export function playMove(state: GameState, seat: number, move: Move): GameState {
  if (validateMove(state, seat, move)) return state;
  const event: GameEvent = { type: move.type, seat, card: move.card };
  if (move.type === 'take') return offer({ ...state, event }, 0, true);
  if (move.type === 'pass') {
    const order = clockwise(state.hands.length, state.attacker).filter((index) => index !== state.defender);
    return offer({ ...state, event }, order.indexOf(seat) + 1, Boolean(state.taking));
  }
  const hands = state.hands.map((hand, index) => (index === seat ? hand.filter((card) => card !== move.card) : hand));
  if (move.type === 'attack' && move.card) {
    const next: GameState = {
      ...state,
      hands,
      event,
      pairs: [...state.pairs, { attack: move.card, defense: null }],
    };
    return state.phase === 'taking' ? offer(next, 0, true) : { ...next, phase: 'defend', actor: state.defender };
  }
  const pairs = state.pairs.map((pair, index) =>
    index === state.pairs.length - 1 ? { ...pair, defense: move.card ?? null } : pair,
  );
  return offer({ ...state, hands, pairs, event }, 0, false);
}

export function resolveRound(state: GameState): GameState {
  if (state.phase !== 'resolve') return state;
  const hands = state.hands.map((hand) => [...hand]);
  const deck = [...state.deck];
  const cards = state.pairs.flatMap(({ attack, defense }) => (defense ? [attack, defense] : [attack]));
  if (state.taking) hands[state.defender].push(...cards);
  const order = clockwise(hands.length, state.attacker).filter((seat) => seat !== state.defender);
  order.push(state.defender);
  const draw: CardId[][] = hands.map(() => []);
  for (const seat of order) {
    // When there is a stock, all seats were active at the start of the round.
    const count = Math.max(0, HAND_SIZE - hands[seat].length);
    draw[seat] = deck.splice(0, count);
    hands[seat].push(...draw[seat]);
  }
  const discard = state.taking ? state.discard : [...state.discard, ...cards];
  const event: GameEvent = {
    type: state.taking ? 'pickedUp' : 'cleared',
    seat: state.defender,
    cards,
    draw,
  };
  const next: GameState = { ...state, hands, deck, discard, event, pairs: [], taking: false };
  const remaining = hands.map((_, seat) => seat).filter((seat) => hands[seat].length > 0);
  next.out = deck.length ? [] : hands.map((_, seat) => seat).filter((seat) => !hands[seat].length);
  if (!deck.length && remaining.length <= 1) {
    return { ...next, phase: 'finished', actor: null, result: { loser: remaining[0] ?? null } };
  }
  const start = state.defender + Number(Boolean(state.taking));
  const attacker = clockwise(hands.length, start).find((seat) => hands[seat].length > 0) ?? 0;
  return startRound({ ...next, round: state.round + 1 }, attacker);
}

export interface PublicPosition {
  phase: GamePhase;
  trump: Suit;
  deckCount: number;
  hand: CardId[];
  counts: number[];
  defender: number;
  actor: number | null;
  pairs: TablePair[];
  moves: Move[];
}

export function publicPosition(state: GameState): PublicPosition {
  return {
    phase: state.phase,
    trump: state.trump,
    deckCount: state.deck.length,
    hand: state.actor !== null ? state.hands[state.actor] : [],
    counts: state.hands.map((hand) => hand.length),
    defender: state.defender,
    actor: state.actor,
    pairs: state.pairs,
    moves: legalMoves(state),
  };
}

export function tableRanks(state: GameState): Set<Rank> {
  return new Set(
    state.pairs.flatMap(({ attack, defense }) => (defense ? [rank(attack), rank(defense)] : [rank(attack)])),
  );
}
