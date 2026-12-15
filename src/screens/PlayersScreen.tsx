import React, { useMemo, useState } from 'react';
import {
  Alert,
  FlatList,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { IconButton } from '../components/IconButton';
import { PrimaryButton } from '../components/PrimaryButton';
import { useAppStore } from '../context/AppStore';
import { PlayerGroup } from '../domain';
import { RootStackParamList } from '../navigation/types';
import { byGroupName, byPlayerName } from '../theme/helpers';
import { colors, spacing, typography } from '../theme/theme';

type Props = NativeStackScreenProps<RootStackParamList, 'Players'>;
type Tab = 'players' | 'groups';

export function PlayersScreen(_props: Props) {
  const {
    players,
    groups,
    addPlayer,
    updatePlayer,
    deletePlayer,
    createGroup,
    updateGroup,
    deleteGroup,
  } = useAppStore();
  const [tab, setTab] = useState<Tab>('players');
  const [name, setName] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [groupEditor, setGroupEditor] = useState<PlayerGroup | 'new' | null>(
    null,
  );
  const [groupName, setGroupName] = useState('');
  const [groupPlayerIds, setGroupPlayerIds] = useState<string[]>([]);

  const sortedPlayers = useMemo(
    () => [...players].sort(byPlayerName),
    [players],
  );
  const sortedGroups = useMemo(() => [...groups].sort(byGroupName), [groups]);
  const playersById = useMemo(
    () => Object.fromEntries(players.map((p) => [p.id, p])),
    [players],
  );
  const groupSelected = useMemo(
    () => new Set(groupPlayerIds),
    [groupPlayerIds],
  );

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

  const openNewGroup = () => {
    setGroupEditor('new');
    setGroupName('');
    setGroupPlayerIds([]);
  };

  const openEditGroup = (group: PlayerGroup) => {
    setGroupEditor(group);
    setGroupName(group.name);
    setGroupPlayerIds([...group.playerIds]);
  };

  const closeGroupEditor = () => {
    setGroupEditor(null);
    setGroupName('');
    setGroupPlayerIds([]);
  };

  const toggleGroupPlayer = (id: string) => {
    setGroupPlayerIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  };

  const saveGroup = async () => {
    if (groupEditor === 'new') {
      const group = await createGroup(groupName, groupPlayerIds);
      if (!group) {
        Alert.alert('Could not create', 'Enter a unique non-empty group name.');
        return;
      }
    } else if (groupEditor) {
      const ok = await updateGroup(groupEditor.id, groupName, groupPlayerIds);
      if (!ok) {
        Alert.alert('Could not save', 'Enter a unique non-empty group name.');
        return;
      }
    }
    closeGroupEditor();
  };

  const onDeleteGroup = (group: PlayerGroup) => {
    Alert.alert('Delete group', `Remove group “${group.name}”?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () => deleteGroup(group.id),
      },
    ]);
  };

  if (groupEditor) {
    return (
      <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
        <Text style={typography.subtitle}>
          {groupEditor === 'new' ? 'New group' : 'Edit group'}
        </Text>
        <Text style={typography.caption}>Group name</Text>
        <TextInput
          style={styles.input}
          value={groupName}
          onChangeText={setGroupName}
          placeholder="Group name"
          autoCapitalize="words"
        />
        <Text style={[typography.caption, styles.sectionLabel]}>
          Members ({groupPlayerIds.length})
        </Text>
        {sortedPlayers.length === 0 ? (
          <Text style={typography.caption}>
            Add players in the All Players tab first.
          </Text>
        ) : (
          sortedPlayers.map((p) => {
            const on = groupSelected.has(p.id);
            return (
              <Pressable
                key={p.id}
                style={[styles.row, on && styles.rowOn]}
                onPress={() => toggleGroupPlayer(p.id)}
              >
                <Text style={[typography.body, { flex: 1 }]}>{p.name}</Text>
                <Text style={typography.caption}>{on ? 'Added' : 'Add'}</Text>
              </Pressable>
            );
          })
        )}
        <View style={styles.footerActions}>
          <PrimaryButton title="Save group" onPress={saveGroup} />
          <PrimaryButton
            title="Cancel"
            variant="secondary"
            onPress={closeGroupEditor}
          />
        </View>
      </ScrollView>
    );
  }

  return (
    <View style={styles.screen}>
      <View style={styles.tabs}>
        <Pressable
          style={[styles.tab, tab === 'players' && styles.tabOn]}
          onPress={() => setTab('players')}
        >
          <Text
            style={[styles.tabText, tab === 'players' && styles.tabTextOn]}
          >
            All Players
          </Text>
        </Pressable>
        <Pressable
          style={[styles.tab, tab === 'groups' && styles.tabOn]}
          onPress={() => setTab('groups')}
        >
          <Text style={[styles.tabText, tab === 'groups' && styles.tabTextOn]}>
            Groups
          </Text>
        </Pressable>
      </View>

      {tab === 'players' ? (
        <>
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
            data={sortedPlayers}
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
                      style={[styles.input, { flex: 1, marginBottom: 0 }]}
                      value={editName}
                      onChangeText={setEditName}
                      autoFocus
                    />
                    <IconButton
                      name="checkmark"
                      color={colors.accent}
                      onPress={async () => {
                        const ok = await updatePlayer(item.id, editName);
                        if (!ok) {
                          Alert.alert(
                            'Could not save',
                            'Enter a unique non-empty name.',
                          );
                          return;
                        }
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
                    <Text style={[typography.body, { flex: 1 }]}>
                      {item.name}
                    </Text>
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
        </>
      ) : (
        <>
          <PrimaryButton
            title="Create group"
            onPress={openNewGroup}
            style={styles.createGroupBtn}
          />
          <FlatList
            data={sortedGroups}
            keyExtractor={(item) => item.id}
            contentContainerStyle={styles.list}
            ListEmptyComponent={
              <Text style={typography.caption}>No groups yet.</Text>
            }
            renderItem={({ item }) => {
              const memberNames = item.playerIds
                .map((id) => playersById[id]?.name)
                .filter(Boolean)
                .join(', ');
              return (
                <View style={styles.groupCard}>
                  <View style={styles.groupHeader}>
                    <View style={{ flex: 1 }}>
                      <Text style={typography.subtitle}>{item.name}</Text>
                      <Text style={typography.caption}>
                        {item.playerIds.length} player
                        {item.playerIds.length === 1 ? '' : 's'}
                        {memberNames ? ` · ${memberNames}` : ''}
                      </Text>
                    </View>
                    <IconButton
                      name="create-outline"
                      color={colors.accent}
                      onPress={() => openEditGroup(item)}
                    />
                    <IconButton
                      name="trash-outline"
                      color={colors.danger}
                      onPress={() => onDeleteGroup(item)}
                    />
                  </View>
                </View>
              );
            }}
          />
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg, padding: spacing.lg },
  content: { paddingBottom: spacing.xl * 2 },
  tabs: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginBottom: spacing.lg,
  },
  tab: {
    flex: 1,
    paddingVertical: spacing.sm,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    borderRadius: 6,
  },
  tabOn: {
    borderColor: colors.accent,
    backgroundColor: colors.accentSoft,
  },
  tabText: {
    ...typography.body,
    fontWeight: '600',
    color: colors.muted,
  },
  tabTextOn: {
    color: colors.accent,
  },
  addRow: { flexDirection: 'row', gap: spacing.sm, marginBottom: spacing.lg },
  input: {
    flex: 1,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    fontSize: 16,
    marginBottom: spacing.md,
  },
  addBtn: { paddingHorizontal: spacing.lg },
  createGroupBtn: { marginBottom: spacing.md },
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
  rowOn: {
    borderColor: colors.accent,
    backgroundColor: colors.accentSoft,
  },
  sectionLabel: { marginBottom: spacing.sm },
  groupCard: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    marginBottom: spacing.sm,
  },
  groupHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  footerActions: { marginTop: spacing.lg, gap: spacing.sm },
});
