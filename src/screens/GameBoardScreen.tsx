import React, { useEffect, useMemo, useState } from 'react';
import {
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { IconButton } from '../components/IconButton';
import { PrimaryButton } from '../components/PrimaryButton';
import { ScoreTable } from '../components/ScoreTable';
import { useAppStore } from '../context/AppStore';
import { canAddRound, dealerForUpcomingRound, nextActiveAfter } from '../domain';
import { RootStackParamList } from '../navigation/types';
import { byPlayerName } from '../theme/helpers';
import { colors, spacing, typography } from '../theme/theme';

type Props = NativeStackScreenProps<RootStackParamList, 'GameBoard'>;

export function GameBoardScreen({ navigation, route }: Props) {
  const { gameId } = route.params;
  const { games, players, reenterPlayer, finishGame, deleteRound, renameGame } =
    useAppStore();
  const game = games.find((g) => g.id === gameId);
  const [nameDraft, setNameDraft] = useState(game?.name ?? '');
  const [showReentry, setShowReentry] = useState(false);

  useEffect(() => {
    if (game) setNameDraft(game.name);
  }, [game?.id, game?.name]);

  useEffect(() => {
    if (game && game.eliminatedIds.length === 0) setShowReentry(false);
  }, [game?.eliminatedIds.length]);

  const playersById = useMemo(
    () => Object.fromEntries(players.map((p) => [p.id, p])),
    [players],
  );

  if (!game) {
    return (
      <View style={styles.center}>
        <Text>Game not found.</Text>
      </View>
    );
  }

  const dealerId = dealerForUpcomingRound(game, game.settingsSnapshot);
  const dealerName = playersById[dealerId]?.name ?? '?';
  const nextId = nextActiveAfter(
    game.playerIds,
    game.eliminatedIds,
    dealerId,
  );
  const nextName = nextId ? (playersById[nextId]?.name ?? '?') : null;
  const eliminated = game.eliminatedIds
    .map((id) => playersById[id]?.name)
    .filter(Boolean);

  const saveName = async () => {
    const trimmed = nameDraft.trim();
    if (!trimmed) {
      setNameDraft(game.name);
      return;
    }
    if (trimmed !== game.name) {
      await renameGame(gameId, trimmed);
    }
  };

  const showLockedSettings = () => {
    const lines =
      game.type === 'secret_seven'
        ? [
            `Book max ${game.settingsSnapshot.secretSeven.bookMax} (×2 on rounds 1 & 7)`,
            'After 6 rounds, R = floor((next higher total − yours) / 2)',
          ]
        : [
            `Max ${game.settingsSnapshot.jackpot.maxPoints} · Drop ${game.settingsSnapshot.jackpot.drop} · Mid ${game.settingsSnapshot.jackpot.midDrop} · Book ${game.settingsSnapshot.jackpot.book}`,
            game.settingsSnapshot.jackpot.advanceDealerOnEliminatedNext
              ? 'Dealer advances if next is eliminated'
              : 'Dealer stays if next is eliminated',
            game.settingsSnapshot.jackpot.reentryExtraPoint
              ? 'Re-entry at max of remaining + 1'
              : 'Re-entry at max of remaining',
          ];
    Alert.alert(
      'Locked settings',
      [
        'Fixed when this game was created. Changing Settings won’t affect it.',
        '',
        ...lines,
      ].join('\n'),
    );
  };

  const onRoundPress = (roundId: string) => {
    if (game.status !== 'active') {
      navigation.navigate('AddRound', { gameId, roundId, readOnly: true });
      return;
    }
    Alert.alert('Round', 'Edit or delete this round?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Edit',
        onPress: () =>
          navigation.navigate('AddRound', { gameId, roundId }),
      },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () => {
          Alert.alert(
            'Delete round',
            'Are you sure you want to delete this round? Scores will be recalculated.',
            [
              { text: 'Cancel', style: 'cancel' },
              {
                text: 'Delete',
                style: 'destructive',
                onPress: () => deleteRound(gameId, roundId),
              },
            ],
          );
        },
      },
    ]);
  };

  const onReentryPress = () => {
    if (game.eliminatedIds.length === 0) {
      Alert.alert('No one eliminated');
      return;
    }
    setShowReentry(true);
  };

  const chooseReentry = async (playerId: string) => {
    await reenterPlayer(gameId, playerId);
    setShowReentry(false);
  };

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      <View style={styles.nameRow}>
        <TextInput
          style={styles.nameInput}
          value={nameDraft}
          onChangeText={setNameDraft}
          onBlur={saveName}
          onSubmitEditing={saveName}
          autoCapitalize="none"
        />
        <IconButton
          name="information-circle-outline"
          onPress={showLockedSettings}
          color={colors.muted}
          size={24}
        />
      </View>

      <View style={styles.tableWrap}>
        <ScoreTable
          game={game}
          playersById={playersById}
          onRoundPress={onRoundPress}
        />
      </View>

      {game.status === 'active' && (
        <View style={styles.dealerRow}>
          <View style={styles.dealerGroup}>
            <Text style={styles.dealerLabel}>Dealer</Text>
            <View style={styles.dealerChip}>
              <Text style={styles.dealerValue}>{dealerName}</Text>
            </View>
          </View>
          {nextName && (
            <View style={styles.dealerGroup}>
              <Text style={styles.dealerLabel}>Next</Text>
              <View style={styles.dealerChip}>
                <Text style={styles.dealerValue}>{nextName}</Text>
              </View>
            </View>
          )}
        </View>
      )}

      {eliminated.length > 0 && (
        <Text style={[typography.caption, styles.eliminated]}>
          Eliminated: {eliminated.join(', ')}
        </Text>
      )}

      {game.rounds.length > 0 && (
        <Text style={[typography.caption, styles.hint]}>
          Tap a round number to edit or delete.
        </Text>
      )}

      {game.status === 'active' && (
        <View style={styles.actions}>
          <View style={styles.actionRow}>
            <PrimaryButton
              title="Add round"
              disabled={!canAddRound(game)}
              onPress={() => navigation.navigate('AddRound', { gameId })}
              style={styles.actionBtn}
            />
            {game.type === 'jackpot' && (
              <PrimaryButton
                title="Re-entry"
                variant="secondary"
                onPress={onReentryPress}
                style={styles.actionBtn}
              />
            )}
            <PrimaryButton
              title="Finish"
              variant="secondary"
              onPress={() => {
                Alert.alert('Finish game', 'Mark this game as finished?', [
                  { text: 'Cancel', style: 'cancel' },
                  { text: 'Finish', onPress: () => finishGame(gameId) },
                ]);
              }}
              style={styles.actionBtn}
            />
          </View>
          {game.type === 'jackpot' && showReentry && (
            <View style={styles.reentryBox}>
              <Text style={typography.caption}>Choose player to re-enter</Text>
              <View style={styles.reentryRow}>
                {game.eliminatedIds
                  .slice()
                  .sort((a, b) =>
                    byPlayerName(
                      { name: playersById[a]?.name ?? '' },
                      { name: playersById[b]?.name ?? '' },
                    ),
                  )
                  .map((id) => (
                    <PrimaryButton
                      key={id}
                      title={playersById[id]?.name ?? id}
                      onPress={() => chooseReentry(id)}
                      style={styles.reentryChip}
                    />
                  ))}
              </View>
              <PrimaryButton
                title="Cancel"
                variant="secondary"
                onPress={() => setShowReentry(false)}
              />
            </View>
          )}
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  content: { padding: spacing.lg, paddingBottom: spacing.xl * 2 },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.bg,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.xs,
  },
  nameInput: {
    ...typography.title,
    flex: 1,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    paddingVertical: spacing.xs,
  },
  dealerRow: {
    marginTop: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  eliminated: { marginTop: spacing.sm },
  dealerGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  dealerLabel: {
    ...typography.caption,
    fontWeight: '600',
  },
  dealerChip: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 6,
    paddingVertical: spacing.xs,
    paddingHorizontal: spacing.md,
  },
  dealerValue: {
    ...typography.body,
    fontWeight: '600',
  },
  tableWrap: {
    marginTop: spacing.lg,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    alignSelf: 'stretch',
    overflow: 'hidden',
  },
  actions: { marginTop: spacing.md, gap: spacing.sm },
  actionRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  actionBtn: {
    flex: 1,
    paddingHorizontal: spacing.sm,
  },
  reentryBox: {
    backgroundColor: colors.accentSoft,
    padding: spacing.md,
    gap: spacing.sm,
  },
  reentryRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  reentryChip: {
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
  },
  hint: { marginTop: spacing.md },
});
