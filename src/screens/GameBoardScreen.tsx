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
import { PrimaryButton } from '../components/PrimaryButton';
import { ScoreTable } from '../components/ScoreTable';
import { useAppStore } from '../context/AppStore';
import { canAddRound, dealerForUpcomingRound } from '../domain';
import { RootStackParamList } from '../navigation/types';
import { gameTypeLabel } from '../theme/helpers';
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

  const nextDealerId = dealerForUpcomingRound(game, game.settingsSnapshot);
  const nextDealer = playersById[nextDealerId]?.name ?? '?';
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
      <TextInput
        style={styles.nameInput}
        value={nameDraft}
        onChangeText={setNameDraft}
        onBlur={saveName}
        onSubmitEditing={saveName}
        autoCapitalize="none"
      />
      <Text style={typography.caption}>
        {gameTypeLabel(game.type)} ·{' '}
        {game.status === 'active' ? 'In progress' : 'Finished'} · Round{' '}
        {game.rounds.length}
        {game.type === 'secret_seven' ? ' / 7' : ''}
      </Text>
      {game.status === 'active' && (
        <Text style={[typography.body, styles.dealer]}>
          Next dealer: {nextDealer}
        </Text>
      )}
      {eliminated.length > 0 && (
        <Text style={typography.caption}>
          Eliminated: {eliminated.join(', ')}
        </Text>
      )}

      <View style={styles.tableWrap}>
        <ScoreTable
          game={game}
          playersById={playersById}
          onRoundPress={onRoundPress}
        />
      </View>

      {game.status === 'active' && (
        <View style={styles.actions}>
          <PrimaryButton
            title="Add round"
            disabled={!canAddRound(game)}
            onPress={() => navigation.navigate('AddRound', { gameId })}
          />
          {game.type === 'jackpot' && (
            <>
              <PrimaryButton
                title="Re-entry"
                variant="secondary"
                onPress={onReentryPress}
              />
              {showReentry && (
                <View style={styles.reentryBox}>
                  <Text style={typography.caption}>Choose player to re-enter</Text>
                  <View style={styles.reentryRow}>
                    {game.eliminatedIds.map((id) => (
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
            </>
          )}
          <PrimaryButton
            title="Finish game"
            variant="secondary"
            onPress={() => {
              Alert.alert('Finish game', 'Mark this game as finished?', [
                { text: 'Cancel', style: 'cancel' },
                { text: 'Finish', onPress: () => finishGame(gameId) },
              ]);
            }}
          />
        </View>
      )}

      {game.rounds.length > 0 && (
        <Text style={[typography.caption, styles.hint]}>
          Tap a round number to edit or delete.
        </Text>
      )}

      <View style={styles.lockedBox}>
        <Text style={typography.subtitle}>Locked settings</Text>
        <Text style={typography.caption}>
          Fixed when this game was created. Changing Settings won’t affect it.
        </Text>
        {game.type === 'secret_seven' ? (
          <Text style={[typography.body, styles.lockedLine]}>
            Book max {game.settingsSnapshot.secretSeven.bookMax} (×2 on rounds 1
            & 7)
          </Text>
        ) : (
          <>
            <Text style={[typography.body, styles.lockedLine]}>
              Max {game.settingsSnapshot.jackpot.maxPoints} · Drop{' '}
              {game.settingsSnapshot.jackpot.drop} · Mid{' '}
              {game.settingsSnapshot.jackpot.midDrop} · Book{' '}
              {game.settingsSnapshot.jackpot.book}
            </Text>
            <Text style={[typography.body, styles.lockedLine]}>
              {game.settingsSnapshot.jackpot.advanceDealerOnEliminatedNext
                ? 'Dealer advances if next is eliminated'
                : 'Dealer stays if next is eliminated'}
            </Text>
            <Text style={[typography.body, styles.lockedLine]}>
              {game.settingsSnapshot.jackpot.reentryExtraPoint
                ? 'Re-entry at max of remaining + 1'
                : 'Re-entry at max of remaining'}
            </Text>
          </>
        )}
      </View>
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
  nameInput: {
    ...typography.title,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    paddingVertical: spacing.xs,
    marginBottom: spacing.xs,
  },
  dealer: { marginTop: spacing.sm, fontWeight: '600' },
  tableWrap: {
    marginTop: spacing.lg,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    alignSelf: 'stretch',
    overflow: 'hidden',
  },
  actions: { marginTop: spacing.lg, gap: spacing.sm },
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
  lockedBox: {
    marginTop: spacing.lg,
    backgroundColor: colors.accentSoft,
    padding: spacing.md,
    gap: spacing.xs,
  },
  lockedLine: {
    marginTop: spacing.xs,
  },
});
