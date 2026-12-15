import AsyncStorage from '@react-native-async-storage/async-storage';
import { DEFAULT_SETTINGS, defaultGameName } from '../domain/defaults';
import { Game, Player, PlayerGroup, Settings } from '../domain/types';

const KEYS = {
  players: '@rummy/players',
  groups: '@rummy/groups',
  settings: '@rummy/settings',
  games: '@rummy/games',
} as const;

export async function loadPlayers(): Promise<Player[]> {
  const raw = await AsyncStorage.getItem(KEYS.players);
  if (!raw) return [];
  return JSON.parse(raw) as Player[];
}

export async function savePlayers(players: Player[]): Promise<void> {
  await AsyncStorage.setItem(KEYS.players, JSON.stringify(players));
}

export async function loadGroups(): Promise<PlayerGroup[]> {
  const raw = await AsyncStorage.getItem(KEYS.groups);
  if (!raw) return [];
  return JSON.parse(raw) as PlayerGroup[];
}

export async function saveGroups(groups: PlayerGroup[]): Promise<void> {
  await AsyncStorage.setItem(KEYS.groups, JSON.stringify(groups));
}

export async function loadSettings(): Promise<Settings> {
  const raw = await AsyncStorage.getItem(KEYS.settings);
  if (!raw) return structuredClone(DEFAULT_SETTINGS);
  const parsed = JSON.parse(raw) as Partial<Settings>;
  return {
    secretSeven: {
      ...DEFAULT_SETTINGS.secretSeven,
      ...(parsed.secretSeven ?? {}),
    },
    jackpot: {
      ...DEFAULT_SETTINGS.jackpot,
      ...(parsed.jackpot ?? {}),
    },
  };
}

export async function saveSettings(settings: Settings): Promise<void> {
  await AsyncStorage.setItem(KEYS.settings, JSON.stringify(settings));
}

export async function loadGames(): Promise<Game[]> {
  const raw = await AsyncStorage.getItem(KEYS.games);
  if (!raw) return [];
  const games = JSON.parse(raw) as Game[];
  return games.map((g) => ({
    ...g,
    name:
      g.name?.trim() ||
      defaultGameName(g.type, g.createdAt ? new Date(g.createdAt) : new Date()),
    reentries: g.reentries ?? [],
  }));
}

export async function saveGames(games: Game[]): Promise<void> {
  await AsyncStorage.setItem(KEYS.games, JSON.stringify(games));
}
