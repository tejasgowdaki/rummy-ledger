import React, { useState } from 'react';
import {
  Alert,
  FlatList,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { IconButton } from '../components/IconButton';
import { PrimaryButton } from '../components/PrimaryButton';
import { useAppStore } from '../context/AppStore';
import { RootStackParamList } from '../navigation/types';
import { colors, spacing, typography } from '../theme/theme';

type Props = NativeStackScreenProps<RootStackParamList, 'Players'>;

export function PlayersScreen(_props: Props) {
  const { players, addPlayer, updatePlayer, deletePlayer } = useAppStore();
  const [name, setName] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');

  const onAdd = async () => {
    const player = await addPlayer(name);
    if (!player) {
      Alert.alert('Could not add', 'Enter a unique non-empty name.');
      return;
    }
    setName('');
  };

  const onDelete = (id: string, playerName: string) => {
    Alert.alert('Delete player', `Remove ${playerName} from saved players?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () => deletePlayer(id),
      },
    ]);
  };

  return (
    <View style={styles.screen}>
      <View style={styles.addRow}>
        <TextInput
          style={styles.input}
          placeholder="Player name"
          value={name}
          onChangeText={setName}
          onSubmitEditing={onAdd}
        />
        <PrimaryButton title="Add" onPress={onAdd} style={styles.addBtn} />
      </View>
      <FlatList
        data={players}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        ListEmptyComponent={
          <Text style={typography.caption}>No saved players yet.</Text>
        }
        renderItem={({ item }) => (
          <View style={styles.row}>
            {editingId === item.id ? (
              <>
                <TextInput
                  style={[styles.input, { flex: 1 }]}
                  value={editName}
                  onChangeText={setEditName}
                  autoFocus
                />
                <IconButton
                  name="checkmark"
                  color={colors.accent}
                  onPress={async () => {
                    await updatePlayer(item.id, editName);
                    setEditingId(null);
                  }}
                />
                <IconButton
                  name="close"
                  color={colors.muted}
                  onPress={() => setEditingId(null)}
                />
              </>
            ) : (
              <>
                <Text style={[typography.body, { flex: 1 }]}>{item.name}</Text>
                <IconButton
                  name="create-outline"
                  color={colors.accent}
                  onPress={() => {
                    setEditingId(item.id);
                    setEditName(item.name);
                  }}
                />
                <IconButton
                  name="trash-outline"
                  color={colors.danger}
                  onPress={() => onDelete(item.id, item.name)}
                />
              </>
            )}
          </View>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg, padding: spacing.lg },
  addRow: { flexDirection: 'row', gap: spacing.sm, marginBottom: spacing.lg },
  input: {
    flex: 1,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    fontSize: 16,
  },
  addBtn: { paddingHorizontal: spacing.lg },
  list: { paddingBottom: spacing.xl },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    paddingVertical: spacing.sm,
    paddingLeft: spacing.md,
    paddingRight: spacing.xs,
    marginBottom: spacing.sm,
  },
});
