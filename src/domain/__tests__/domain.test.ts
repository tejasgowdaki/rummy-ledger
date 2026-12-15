import {
  applyRoundToGame,
  computeWinPct,
  DEFAULT_SETTINGS,
  dealerForUpcomingRound,
  firstRoundDealerId,
  reentryStartingPoints,
  replayEliminations,
  resolveNextDealer,
  secretSevenReminder,
  validateRoundScores,
} from '../index';
import { Game, Round } from '../types';

const settings = structuredClone(DEFAULT_SETTINGS);

function makeGame(overrides: Partial<Game> = {}): Game {
  return {
    id: 'g1',
    name: 'JP_2026-07-13_22-00',
    type: 'jackpot',
    playerIds: ['a', 'b', 'c'],
    eliminatedIds: [],
    rounds: [],
    reentries: [],
    status: 'active',
    createdAt: new Date().toISOString(),
    settingsSnapshot: settings,
    ...overrides,
  };
}

function round(
  dealerId: string,
  scores: { playerId: string; points: number; kind?: Round['scores'][0]['kind'] }[],
  joker: string | null = 'A',
): Round {
  return {
    id: `r_${Math.random()}`,
    dealerId,
    joker,
    scores: scores.map((s) => ({
      playerId: s.playerId,
      points: s.points,
      kind: s.kind ?? (s.points === 0 ? 'show' : 'normal'),
    })),
  };
}

describe('firstRoundDealerId', () => {
  it('uses the last player in turn order', () => {
    expect(firstRoundDealerId(['a', 'b', 'c'])).toBe('c');
  });
});

describe('computeWinPct', () => {
  it('uses inverse score share', () => {
    const pct = computeWinPct({ a: 20, b: 30, c: 50 }, ['a', 'b', 'c']);
    expect(pct.a).toBeCloseTo((1 / 20 / (1 / 20 + 1 / 30 + 1 / 50)) * 100, 5);
    expect(pct.b).toBeCloseTo((1 / 30 / (1 / 20 + 1 / 30 + 1 / 50)) * 100, 5);
    expect(pct.c).toBeCloseTo((1 / 50 / (1 / 20 + 1 / 30 + 1 / 50)) * 100, 5);
  });

  it('gives 100% to zero total', () => {
    const pct = computeWinPct({ a: 0, b: 30, c: 50 }, ['a', 'b', 'c']);
    expect(pct.a).toBe(100);
    expect(pct.b).toBe(0);
    expect(pct.c).toBe(0);
  });
});

describe('validateRoundScores', () => {
  it('requires exactly one show', () => {
    const err = validateRoundScores({
      type: 'secret_seven',
      roundNumber: 2,
      playerIds: ['a', 'b'],
      settings,
      scores: [
        { playerId: 'a', points: 10, kind: 'normal' },
        { playerId: 'b', points: 20, kind: 'normal' },
      ],
    });
    expect(err).toBe('need_one_show');
  });

  it('rejects drop in secret seven', () => {
    const err = validateRoundScores({
      type: 'secret_seven',
      roundNumber: 2,
      playerIds: ['a', 'b'],
      settings,
      scores: [
        { playerId: 'a', points: 0, kind: 'show' },
        { playerId: 'b', points: 25, kind: 'drop' },
      ],
    });
    expect(err).toBe('drop_not_allowed');
  });
});

describe('dealer rotation', () => {
  it('stays with current dealer when next is newly eliminated (default)', () => {
    const next = resolveNextDealer(
      ['a', 'b', 'c'],
      ['b'],
      'a',
      ['b'],
      false,
    );
    expect(next).toBe('a');
  });

  it('advances past eliminated next when setting enabled', () => {
    const next = resolveNextDealer(
      ['a', 'b', 'c'],
      ['b'],
      'a',
      ['b'],
      true,
    );
    expect(next).toBe('c');
  });

  it('moves on when current dealer is eliminated', () => {
    const next = resolveNextDealer(
      ['a', 'b', 'c'],
      ['a'],
      'a',
      ['a'],
      false,
    );
    expect(next).toBe('b');
  });
});

describe('jackpot eliminations and reentry', () => {
  it('eliminates at max points', () => {
    const game = makeGame({
      rounds: [
        round('c', [
          { playerId: 'a', points: 0 },
          { playerId: 'b', points: 80, kind: 'book' },
          { playerId: 'c', points: 80, kind: 'book' },
        ]),
        round('a', [
          { playerId: 'a', points: 80, kind: 'book' },
          { playerId: 'b', points: 80, kind: 'book' },
          { playerId: 'c', points: 0 },
        ]),
        round('a', [
          { playerId: 'a', points: 80, kind: 'book' },
          { playerId: 'b', points: 80, kind: 'book' },
          { playerId: 'c', points: 0 },
        ]),
        round('c', [
          { playerId: 'a', points: 80, kind: 'book' },
          { playerId: 'b', points: 0 },
          { playerId: 'c', points: 80, kind: 'book' },
        ]),
        round('b', [
          { playerId: 'a', points: 80, kind: 'book' },
          { playerId: 'b', points: 0 },
          { playerId: 'c', points: 25, kind: 'drop' },
        ]),
      ],
    });
    const { eliminatedIds, totals } = replayEliminations(game, settings);
    expect(totals.a).toBeGreaterThanOrEqual(250);
    expect(eliminatedIds).toContain('a');
  });

  it('computes reentry starting points', () => {
    expect(reentryStartingPoints({ a: 100, b: 180, c: 200 }, ['b', 'c'], false)).toBe(200);
    expect(reentryStartingPoints({ a: 100, b: 180, c: 200 }, ['b', 'c'], true)).toBe(201);
  });

  it('finishes secret seven after 7 rounds', () => {
    let game = makeGame({
      type: 'secret_seven',
      playerIds: ['a', 'b'],
    });
    for (let i = 0; i < 7; i += 1) {
      const dealer = dealerForUpcomingRound(game, settings);
      game = applyRoundToGame(
        game,
        round(
          dealer,
          [
            { playerId: 'a', points: i % 2 === 0 ? 0 : 10 },
            { playerId: 'b', points: i % 2 === 0 ? 10 : 0 },
          ],
          i === 0 || i === 6 ? null : 'Q',
        ),
        settings,
      );
    }
    expect(game.rounds).toHaveLength(7);
    expect(game.status).toBe('finished');
  });
});

describe('secretSevenReminder', () => {
  it('floors half the gap to the next higher total for each player', () => {
    const reminder = secretSevenReminder(
      { p1: 25, p2: 50, p3: 80 },
      ['p1', 'p2', 'p3'],
    );
    expect(reminder.p1).toBe(12);
    expect(reminder.p2).toBe(15);
    expect(reminder.p3).toBeNull();
  });

  it('gives 0 between tied totals', () => {
    const reminder = secretSevenReminder(
      { a: 40, b: 40, c: 70 },
      ['a', 'b', 'c'],
    );
    expect(reminder.a).toBe(0);
    expect(reminder.b).toBe(15);
    expect(reminder.c).toBeNull();
  });
});
