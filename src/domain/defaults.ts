import { GameType, Settings } from './types';

export const DEFAULT_SETTINGS: Settings = {
  secretSeven: {
    bookMax: 130,
  },
  jackpot: {
    maxPoints: 250,
    drop: 25,
    midDrop: 50,
    book: 80,
    advanceDealerOnEliminatedNext: false,
    reentryExtraPoint: false,
  },
};

export const SECRET_SEVEN_ROUNDS = 7;

export function createId(): string {
  return `${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
}

function pad(n: number): string {
  return n.toString().padStart(2, '0');
}

export function defaultGameName(type: GameType, date = new Date()): string {
  const prefix = type === 'secret_seven' ? 'SS' : 'JP';
  const datePart = `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
  const timePart = `${pad(date.getHours())}-${pad(date.getMinutes())}`;
  return `${prefix}_${datePart}_${timePart}`;
}
