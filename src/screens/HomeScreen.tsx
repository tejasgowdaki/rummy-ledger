import React from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { GameCard, gameCardCaption } from '../components/GameCard';
import { PrimaryButton } from '../components/PrimaryButton';
import { APP_NAME } from '../constants';
import { useAppStore } from '../context/AppStore';
import { RootStackParamList } from '../navigation/types';
import { colors, spacing, typography } from '../theme/theme';

type Props = NativeStackScreenProps<RootStackParamList, 'Home'>;

export function HomeScreen({ navigation }: Props) {
  const insets = useSafeAreaInsets();
  const { ready, games, players, deleteGame } = useAppStore();
  const active = games.filter((g) => g.status === 'active');
  const finished = games.filter((g) => g.status === 'finished').slice(0, 5);

  if (!ready) {
    return (
      <View style={styles.center}>
        <ActivityIndicator color={colors.accent} />
      </View>
    );
  }

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={[
        styles.content,
        { paddingTop: insets.top + spacing.lg },
      ]}
    >
      <Text style={[typography.title, styles.title]}>{APP_NAME}</Text>

      {active.length > 0 && (
        <View style={styles.section}>
          <Text style={typography.subtitle}>Continue</Text>
          {active.map((g) => (
            <GameCard
              key={g.id}
              game={g}
              caption={gameCardCaption(g)}
              onPress={() => navigation.navigate('GameBoard', { gameId: g.id })}
              onDelete={() => deleteGame(g.id)}
            />
          ))}
        </View>
      )}

      <View style={[styles.section, styles.newGameRow]}>
        <Pressable
          style={[styles.newGameBtn, styles.secretSevenBtn]}
          onPress={() =>
            navigation.navigate('NewGame', { type: 'secret_seven' })
          }
        >
          <Text style={styles.newGameText}>New Secret Seven</Text>
        </Pressable>
        <Pressable
          style={[styles.newGameBtn, styles.jackpotBtn]}
          onPress={() => navigation.navigate('NewGame', { type: 'jackpot' })}
        >
          <Text style={styles.newGameText}>New Jackpot</Text>
        </Pressable>
      </View>

      <View style={styles.section}>
        <PrimaryButton
          title={`Players (${players.length})`}
          variant="secondary"
          onPress={() => navigation.navigate('Players')}
        />
        <View style={{ height: spacing.sm }} />
        <PrimaryButton
          title="Settings"
          variant="secondary"
          onPress={() => navigation.navigate('Settings')}
        />
        <View style={{ height: spacing.sm }} />
        <PrimaryButton
          title="History"
          variant="secondary"
          onPress={() => navigation.navigate('History')}
        />
      </View>

      {finished.length > 0 && (
        <View style={styles.section}>
          <Text style={typography.subtitle}>Recent finished</Text>
          {finished.map((g) => (
            <GameCard
              key={g.id}
              game={g}
              caption={gameCardCaption(g, { includeDate: true })}
              onPress={() => navigation.navigate('GameBoard', { gameId: g.id })}
              onDelete={() => deleteGame(g.id)}
            />
          ))}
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
  title: { marginBottom: spacing.lg },
  section: { marginBottom: spacing.xl },
  newGameRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  newGameBtn: {
    flex: 1,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.sm,
    borderRadius: 6,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  secretSevenBtn: {
    backgroundColor: '#D8EDE6',
    borderColor: '#A7D0C3',
  },
  jackpotBtn: {
    backgroundColor: '#F3E6D8',
    borderColor: '#E0C4A8',
  },
  newGameText: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.text,
    textAlign: 'center',
  },
});
