import React from 'react';
import { StyleSheet, View, ViewProps } from 'react-native';
import { colors, radius, shadow, spacing } from '@/constants/design';

interface CardProps extends ViewProps {
  padded?: boolean;
  elevated?: boolean;
}

/**
 * Flat, bordered surface. Subtle shadow only when `elevated`.
 */
export default function Card({ padded = true, elevated = false, style, children, ...rest }: CardProps) {
  return (
    <View
      style={[styles.card, padded && styles.padded, elevated && shadow.card, style]}
      {...rest}
    >
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
  },
  padded: { padding: spacing.lg },
});
