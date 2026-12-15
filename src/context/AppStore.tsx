import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import {
  applyRoundToGame,
  createId,
  DEFAULT_SETTINGS,
  defaultGameName,
  Game,
  Player,
  PlayerGroup,
  reentryStartingPoints,
  replayEliminations,
  Round,
  Settings,
} from '../domain';
import * as storage from '../storage/storage';

type AppStoreValue = {
  ready: boolean;
  players: Player[];
  groups: PlayerGroup[];
  settings: Settings;
  games: Game[];
  addPlayer: (name: string) => Promise<Player | null>;
  updatePlayer: (id: string, name: string) => Promise<boolean>;
  deletePlayer: (id: string) => Promise<void>;
  createGroup: (name: string, playerIds: string[]) => Promise<PlayerGroup | null>;
  updateGroup: (
    id: string,
    name: string,
    playerIds: string[],
  ) => Promise<boolean>;
  deleteGroup: (id: string) => Promise<void>;
  updateSettings: (settings: Settings) => Promise<void>;
  createGame: (
    type: Game['type'],
    playerIds: string[],
    name?: string,
  ) => Promise<Game>;
  renameGame: (gameId: string, name: string) => Promise<void>;
  getGame: (id: string) => Game | undefined;
  addRound: (gameId: string, round: Round) => Promise<void>;
  updateRound: (gameId: string, round: Round) => Promise<void>;
  deleteRound: (gameId: string, roundId: string) => Promise<void>;
  reenterPlayer: (gameId: string, playerId: string) => Promise<void>;
  finishGame: (gameId: string) => Promise<void>;
  deleteGame: (gameId: string) => Promise<void>;
};

const AppStoreContext = createContext<AppStoreValue | null>(null);

function isUniqueName(
  name: string,
  players: Player[],
  exceptId?: string,
): boolean {
  const lower = name.toLowerCase();
  return !players.some(
    (p) => p.id !== exceptId && p.name.toLowerCase() === lower,
  );
}

function isUniqueGroupName(
  name: string,
  groups: PlayerGroup[],
  exceptId?: string,
): boolean {
  const lower = name.toLowerCase();
  return !groups.some(
    (g) => g.id !== exceptId && g.name.toLowerCase() === lower,
  );
}

export function AppStoreProvider({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false);
  const [players, setPlayers] = useState<Player[]>([]);
  const [groups, setGroups] = useState<PlayerGroup[]>([]);
  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS);
  const [games, setGames] = useState<Game[]>([]);

  useEffect(() => {
    (async () => {
      const [p, g, s, gamesList] = await Promise.all([
        storage.loadPlayers(),
        storage.loadGroups(),
        storage.loadSettings(),
        storage.loadGames(),
      ]);
      setPlayers(p);
      setGroups(g);
      setSettings(s);
      setGames(gamesList);
      setReady(true);
    })();
  }, []);

  const persistPlayers = useCallback(async (next: Player[]) => {
    setPlayers(next);
    await storage.savePlayers(next);
  }, []);

  const persistGroups = useCallback(async (next: PlayerGroup[]) => {
    setGroups(next);
    await storage.saveGroups(next);
  }, []);

  const persistSettings = useCallback(async (next: Settings) => {
    setSettings(next);
    await storage.saveSettings(next);
  }, []);

  const persistGames = useCallback(async (next: Game[]) => {
    setGames(next);
    await storage.saveGames(next);
  }, []);

  const addPlayer = useCallback(
    async (name: string) => {
      const trimmed = name.trim();
      if (!trimmed) return null;
      if (!isUniqueName(trimmed, players)) return null;
      const player: Player = { id: createId(), name: trimmed };
      await persistPlayers([...players, player]);
      return player;
    },
    [players, persistPlayers],
  );

  const updatePlayer = useCallback(
    async (id: string, name: string) => {
      const trimmed = name.trim();
      if (!trimmed) return false;
      if (!isUniqueName(trimmed, players, id)) return false;
      await persistPlayers(
        players.map((p) => (p.id === id ? { ...p, name: trimmed } : p)),
      );
      return true;
    },
    [players, persistPlayers],
  );

  const deletePlayer = useCallback(
    async (id: string) => {
      await persistPlayers(players.filter((p) => p.id !== id));
      await persistGroups(
        groups.map((g) => ({
          ...g,
          playerIds: g.playerIds.filter((pid) => pid !== id),
        })),
      );
    },
    [players, groups, persistPlayers, persistGroups],
  );

  const createGroup = useCallback(
    async (name: string, playerIds: string[]) => {
      const trimmed = name.trim();
      if (!trimmed) return null;
      if (!isUniqueGroupName(trimmed, groups)) return null;
      const uniqueIds = [...new Set(playerIds)].filter((id) =>
        players.some((p) => p.id === id),
      );
      const group: PlayerGroup = {
        id: createId(),
        name: trimmed,
        playerIds: uniqueIds,
      };
      await persistGroups([...groups, group]);
      return group;
    },
    [groups, players, persistGroups],
  );

  const updateGroup = useCallback(
    async (id: string, name: string, playerIds: string[]) => {
      const trimmed = name.trim();
      if (!trimmed) return false;
      if (!isUniqueGroupName(trimmed, groups, id)) return false;
      const uniqueIds = [...new Set(playerIds)].filter((pid) =>
        players.some((p) => p.id === pid),
      );
      await persistGroups(
        groups.map((g) =>
          g.id === id ? { ...g, name: trimmed, playerIds: uniqueIds } : g,
        ),
      );
      return true;
    },
    [groups, players, persistGroups],
  );

  const deleteGroup = useCallback(
    async (id: string) => {
      await persistGroups(groups.filter((g) => g.id !== id));
    },
    [groups, persistGroups],
  );

  const updateSettings = useCallback(
    async (next: Settings) => {
      await persistSettings(next);
    },
    [persistSettings],
  );

  const createGame = useCallback(
    async (type: Game['type'], playerIds: string[], name?: string) => {
      const createdAt = new Date();
      const trimmed = name?.trim();
      const game: Game = {
        id: createId(),
        name: trimmed || defaultGameName(type, createdAt),
        type,
        playerIds,
        eliminatedIds: [],
        rounds: [],
        reentries: [],
        status: 'active',
        createdAt: createdAt.toISOString(),
        settingsSnapshot: structuredClone(settings),
      };
      await persistGames([game, ...games]);
      return game;
    },
    [games, persistGames, settings],
  );

  const getGame = useCallback(
    (id: string) => games.find((g) => g.id === id),
    [games],
  );

  const replaceGame = useCallback(
    async (gameId: string, updater: (g: Game) => Game) => {
      const next = games.map((g) => (g.id === gameId ? updater(g) : g));
      await persistGames(next);
    },
    [games, persistGames],
  );

  const renameGame = useCallback(
    async (gameId: string, name: string) => {
      const trimmed = name.trim();
      if (!trimmed) return;
      await replaceGame(gameId, (g) => ({ ...g, name: trimmed }));
    },
    [replaceGame],
  );

  const addRound = useCallback(
    async (gameId: string, round: Round) => {
      await replaceGame(gameId, (g) =>
        applyRoundToGame(g, round, g.settingsSnapshot),
      );
    },
    [replaceGame],
  );

  const updateRound = useCallback(
    async (gameId: string, round: Round) => {
      await replaceGame(gameId, (g) => {
        const rounds = g.rounds.map((r) => (r.id === round.id ? round : r));
        const draft = { ...g, rounds };
        const { eliminatedIds } = replayEliminations(draft, g.settingsSnapshot);
        let status = g.status;
        if (g.type === 'secret_seven' && rounds.length >= 7) status = 'finished';
        else if (g.type === 'jackpot') {
          const active = g.playerIds.filter((id) => !eliminatedIds.includes(id));
          status = active.length < 2 ? 'finished' : 'active';
        } else if (g.type === 'secret_seven' && rounds.length < 7) {
          status = 'active';
        }
        return { ...draft, eliminatedIds, status };
      });
    },
    [replaceGame],
  );

  const deleteRound = useCallback(
    async (gameId: string, roundId: string) => {
      await replaceGame(gameId, (g) => {
        const index = g.rounds.findIndex((r) => r.id === roundId);
        const rounds = g.rounds.filter((r) => r.id !== roundId);
        const reentries = g.reentries.map((re) => {
          if (index < 0) return re;
          if (re.fromRoundIndex > index) {
            return { ...re, fromRoundIndex: re.fromRoundIndex - 1 };
          }
          return re;
        });
        const draft = { ...g, rounds, reentries };
        const { eliminatedIds } = replayEliminations(draft, g.settingsSnapshot);
        let status: Game['status'] = 'active';
        if (g.type === 'secret_seven' && rounds.length >= 7) status = 'finished';
        if (g.type === 'jackpot') {
          const active = g.playerIds.filter((id) => !eliminatedIds.includes(id));
          if (active.length < 2 && rounds.length > 0) status = 'finished';
        }
        return { ...draft, eliminatedIds, status };
      });
    },
    [replaceGame],
  );

  const reenterPlayer = useCallback(
    async (gameId: string, playerId: string) => {
      await replaceGame(gameId, (g) => {
        if (!g.eliminatedIds.includes(playerId)) return g;
        const { totals, eliminatedIds } = replayEliminations(g, g.settingsSnapshot);
        const activeIds = g.playerIds.filter((id) => !eliminatedIds.includes(id));
        const startingPoints = reentryStartingPoints(
          totals,
          activeIds,
          g.settingsSnapshot.jackpot.reentryExtraPoint,
        );
        const reentries = [
          ...g.reentries,
          {
            playerId,
            startingPoints,
            fromRoundIndex: g.rounds.length,
          },
        ];
        const nextEliminated = eliminatedIds.filter((id) => id !== playerId);
        return {
          ...g,
          reentries,
          eliminatedIds: nextEliminated,
          status: 'active',
        };
      });
    },
    [replaceGame],
  );

  const finishGame = useCallback(
    async (gameId: string) => {
      await replaceGame(gameId, (g) => ({ ...g, status: 'finished' }));
    },
    [replaceGame],
  );

  const deleteGame = useCallback(
    async (gameId: string) => {
      await persistGames(games.filter((g) => g.id !== gameId));
    },
    [games, persistGames],
  );

  const value = useMemo(
    () => ({
      ready,
      players,
      groups,
      settings,
      games,
      addPlayer,
      updatePlayer,
      deletePlayer,
      createGroup,
      updateGroup,
      deleteGroup,
      updateSettings,
      createGame,
      renameGame,
      getGame,
      addRound,
      updateRound,
      deleteRound,
      reenterPlayer,
      finishGame,
      deleteGame,
    }),
    [
      ready,
      players,
      groups,
      settings,
      games,
      addPlayer,
      updatePlayer,
      deletePlayer,
      createGroup,
      updateGroup,
      deleteGroup,
      updateSettings,
      createGame,
      renameGame,
      getGame,
      addRound,
      updateRound,
      deleteRound,
      reenterPlayer,
      finishGame,
      deleteGame,
    ],
  );

  return (
    <AppStoreContext.Provider value={value}>{children}</AppStoreContext.Provider>
  );
}

export function useAppStore(): AppStoreValue {
  const ctx = useContext(AppStoreContext);
  if (!ctx) throw new Error('useAppStore must be used within AppStoreProvider');
  return ctx;
}
