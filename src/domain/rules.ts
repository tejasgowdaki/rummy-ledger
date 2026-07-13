import { SECRET_SEVEN_ROUNDS } from './defaults';
import { Game, GameType, Settings } from './types';

export function isDoubledRound(type: GameType, roundNumber: number): boolean {
  if (type !== 'secret_seven') return false;
  return roundNumber === 1 || roundNumber === SECRET_SEVEN_ROUNDS;
}

export function requiresJoker(type: GameType, roundNumber: number): boolean {
  if (type === 'jackpot') return true;
  return !isDoubledRound(type, roundNumber);
}

export function bookMaxForRound(
  type: GameType,
  roundNumber: number,
  settings: Settings,
): number {
  if (type === 'jackpot') return settings.jackpot.book;
  const base = settings.secretSeven.bookMax;
  return isDoubledRound(type, roundNumber) ? base * 2 : base;
}

export function allowsDrop(type: GameType): boolean {
  return type === 'jackpot';
}

export function maxRounds(type: GameType): number | null {
  return type === 'secret_seven' ? SECRET_SEVEN_ROUNDS : null;
}

export function canAddRound(game: Game): boolean {
  if (game.status !== 'active') return false;
  const max = maxRounds(game.type);
  if (max !== null && game.rounds.length >= max) return false;
  if (game.type === 'jackpot') {
    const active = game.playerIds.filter((id) => !game.eliminatedIds.includes(id));
    if (active.length < 2) return false;
  }
  return true;
}
