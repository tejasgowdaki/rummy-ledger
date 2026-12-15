import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Alert,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useHeaderHeight } from '@react-navigation/elements';
import { PrimaryButton } from '../components/PrimaryButton';
import { ShortcutBar } from '../components/ShortcutBar';
import { useAppStore } from '../context/AppStore';
import {
  createId,
  dealerForUpcomingRound,
  isDoubledRound,
  kindForShortcut,
  pointsForShortcut,
  RoundScore,
  ScoreKind,
  scoringPlayerIds,
  validateRoundScores,
  validationMessage,
} from '../domain';
import { RootStackParamList } from '../navigation/types';
import { cellColor, byPlayerName } from '../theme/helpers';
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
  const headerHeight = useHeaderHeight();
  const scrollRef = useRef<ScrollView>(null);
  const rowY = useRef<Record<string, number>>({});
  const inputRefs = useRef<Record<string, TextInput | null>>({});
  const [keyboardHeight, setKeyboardHeight] = useState(0);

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

  useEffect(() => {
    const showEvent = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvent = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';
    const showSub = Keyboard.addListener(showEvent, (e) => {
      setKeyboardHeight(e.endCoordinates.height);
    });
    const hideSub = Keyboard.addListener(hideEvent, () => {
      setKeyboardHeight(0);
    });
    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, []);

  if (!game) {
    return (
      <View style={styles.center}>
        <Text>Game not found.</Text>
      </View>
    );
  }

  const doubled = isDoubledRound(game.type, roundNumber);
  const locked = !!readOnly || game.status !== 'active';

  const setScore = (playerId: string, pointsText: string, kind: ScoreKind) => {
    setDrafts((prev) => ({
      ...prev,
      [playerId]: { pointsText, kind },
    }));
  };

  const scrollToPlayer = (playerId: string) => {
    const y = rowY.current[playerId];
    if (y == null) return;
    setTimeout(() => {
      scrollRef.current?.scrollTo({
        y: Math.max(0, y - spacing.lg),
        animated: true,
      });
    }, Platform.OS === 'ios' ? 50 : 120);
  };

  const selectPlayer = (playerId: string) => {
    setActivePlayerId(playerId);
    scrollToPlayer(playerId);
    setTimeout(() => {
      const input = inputRefs.current[playerId];
      if (!input) return;
      input.focus();
      const len = (drafts[playerId]?.pointsText ?? '').length;
      input.setSelection(0, len);
    }, Platform.OS === 'ios' ? 50 : 120);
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
      selectPlayer(activeIds[idx + 1]);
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
      settings: game.settingsSnapshot,
    });

    if (error) {
      Alert.alert('Invalid round', validationMessage(error));
      return;
    }

    const payload = {
      id: existing?.id ?? createId(),
      dealerId,
      joker: null,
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
    <KeyboardAvoidingView
      style={styles.screen}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      keyboardVerticalOffset={headerHeight}
    >
      <ScrollView
        ref={scrollRef}
        style={styles.screen}
        contentContainerStyle={[
          styles.content,
          { paddingBottom: spacing.xl * 2 + keyboardHeight },
        ]}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
      >
        <Text style={typography.subtitle}>Round {roundNumber}</Text>
        {doubled && (
          <Text style={styles.banner}>
            Doubled round — enter final (doubled) scores. Book max{' '}
            {game.settingsSnapshot.secretSeven.bookMax * 2}.
          </Text>
        )}

        <Text style={typography.caption}>Dealer</Text>
        <View style={styles.chipRow}>
          {game.playerIds
            .filter((id) => !game.eliminatedIds.includes(id) || id === dealerId)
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
                title={playersById[id]?.name ?? '?'}
                variant={dealerId === id ? 'primary' : 'secondary'}
                disabled={locked}
                onPress={() => setDealerId(id)}
                style={styles.chip}
              />
            ))}
        </View>

        {activeIds.map((id) => {
          const d =
            drafts[id] ?? { pointsText: '', kind: 'normal' as ScoreKind };
          const selected = activePlayerId === id;
          return (
            <View
              key={id}
              style={[styles.scoreBlock, selected && styles.scoreRowActive]}
              onLayout={(e) => {
                rowY.current[id] = e.nativeEvent.layout.y;
              }}
            >
              <View style={styles.scoreRow}>
                <PrimaryButton
                  title={playersById[id]?.name ?? '?'}
                  variant={selected ? 'primary' : 'secondary'}
                  disabled={locked}
                  onPress={() => selectPlayer(id)}
                  style={styles.nameBtn}
                />
                <TextInput
                  ref={(el) => {
                    inputRefs.current[id] = el;
                  }}
                  style={[
                    styles.scoreInput,
                    { backgroundColor: cellColor(d.kind) },
                  ]}
                  keyboardType="number-pad"
                  inputMode="numeric"
                  editable={!locked}
                  selectTextOnFocus
                  value={d.pointsText}
                  onFocus={() => {
                    setActivePlayerId(id);
                    scrollToPlayer(id);
                  }}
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
                  placeholderTextColor={colors.muted}
                />
              </View>
              {!locked && selected && (
                <ShortcutBar gameType={game.type} onSelect={applyShortcut} />
              )}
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
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  content: { padding: spacing.lg },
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
  scoreBlock: {
    marginTop: spacing.sm,
    padding: spacing.sm,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    gap: spacing.sm,
  },
  scoreRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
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
    color: colors.text,
    backgroundColor: colors.bg,
  },
});
