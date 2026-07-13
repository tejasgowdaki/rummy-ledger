export type RootStackParamList = {
  Home: undefined;
  Players: undefined;
  Settings: undefined;
  History: undefined;
  NewGame: { type: 'secret_seven' | 'jackpot' };
  GameBoard: { gameId: string };
  AddRound: { gameId: string; roundId?: string; readOnly?: boolean };
};
