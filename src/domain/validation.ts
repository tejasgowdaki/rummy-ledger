import { allowsDrop, bookMaxForRound, requiresJoker } from './rules';
import { GameType, RoundScore, ScoreKind, Settings } from './types';

export type RoundValidationError =
  | 'missing_scores'
  | 'need_one_show'
  | 'multiple_show'
  | 'non_show_must_be_positive'
  | 'show_must_be_zero'
  | 'joker_required'
  | 'drop_not_allowed'
  | 'book_exceeds_max'
  | 'points_invalid';

export function validateRoundScores(params: {
  type: GameType;
  roundNumber: number;
  playerIds: string[];
  scores: RoundScore[];
  joker: string | null;
  settings: Settings;
}): RoundValidationError | null {
  const { type, roundNumber, playerIds, scores, joker, settings } = params;

  if (scores.length !== playerIds.length) return 'missing_scores';
  for (const id of playerIds) {
    if (!scores.find((s) => s.playerId === id)) return 'missing_scores';
  }

  if (requiresJoker(type, roundNumber) && (!joker || !joker.trim())) {
    return 'joker_required';
  }

  if (!allowsDrop(type)) {
    if (scores.some((s) => s.kind === 'drop' || s.kind === 'mid_drop')) {
      return 'drop_not_allowed';
    }
  }

  const shows = scores.filter((s) => s.kind === 'show' || s.points === 0);
  if (shows.length === 0) return 'need_one_show';
  if (shows.length > 1) return 'multiple_show';

  const bookMax = bookMaxForRound(type, roundNumber, settings);

  for (const s of scores) {
    if (!Number.isFinite(s.points) || s.points < 0 || !Number.isInteger(s.points)) {
      return 'points_invalid';
    }
    if (s.kind === 'show' || s.points === 0) {
      if (s.points !== 0) return 'show_must_be_zero';
    } else if (s.points <= 0) {
      return 'non_show_must_be_positive';
    }
    if (s.kind === 'book' && type === 'secret_seven' && s.points > bookMax) {
      return 'book_exceeds_max';
    }
  }

  return null;
}

export function validationMessage(error: RoundValidationError): string {
  switch (error) {
    case 'missing_scores':
      return 'Enter a score for every active player.';
    case 'need_one_show':
      return 'Exactly one player must have Show (0).';
    case 'multiple_show':
      return 'Only one player can have 0 / Show.';
    case 'non_show_must_be_positive':
      return 'All non-show scores must be positive.';
    case 'show_must_be_zero':
      return 'Show must be 0 points.';
    case 'joker_required':
      return 'Enter the joker for this round.';
    case 'drop_not_allowed':
      return 'Drop is not allowed in Secret Seven.';
    case 'book_exceeds_max':
      return 'Book score exceeds the maximum for this round.';
    case 'points_invalid':
      return 'Scores must be non-negative whole numbers.';
    default:
      return 'Invalid round.';
  }
}

export function kindForShortcut(
  shortcut: 'S' | 'D' | 'MD' | 'B',
): ScoreKind {
  switch (shortcut) {
    case 'S':
      return 'show';
    case 'D':
      return 'drop';
    case 'MD':
      return 'mid_drop';
    case 'B':
      return 'book';
  }
}

export function pointsForShortcut(
  shortcut: 'S' | 'D' | 'MD' | 'B',
  type: GameType,
  roundNumber: number,
  settings: Settings,
): number {
  switch (shortcut) {
    case 'S':
      return 0;
    case 'D':
      return settings.jackpot.drop;
    case 'MD':
      return settings.jackpot.midDrop;
    case 'B':
      return bookMaxForRound(type, roundNumber, settings);
  }
}
