import { ScoreKind } from '../domain';
import { colors } from '../theme/theme';

export function cellColor(kind: ScoreKind): string {
  switch (kind) {
    case 'show':
      return colors.show;
    case 'drop':
      return colors.drop;
    case 'mid_drop':
      return colors.midDrop;
    case 'book':
      return colors.book;
    default:
      return colors.normal;
  }
}

export function formatPct(value: number): string {
  return `${value.toFixed(0)}%`;
}

export function gameTypeLabel(type: 'secret_seven' | 'jackpot'): string {
  return type === 'secret_seven' ? 'Secret Seven' : 'Jackpot';
}

export function byPlayerName(
  a: { name: string },
  b: { name: string },
): number {
  return a.name.localeCompare(b.name, undefined, { sensitivity: 'base' });
}

export function byGroupName(
  a: { name: string },
  b: { name: string },
): number {
  return a.name.localeCompare(b.name, undefined, { sensitivity: 'base' });
}
