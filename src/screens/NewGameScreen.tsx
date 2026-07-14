import React, { useMemo, useState } from 'react';
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { PrimaryButton } from '../components/PrimaryButton';
import { useAppStore } from '../context/AppStore';
import { defaultGameName } from '../domain';
import { RootStackParamList } from '../navigation/types';
import { gameTypeLabel } from '../theme/helpers';
import { colors, spacing, typography } from '../theme/theme';

type Props = NativeStackScreenProps<RootStackParamList, 'NewGame'>;

export function NewGameScreen({ navigation, route }: Props) {
  const { type } = route.params;
  const { players, settings, createGame } = useAppStore();
  const [orderedIds, setOrderedIds] = useState<string[]>([]);
  const [gameName, setGameName] = useState(() => defaultGameName(type));

  const selected = useMemo(
    () => new Set(orderedIds),
    [orderedIds],
  );

  const playersById = useMemo(
    () => Object.fromEntries(players.map((p) => [p.id, p])),
    [players],
  );

  const toggle = (id: string) => {
    setOrderedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  };

  const move = (id: string, dir: -1 | 1) => {
    setOrderedIds((prev) => {
      const i = prev.indexOf(id);
      const j = i + dir;
      if (i < 0 || j < 0 || j >= prev.length) return prev;
      const next = [...prev];
      [next[i], next[j]] = [next[j], next[i]];
      return next;
    });
  };

  const start = async () => {
    if (orderedIds.length < 2) {
      Alert.alert('Need players', 'Select at least 2 players in deal order.');
      return;
    }
    const game = await createGame(type, orderedIds, gameName);
    navigation.replace('GameBoard', { gameId: game.id });
  };

  const rules =
    type === 'secret_seven'
      ? [
          '7 rounds total',
          `Book max ${settings.secretSeven.bookMax} (×2 on rounds 1 & 7)`,
          'Rounds 1 & 7: scores count double',
          'No drop / mid-drop',
          'Last listed player deals round 1',
          'Settings are locked after the game starts',
        ]
      : [
          'Unlimited rounds',
          `Eliminate at ≥ ${settings.jackpot.maxPoints}`,
          `Drop ${settings.jackpot.drop} · Mid ${settings.jackpot.midDrop} · Book ${settings.jackpot.book}`,
          settings.jackpot.advanceDealerOnEliminatedNext
            ? 'Dealer advances if next player is eliminated'
            : 'Dealer stays if next player is eliminated (default)',
          settings.jackpot.reentryExtraPoint
            ? 'Re-entry at max of remaining + 1'
            : 'Re-entry at max of remaining players',
          'Last listed player deals round 1',
          'Settings are locked after the game starts',
        ];

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      <Text style={typography.title}>{gameTypeLabel(type)}</Text>
      <Text style={[typography.caption, styles.gap]}>
        Add players in turn order. Last player deals first.
      </Text>

      <Text style={typography.caption}>Game name</Text>
      <TextInput
        style={styles.nameInput}
        value={gameName}
        onChangeText={setGameName}
        placeholder={defaultGameName(type)}
        autoCapitalize="none"
      />

      <View style={styles.infoBox}>
        {rules.map((r) => (
          <Text key={r} style={typography.body}>
            · {r}
          </Text>
        ))}
        <Pressable onPress={() => navigation.navigate('Settings')}>
          <Text style={styles.link}>Change in Settings</Text>
        </Pressable>
      </View>

      <Text style={typography.subtitle}>Saved players</Text>
      {players.length === 0 ? (
        <View style={styles.gap}>
          <Text style={typography.caption}>No players saved yet.</Text>
          <PrimaryButton
            title="Add players"
            variant="secondary"
            onPress={() => navigation.navigate('Players')}
          />
        </View>
      ) : (
        <>
          {orderedIds.map((id, order) => {
            const p = playersById[id];
            if (!p) return null;
            return (
              <Pressable
                key={p.id}
                style={[styles.playerRow, styles.playerOn]}
                onPress={() => toggle(p.id)}
              >
                <Text style={typography.body}>
                  {order + 1}. {p.name}
                </Text>
                <View style={styles.moveRow}>
                  <PrimaryButton
                    title="↑"
                    variant="secondary"
                    disabled={order === 0}
                    onPress={() => move(p.id, -1)}
                    style={styles.moveBtn}
                  />
                  <PrimaryButton
                    title="↓"
                    variant="secondary"
                    disabled={order === orderedIds.length - 1}
                    onPress={() => move(p.id, 1)}
                    style={styles.moveBtn}
                  />
                </View>
              </Pressable>
            );
          })}
          {players
            .filter((p) => !selected.has(p.id))
            .map((p) => (
              <Pressable
                key={p.id}
                style={styles.playerRow}
                onPress={() => toggle(p.id)}
              >
                <Text style={typography.body}>{p.name}</Text>
              </Pressable>
            ))}
        </>
      )}

      <View style={styles.footer}>
        <Text style={typography.caption}>
          Selected: {orderedIds.length} (min 2)
        </Text>
        <PrimaryButton title="Start game" onPress={start} />
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  content: { padding: spacing.lg, paddingBottom: spacing.xl * 2 },
  gap: { marginVertical: spacing.md },
  nameInput: {
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    fontSize: 16,
    marginBottom: spacing.lg,
  },
  infoBox: {
    backgroundColor: colors.accentSoft,
    padding: spacing.md,
    marginBottom: spacing.lg,
    gap: spacing.xs,
  },
  link: {
    marginTop: spacing.sm,
    color: colors.accent,
    fontWeight: '700',
    textDecorationLine: 'underline',
  },
  playerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    marginTop: spacing.sm,
  },
  playerOn: {
    borderColor: colors.accent,
    backgroundColor: colors.accentSoft,
  },
  moveRow: { flexDirection: 'row', gap: spacing.xs },
  moveBtn: { paddingVertical: 4, paddingHorizontal: 10 },
  footer: { marginTop: spacing.xl, gap: spacing.md },
});
