import { playMove, resolveRound, startRound, type CardId, type GameState, type Move } from './game';

export interface LessonStep {
  name: string;
  focus: 'hand' | 'opponents' | 'stock' | 'arena' | 'discard' | 'lesson' | 'actions';
  move?: 'attack' | 'defend' | 'take';
}

export const lessons: LessonStep[] = [
  { name: 'meet', focus: 'hand' },
  { name: 'others', focus: 'opponents' },
  { name: 'stock', focus: 'stock' },
  { name: 'arena', focus: 'arena' },
  { name: 'discarded', focus: 'discard' },
  { name: 'order', focus: 'lesson' },
  { name: 'trumps', focus: 'lesson' },
  { name: 'highTrump', focus: 'lesson' },
  { name: 'firstAttack', focus: 'hand', move: 'attack' },
  { name: 'firstDefense', focus: 'hand', move: 'defend' },
  { name: 'throwIn', focus: 'hand', move: 'attack' },
  { name: 'pickup', focus: 'actions', move: 'take' },
  { name: 'refill', focus: 'stock' },
  { name: 'last', focus: 'lesson' },
];

const sample = (
  hands: CardId[][],
  attacker = 0,
  deck: CardId[] = ['7c', '9h', '10s', 'Ks', 'Ac', '6s'],
): GameState =>
  startRound(
    {
      hands,
      deck,
      indicator: deck[deck.length - 1],
      trump: 's',
      discard: [],
      round: 1,
      event: { type: 'deal' },
      result: null,
    },
    attacker,
  );

function defenseExample(): GameState {
  const state = sample([['8h', '6d', '7h', 'Qc', 'Js', '9d'], ['Qh', '7d'], ['6h', 'Ad']], 2);
  return playMove(state, 2, { type: 'attack', card: '6h' });
}

export function lessonState(step: number): GameState {
  const lesson = lessons[step].name;
  if (lesson === 'firstDefense') {
    return defenseExample();
  }
  if (lesson === 'throwIn') {
    const opening = sample([['7h', '8c', '9d', 'Qh', 'Js', '6d'], ['8h', 'Jc', 'As'], ['Qc', '7s']]);
    return playMove(playMove(opening, 0, { type: 'attack', card: '7h' }), 1, { type: 'defend', card: '8h' });
  }
  if (lesson === 'pickup' || lesson === 'refill') {
    const before = sample([['7d', '8h', 'Qh', '9d', 'Js'], ['9s', 'Jc'], ['Kh', 'Ad']], 2);
    const attack = playMove(before, 2, { type: 'attack', card: 'Kh' });
    return lesson === 'pickup' ? attack : resolveRound(playMove(attack, 0, { type: 'take' }));
  }
  return sample([
    ['7h', '8c', '9d', 'Qh', 'Js', '6d'],
    ['8h', 'Jc', 'As', '10d', '6c', 'Ah'],
    ['Qc', '7s', 'Kd', '8d', 'Jd', '9c'],
  ]);
}

export function lessonOutcome(state: GameState, move: Move): GameState {
  const next = playMove(state, 0, move);
  return move.type === 'take' ? resolveRound(next) : next;
}
