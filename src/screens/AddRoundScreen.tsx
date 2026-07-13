import React, { useMemo, useState } from 'react';
import {
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { JokerPicker } from '../components/JokerPicker';
import { PrimaryButton } from '../components/PrimaryButton';
import { ShortcutBar } from '../components/ShortcutBar';
import { useAppStore } from '../context/AppStore';
import {
  createId,
  dealerForUpcomingRound,
  isDoubledRound,
  kindForShortcut,
  pointsForShortcut,
  requiresJoker,
  RoundScore,
  ScoreKind,
  scoringPlayerIds,
  validateRoundScores,
  validationMessage,
} from '../domain';
import { RootStackParamList } from '../navigation/types';
import { cellColor } from '../theme/helpers';
import { colors, spacing, typography } from '../theme/theme';

type Props = NativeStackScreenProps<RootStackParamList, 'AddRound'>;

type DraftScore = {
  pointsText: string;
  kind: ScoreKind;
};

function digitsOnly(text: string): string {
  return text.replace(/[^0-9]/g, '');
}

export function AddRoundScreen({ navigation, route }: Props) {
  const { gameId, roundId, readOnly } = route.params;
  const { games, players, addRound, updateRound } = useAppStore();
  const game = games.find((g) => g.id === gameId);

  const existing = game?.rounds.find((r) => r.id === roundId);
  const roundNumber = existing
    ? game!.rounds.findIndex((r) => r.id === roundId) + 1
    : (game?.rounds.length ?? 0) + 1;

  const activeIds = useMemo(() => {
    if (!game) return [];
    if (existing) {
      return existing.scores.map((s) => s.playerId);
    }
    return scoringPlayerIds(game);
  }, [game, existing]);

  const defaultDealer = game
    ? existing?.dealerId ?? dealerForUpcomingRound(game, game.settingsSnapshot)
    : '';

  const [dealerId, setDealerId] = useState(defaultDealer);
  const [joker, setJoker] = useState(existing?.joker ?? '');
  const [activePlayerId, setActivePlayerId] = useState(activeIds[0] ?? '');
  const [drafts, setDrafts] = useState<Record<string, DraftScore>>(() => {
    const init: Record<string, DraftScore> = {};
    for (const id of activeIds) {
      const score = existing?.scores.find((s) => s.playerId === id);
      init[id] = {
        pointsText: score ? String(score.points) : '',
        kind: score?.kind ?? 'normal',
      };
    }
    return init;
  });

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

  const needsJoker = requiresJoker(game.type, roundNumber);
  const doubled = isDoubledRound(game.type, roundNumber);
  const locked = !!readOnly || game.status !== 'active';

  const setScore = (playerId: string, pointsText: string, kind: ScoreKind) => {
    setDrafts((prev) => ({
      ...prev,
      [playerId]: { pointsText, kind },
    }));
  };

  const applyShortcut = (shortcut: 'S' | 'D' | 'MD' | 'B') => {
    if (!activePlayerId || locked) return;
    const kind = kindForShortcut(shortcut);
    const points = pointsForShortcut(
      shortcut,
      game.type,
      roundNumber,
      game.settingsSnapshot,
    );
    setScore(activePlayerId, String(points), kind);
    const idx = activeIds.indexOf(activePlayerId);
    if (idx >= 0 && idx < activeIds.length - 1) {
      setActivePlayerId(activeIds[idx + 1]);
    }
  };

  const onSave = async () => {
    const scores: RoundScore[] = activeIds.map((id) => {
      const d = drafts[id];
      const points = parseInt(d?.pointsText ?? '', 10);
      return {
        playerId: id,
        points: Number.isFinite(points) ? points : -1,
        kind: d?.kind ?? 'normal',
      };
    });

    for (const s of scores) {
      if (s.points === 0) s.kind = 'show';
      else if (s.kind === 'show') s.kind = 'normal';
    }

    const error = validateRoundScores({
      type: game.type,
      roundNumber,
      playerIds: activeIds,
      scores,
      joker: needsJoker ? joker : null,
      settings: game.settingsSnapshot,
    });

    if (error) {
      Alert.alert('Invalid round', validationMessage(error));
      return;
    }

    const payload = {
      id: existing?.id ?? createId(),
      dealerId,
      joker: needsJoker ? joker.trim() : null,
      scores,
    };

    if (existing) {
      await updateRound(gameId, payload);
    } else {
      await addRound(gameId, payload);
    }
    navigation.goBack();
  };

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      <Text style={typography.subtitle}>Round {roundNumber}</Text>
      {doubled && (
        <Text style={styles.banner}>
          Doubled round — no joker; enter final (doubled) scores. Book max{' '}
          {game.settingsSnapshot.secretSeven.bookMax * 2}.
        </Text>
      )}

      <Text style={typography.caption}>Dealer</Text>
      <View style={styles.chipRow}>
        {game.playerIds
          .filter((id) => !game.eliminatedIds.includes(id) || id === dealerId)
          .map((id) => (
            <PrimaryButton
              key={id}
              title={playersById[id]?.name ?? '?'}
              variant={dealerId === id ? 'primary' : 'secondary'}
              disabled={locked}
              onPress={() => setDealerId(id)}
              style={styles.chip}
            />
          ))}
      </View>

      {needsJoker && (
        <>
          <Text style={typography.caption}>Joker</Text>
          <JokerPicker
            value={joker}
            onChange={setJoker}
            disabled={locked}
          />
        </>
      )}

      {!locked && (
        <>
          <Text style={[typography.caption, styles.mt]}>Shortcuts</Text>
          <ShortcutBar gameType={game.type} onSelect={applyShortcut} />
        </>
      )}

      {activeIds.map((id) => {
        const d = drafts[id] ?? { pointsText: '', kind: 'normal' as ScoreKind };
        const selected = activePlayerId === id;
        return (
          <View
            key={id}
            style={[styles.scoreRow, selected && styles.scoreRowActive]}
          >
            <PrimaryButton
              title={playersById[id]?.name ?? '?'}
              variant={selected ? 'primary' : 'secondary'}
              disabled={locked}
              onPress={() => setActivePlayerId(id)}
              style={styles.nameBtn}
            />
            <TextInput
              style={[
                styles.scoreInput,
                { backgroundColor: cellColor(d.kind) },
              ]}
              keyboardType="number-pad"
              inputMode="numeric"
              editable={!locked}
              value={d.pointsText}
              onFocus={() => setActivePlayerId(id)}
              onChangeText={(t) => {
                const cleaned = digitsOnly(t);
                let kind = d.kind;
                const n = parseInt(cleaned, 10);
                if (cleaned === '' || n > 0) {
                  if (kind === 'show') kind = 'normal';
                }
                if (cleaned !== '' && n === 0) kind = 'show';
                setScore(id, cleaned, kind);
              }}
              placeholder="0"
            />
          </View>
        );
      })}

      {!locked && (
        <PrimaryButton
          title={existing ? 'Save changes' : 'Save round'}
          onPress={onSave}
          style={styles.mt}
        />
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
  banner: {
    backgroundColor: colors.accentSoft,
    padding: spacing.md,
    marginVertical: spacing.md,
    color: colors.text,
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
    marginVertical: spacing.sm,
  },
  chip: { paddingVertical: spacing.sm, paddingHorizontal: spacing.md },
  mt: { marginTop: spacing.lg },
  scoreRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
    marginTop: spacing.sm,
    padding: spacing.sm,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  scoreRowActive: {
    borderColor: colors.accent,
  },
  nameBtn: { paddingVertical: spacing.sm, paddingHorizontal: spacing.md },
  scoreInput: {
    width: 80,
    marginLeft: 'auto',
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.sm,
    fontSize: 16,
    textAlign: 'right',
    backgroundColor: colors.bg,
  },
});
