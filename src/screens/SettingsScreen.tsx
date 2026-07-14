import React, { useState } from 'react';
import {
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { PrimaryButton } from '../components/PrimaryButton';
import { useAppStore } from '../context/AppStore';
import { Settings } from '../domain';
import { RootStackParamList } from '../navigation/types';
import { colors, spacing, typography } from '../theme/theme';

type Props = NativeStackScreenProps<RootStackParamList, 'Settings'>;

function NumField({
  label,
  value,
  onChange,
}: {
  label: string;
  value: number;
  onChange: (n: number) => void;
}) {
  return (
    <View style={styles.field}>
      <Text style={typography.caption}>{label}</Text>
      <TextInput
        style={styles.input}
        keyboardType="number-pad"
        value={String(value)}
        onChangeText={(t) => {
          const n = parseInt(t, 10);
          if (!Number.isNaN(n) && n >= 0) onChange(n);
          if (t === '') onChange(0);
        }}
      />
    </View>
  );
}

export function SettingsScreen(_props: Props) {
  const { settings, updateSettings } = useAppStore();
  const [draft, setDraft] = useState<Settings>(structuredClone(settings));
  const [saved, setSaved] = useState(false);

  const onSave = async () => {
    await updateSettings(draft);
    setSaved(true);
    setTimeout(() => setSaved(false), 1500);
  };

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      <Text style={styles.notice}>
        These defaults apply only to new games. Games already created keep their
        own locked settings.
      </Text>
      <Text style={typography.subtitle}>Secret Seven</Text>
      <NumField
        label="Book / max points per round (doubled rounds use ×2)"
        value={draft.secretSeven.bookMax}
        onChange={(bookMax) =>
          setDraft({ ...draft, secretSeven: { bookMax } })
        }
      />

      <Text style={[typography.subtitle, styles.section]}>Jackpot</Text>
      <NumField
        label="Maximum points (elimination)"
        value={draft.jackpot.maxPoints}
        onChange={(maxPoints) =>
          setDraft({ ...draft, jackpot: { ...draft.jackpot, maxPoints } })
        }
      />
      <NumField
        label="Drop points"
        value={draft.jackpot.drop}
        onChange={(drop) =>
          setDraft({ ...draft, jackpot: { ...draft.jackpot, drop } })
        }
      />
      <NumField
        label="Mid drop points"
        value={draft.jackpot.midDrop}
        onChange={(midDrop) =>
          setDraft({ ...draft, jackpot: { ...draft.jackpot, midDrop } })
        }
      />
      <NumField
        label="Book points"
        value={draft.jackpot.book}
        onChange={(book) =>
          setDraft({ ...draft, jackpot: { ...draft.jackpot, book } })
        }
      />

      <View style={styles.switchRow}>
        <View style={{ flex: 1 }}>
          <Text style={typography.body}>Advance dealer if next is eliminated</Text>
          <Text style={typography.caption}>
            Off (default): keep current dealer. On: move to next active player.
          </Text>
        </View>
        <Switch
          value={draft.jackpot.advanceDealerOnEliminatedNext}
          onValueChange={(advanceDealerOnEliminatedNext) =>
            setDraft({
              ...draft,
              jackpot: { ...draft.jackpot, advanceDealerOnEliminatedNext },
            })
          }
        />
      </View>

      <View style={styles.switchRow}>
        <View style={{ flex: 1 }}>
          <Text style={typography.body}>Re-entry: max of remaining + 1</Text>
          <Text style={typography.caption}>
            Off (default): enter at max of remaining players. On: that max + 1.
          </Text>
        </View>
        <Switch
          value={draft.jackpot.reentryExtraPoint}
          onValueChange={(reentryExtraPoint) =>
            setDraft({
              ...draft,
              jackpot: { ...draft.jackpot, reentryExtraPoint },
            })
          }
        />
      </View>

      <PrimaryButton title={saved ? 'Saved' : 'Save settings'} onPress={onSave} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  content: { padding: spacing.lg, paddingBottom: spacing.xl * 2 },
  notice: {
    ...typography.caption,
    backgroundColor: colors.accentSoft,
    padding: spacing.md,
    marginBottom: spacing.lg,
  },
  section: { marginTop: spacing.xl },
  field: { marginTop: spacing.md },
  input: {
    marginTop: spacing.xs,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    fontSize: 16,
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    marginVertical: spacing.lg,
  },
});
