import { Game, PlayerTotals, WinPct } from './types';
import { computeTotals, replayEliminations } from './dealer';

export function computeWinPct(
  totals: PlayerTotals,
  activeIds: string[],
): WinPct {
  const result: WinPct = {};
  for (const id of Object.keys(totals)) {
    result[id] = 0;
  }

  if (activeIds.length === 0) return result;

  const zeros = activeIds.filter((id) => (totals[id] ?? 0) === 0);
  if (zeros.length > 0) {
    const share = 100 / zeros.length;
    for (const id of zeros) result[id] = share;
    return result;
  }

  let invSum = 0;
  const inv: Record<string, number> = {};
  for (const id of activeIds) {
    const t = totals[id] ?? 0;
    inv[id] = 1 / t;
    invSum += inv[id];
  }

  for (const id of activeIds) {
    result[id] = invSum > 0 ? (inv[id] / invSum) * 100 : 0;
  }
  return result;
}

export function gameTotalsAndWinPct(game: Game): {
  totals: PlayerTotals;
  winPct: WinPct;
  activeIds: string[];
} {
  const { totals, eliminatedIds } =
    game.type === 'jackpot'
      ? replayEliminations(game, game.settingsSnapshot)
      : { totals: computeTotals(game), eliminatedIds: [] as string[] };
  const activeIds = game.playerIds.filter((id) => !eliminatedIds.includes(id));
  return { totals, winPct: computeWinPct(totals, activeIds), activeIds };
}
