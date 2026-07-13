import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { GameType } from '../domain';
import { colors, spacing } from '../theme/theme';

type Shortcut = 'S' | 'D' | 'MD' | 'B';

type Props = {
  gameType: GameType;
  onSelect: (shortcut: Shortcut) => void;
};

const ITEMS: { key: Shortcut; label: string; color: string; jackpotOnly?: boolean }[] = [
  { key: 'S', label: 'Show', color: colors.show },
  { key: 'D', label: 'Drop', color: colors.drop, jackpotOnly: true },
  { key: 'MD', label: 'Mid', color: colors.midDrop, jackpotOnly: true },
  { key: 'B', label: 'Book', color: colors.book },
];

export function ShortcutBar({ gameType, onSelect }: Props) {
  return (
    <View style={styles.row}>
      {ITEMS.filter((i) => !i.jackpotOnly || gameType === 'jackpot').map((item) => (
        <Pressable
          key={item.key}
          onPress={() => onSelect(item.key)}
          style={[styles.chip, { backgroundColor: item.color }]}
        >
          <Text style={styles.label}>{item.label}</Text>
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
    marginBottom: spacing.sm,
  },
  chip: {
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: colors.border,
  },
  label: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.text,
  },
});
