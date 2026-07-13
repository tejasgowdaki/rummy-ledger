import React, { useState } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { colors, spacing, typography } from '../theme/theme';

export const JOKER_RANKS = [
  'Joker',
  'A',
  '1',
  '2',
  '3',
  '4',
  '5',
  '6',
  '7',
  '8',
  '9',
  'J',
  'Q',
  'K',
] as const;

type Props = {
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
};

export function JokerPicker({ value, onChange, disabled }: Props) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <Pressable
        style={[styles.trigger, disabled && styles.disabled]}
        disabled={disabled}
        onPress={() => setOpen(true)}
      >
        <Text style={styles.triggerText}>{value || 'Select joker'}</Text>
        <Text style={styles.chevron}>▼</Text>
      </Pressable>

      <Modal visible={open} transparent animationType="fade">
        <Pressable style={styles.backdrop} onPress={() => setOpen(false)}>
          <View style={styles.sheet}>
            <Text style={styles.sheetTitle}>Joker</Text>
            <ScrollView style={styles.list}>
              {JOKER_RANKS.map((rank) => (
                <Pressable
                  key={rank}
                  style={[
                    styles.option,
                    value === rank && styles.optionSelected,
                  ]}
                  onPress={() => {
                    onChange(rank);
                    setOpen(false);
                  }}
                >
                  <Text
                    style={[
                      styles.optionText,
                      value === rank && styles.optionTextSelected,
                    ]}
                  >
                    {rank}
                  </Text>
                </Pressable>
              ))}
            </ScrollView>
          </View>
        </Pressable>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  trigger: {
    marginTop: spacing.xs,
    marginBottom: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  disabled: { opacity: 0.5 },
  triggerText: {
    fontSize: 16,
    color: colors.text,
  },
  chevron: {
    fontSize: 12,
    color: colors.muted,
  },
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.35)',
    justifyContent: 'center',
    padding: spacing.xl,
  },
  sheet: {
    backgroundColor: colors.surface,
    borderRadius: 8,
    maxHeight: '70%',
    overflow: 'hidden',
  },
  sheetTitle: {
    ...typography.subtitle,
    padding: spacing.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  list: { maxHeight: 360 },
  option: {
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  optionSelected: {
    backgroundColor: colors.accentSoft,
  },
  optionText: {
    fontSize: 18,
    color: colors.text,
  },
  optionTextSelected: {
    fontWeight: '700',
    color: colors.accent,
  },
});
