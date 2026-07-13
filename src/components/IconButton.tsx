import React from 'react';
import { Pressable, StyleSheet, ViewStyle } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing } from '../theme/theme';

type IconName = React.ComponentProps<typeof Ionicons>['name'];

type Props = {
  name: IconName;
  onPress: () => void;
  color?: string;
  size?: number;
  style?: ViewStyle;
};

export function IconButton({
  name,
  onPress,
  color = colors.text,
  size = 22,
  style,
}: Props) {
  return (
    <Pressable
      onPress={onPress}
      hitSlop={8}
      style={({ pressed }) => [styles.btn, pressed && styles.pressed, style]}
    >
      <Ionicons name={name} size={size} color={color} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  btn: {
    padding: spacing.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: {
    opacity: 0.55,
  },
});
