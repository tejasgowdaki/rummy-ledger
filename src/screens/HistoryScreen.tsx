import React from 'react';
import { FlatList, StyleSheet, Text, View } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { GameCard, gameCardCaption } from '../components/GameCard';
import { useAppStore } from '../context/AppStore';
import { RootStackParamList } from '../navigation/types';
import { colors, spacing, typography } from '../theme/theme';

type Props = NativeStackScreenProps<RootStackParamList, 'History'>;

export function HistoryScreen({ navigation }: Props) {
  const { games, deleteGame } = useAppStore();
  const finished = games.filter((g) => g.status === 'finished');

  return (
    <View style={styles.screen}>
      <FlatList
        data={finished}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        ListEmptyComponent={
          <Text style={typography.caption}>No finished games yet.</Text>
        }
        renderItem={({ item }) => (
          <GameCard
            game={item}
            caption={`${gameCardCaption(item)} · ${new Date(item.createdAt).toLocaleString()}`}
            onPress={() =>
              navigation.navigate('GameBoard', { gameId: item.id })
            }
            onDelete={() => deleteGame(item.id)}
          />
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  list: { padding: spacing.lg, paddingBottom: spacing.xl * 2 },
});
