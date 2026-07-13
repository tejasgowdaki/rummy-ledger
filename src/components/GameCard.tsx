import React from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import { Game } from '../domain';
import { gameTypeLabel } from '../theme/helpers';
import { colors, spacing, typography } from '../theme/theme';
import { IconButton } from './IconButton';

type Props = {
  game: Game;
  caption: string;
  onPress: () => void;
  onDelete: () => void;
};

export function GameCard({ game, caption, onPress, onDelete }: Props) {
  const confirmDelete = () => {
    Alert.alert('Delete game', `Remove "${game.name}"?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: onDelete,
      },
    ]);
  };

  return (
    <Pressable style={styles.card} onPress={onPress}>
      <View style={styles.textCol}>
        <Text style={typography.body}>{game.name}</Text>
        <Text style={typography.caption}>{caption}</Text>
      </View>
      <IconButton
        name="trash-outline"
        color={colors.danger}
        onPress={confirmDelete}
      />
    </Pressable>
  );
}

export function gameCardCaption(game: Game, opts?: { includeDate?: boolean }) {
  const parts = [
    gameTypeLabel(game.type),
    opts?.includeDate
      ? new Date(game.createdAt).toLocaleDateString()
      : null,
    `${game.rounds.length} rounds`,
    `${game.playerIds.length} players`,
  ].filter(Boolean);
  return parts.join(' · ');
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    paddingVertical: spacing.sm,
    paddingLeft: spacing.md,
    paddingRight: spacing.xs,
    marginTop: spacing.sm,
  },
  textCol: {
    flex: 1,
  },
});
