import { SECRET_SEVEN_ROUNDS } from './defaults';
import { Game, GameType, PlayerTotals, Settings } from './types';

export function isDoubledRound(type: GameType, roundNumber: number): boolean {
  if (type !== 'secret_seven') return false;
  return roundNumber === 1 || roundNumber === SECRET_SEVEN_ROUNDS;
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

export function secretSevenReminder(
  totals: PlayerTotals,
  playerIds: string[],
): Record<string, number | null> {
  const result: Record<string, number | null> = {};
  for (const id of playerIds) result[id] = null;
  if (playerIds.length < 2) return result;

  const ranked = [...playerIds].sort(
    (a, b) => (totals[a] ?? 0) - (totals[b] ?? 0),
  );

  for (let i = 0; i < ranked.length - 1; i += 1) {
    const currentId = ranked[i];
    const nextId = ranked[i + 1];
    const current = totals[currentId] ?? 0;
    const next = totals[nextId] ?? 0;
    result[currentId] = Math.floor((next - current) / 2);
  }

  return result;
}
