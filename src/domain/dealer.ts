import { Game, PlayerTotals, Reentry, Round, Settings } from './types';

export function activePlayerIds(playerIds: string[], eliminatedIds: string[]): string[] {
  return playerIds.filter((id) => !eliminatedIds.includes(id));
}

export function firstRoundDealerId(playerIds: string[]): string {
  return playerIds[playerIds.length - 1];
}

function nextInOrder(playerIds: string[], fromIndex: number, active: Set<string>): string | null {
  const n = playerIds.length;
  for (let step = 1; step <= n; step += 1) {
    const id = playerIds[(fromIndex + step) % n];
    if (active.has(id)) return id;
  }
  return null;
}

export function computeTotals(game: Game): PlayerTotals {
  const totals: PlayerTotals = {};
  for (const id of game.playerIds) {
    totals[id] = 0;
  }

  const latestReentry = new Map<string, Reentry>();
  for (const r of game.reentries) {
    latestReentry.set(r.playerId, r);
  }

  for (const id of game.playerIds) {
    const re = latestReentry.get(id);
    if (re) {
      totals[id] = re.startingPoints;
      for (let i = re.fromRoundIndex; i < game.rounds.length; i += 1) {
        const score = game.rounds[i].scores.find((s) => s.playerId === id);
        if (score) totals[id] += score.points;
      }
    } else {
      for (const round of game.rounds) {
        const score = round.scores.find((s) => s.playerId === id);
        if (score) totals[id] += score.points;
      }
    }
  }

  return totals;
}

export function replayEliminations(
  game: Game,
  settings: Settings,
): { eliminatedIds: string[]; totals: PlayerTotals } {
  if (game.type !== 'jackpot') {
    return { eliminatedIds: [], totals: computeTotals(game) };
  }

  const maxPoints = settings.jackpot.maxPoints;
  const eliminated = new Set<string>();
  const totals: PlayerTotals = {};
  for (const id of game.playerIds) totals[id] = 0;

  const reentriesByRound = new Map<number, Reentry[]>();
  for (const re of game.reentries) {
    const list = reentriesByRound.get(re.fromRoundIndex) ?? [];
    list.push(re);
    reentriesByRound.set(re.fromRoundIndex, list);
  }

  const applyReentriesAt = (roundIndex: number) => {
    const list = reentriesByRound.get(roundIndex) ?? [];
    for (const re of list) {
      eliminated.delete(re.playerId);
      totals[re.playerId] = re.startingPoints;
    }
  };

  applyReentriesAt(0);

  for (let i = 0; i < game.rounds.length; i += 1) {
    const round = game.rounds[i];
    for (const score of round.scores) {
      if (eliminated.has(score.playerId)) continue;
      totals[score.playerId] += score.points;
    }
    for (const id of game.playerIds) {
      if (!eliminated.has(id) && totals[id] >= maxPoints) {
        eliminated.add(id);
      }
    }
    applyReentriesAt(i + 1);
  }

  return { eliminatedIds: [...eliminated], totals };
}

export function resolveNextDealer(
  playerIds: string[],
  eliminatedIds: string[],
  lastDealerId: string | null,
  newlyEliminatedIds: string[],
  advanceDealerOnEliminatedNext: boolean,
): string {
  const active = new Set(activePlayerIds(playerIds, eliminatedIds));

  if (!lastDealerId) {
    const dealer = [...playerIds].reverse().find((id) => active.has(id));
    return dealer ?? playerIds[playerIds.length - 1];
  }

  const lastIndex = playerIds.indexOf(lastDealerId);
  const newlyEliminated = new Set(newlyEliminatedIds);

  const naturalNext = nextInOrder(playerIds, lastIndex, new Set(playerIds));
  const naturalNextStillActive = naturalNext !== null && active.has(naturalNext);
  const naturalNextJustEliminated =
    naturalNext !== null && newlyEliminated.has(naturalNext);

  if (!active.has(lastDealerId)) {
    const next = nextInOrder(playerIds, lastIndex, active);
    return next ?? lastDealerId;
  }

  if (naturalNextJustEliminated && !advanceDealerOnEliminatedNext) {
    return lastDealerId;
  }

  if (naturalNextStillActive) {
    return naturalNext!;
  }

  const next = nextInOrder(playerIds, lastIndex, active);
  return next ?? lastDealerId;
}

export function dealerForUpcomingRound(game: Game, settings: Settings): string {
  const { eliminatedIds } = replayEliminations(game, settings);
  if (game.rounds.length === 0) {
    return resolveNextDealer(
      game.playerIds,
      eliminatedIds,
      null,
      [],
      settings.jackpot.advanceDealerOnEliminatedNext,
    );
  }

  const lastRound = game.rounds[game.rounds.length - 1];
  const beforeElim = new Set(
    replayEliminations(
      { ...game, rounds: game.rounds.slice(0, -1) },
      settings,
    ).eliminatedIds,
  );
  const afterElim = new Set(eliminatedIds);
  const newlyEliminated = [...afterElim].filter((id) => !beforeElim.has(id));

  return resolveNextDealer(
    game.playerIds,
    eliminatedIds,
    lastRound.dealerId,
    newlyEliminated,
    settings.jackpot.advanceDealerOnEliminatedNext,
  );
}

export function nextActiveAfter(
  playerIds: string[],
  eliminatedIds: string[],
  fromId: string,
): string | null {
  const active = new Set(activePlayerIds(playerIds, eliminatedIds));
  const fromIndex = playerIds.indexOf(fromId);
  if (fromIndex < 0) return null;
  return nextInOrder(playerIds, fromIndex, active);
}

export function scoringPlayerIds(game: Game): string[] {
  return activePlayerIds(game.playerIds, game.eliminatedIds);
}

export function reentryStartingPoints(
  totals: PlayerTotals,
  activeIds: string[],
  extraPoint: boolean,
): number {
  const values = activeIds.map((id) => totals[id] ?? 0);
  const max = values.length ? Math.max(...values) : 0;
  return extraPoint ? max + 1 : max;
}

export function applyRoundToGame(
  game: Game,
  round: Round,
  settings: Settings,
): Game {
  const nextRounds = [...game.rounds, round];
  const draft: Game = { ...game, rounds: nextRounds };
  const { eliminatedIds } = replayEliminations(draft, settings);
  let status = game.status;
  if (game.type === 'secret_seven' && nextRounds.length >= 7) {
    status = 'finished';
  }
  if (game.type === 'jackpot') {
    const active = activePlayerIds(game.playerIds, eliminatedIds);
    if (active.length < 2) status = 'finished';
  }
  return { ...draft, eliminatedIds, status };
}
