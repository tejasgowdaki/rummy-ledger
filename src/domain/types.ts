export type GameType = 'secret_seven' | 'jackpot';

export type ScoreKind = 'normal' | 'show' | 'drop' | 'mid_drop' | 'book';

export type Player = {
  id: string;
  name: string;
};

export type PlayerGroup = {
  id: string;
  name: string;
  playerIds: string[];
};

export type Settings = {
  secretSeven: {
    bookMax: number;
  };
  jackpot: {
    maxPoints: number;
    drop: number;
    midDrop: number;
    book: number;
    advanceDealerOnEliminatedNext: boolean;
    reentryExtraPoint: boolean;
  };
};

export type RoundScore = {
  playerId: string;
  points: number;
  kind: ScoreKind;
};

export type Round = {
  id: string;
  dealerId: string;
  joker: string | null;
  scores: RoundScore[];
};

export type Reentry = {
  playerId: string;
  startingPoints: number;
  fromRoundIndex: number;
};

export type Game = {
  id: string;
  name: string;
  type: GameType;
  playerIds: string[];
  eliminatedIds: string[];
  rounds: Round[];
  reentries: Reentry[];
  status: 'active' | 'finished';
  createdAt: string;
  settingsSnapshot: Settings;
};

export type PlayerTotals = Record<string, number>;

export type WinPct = Record<string, number>;
