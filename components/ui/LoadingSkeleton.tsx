import React, { useEffect, useRef } from 'react';
import { View, Animated, StyleSheet, ViewStyle } from 'react-native';
import { COLORS, BORDER_RADIUS, SPACING } from '@/constants/design-system';

interface LoadingSkeletonProps {
  width?: number | string;
  height?: number;
  borderRadius?: number;
  style?: ViewStyle;
}

export const LoadingSkeleton: React.FC<LoadingSkeletonProps> = ({
  width = '100%',
  height = 20,
  borderRadius = BORDER_RADIUS.sm,
  style,
}) => {
  const opacity = useRef(new Animated.Value(0.3)).current;

  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, {
          toValue: 1,
          duration: 750,
          useNativeDriver: true,
        }),
        Animated.timing(opacity, {
          toValue: 0.3,
          duration: 750,
          useNativeDriver: true,
        }),
      ])
    ).start();
  }, [opacity]);

  return (
    <Animated.View
      style={[
        styles.skeleton,
        {
          width,
          height,
          borderRadius,
          opacity,
        },
        style,
      ]}
    />
  );
};

// Preset skeleton layouts
export const CardSkeleton: React.FC = () => (
  <View style={styles.cardSkeleton}>
    <View style={styles.cardHeader}>
      <LoadingSkeleton width={40} height={40} borderRadius={20} />
      <View style={{ flex: 1, marginLeft: SPACING.md }}>
        <LoadingSkeleton width="70%" height={16} style={{ marginBottom: SPACING.xs }} />
        <LoadingSkeleton width="40%" height={14} />
      </View>
    </View>
    <LoadingSkeleton width="100%" height={14} style={{ marginTop: SPACING.md }} />
    <LoadingSkeleton width="85%" height={14} style={{ marginTop: SPACING.xs }} />
    <View style={styles.cardFooter}>
      <LoadingSkeleton width={60} height={24} borderRadius={BORDER_RADIUS.sm} />
      <LoadingSkeleton width={80} height={24} borderRadius={BORDER_RADIUS.sm} />
    </View>
  </View>
);

export const ListSkeleton: React.FC<{ count?: number }> = ({ count = 5 }) => (
  <View>
    {Array.from({ length: count }).map((_, index) => (
      <View key={index} style={styles.listItem}>
        <CardSkeleton />
      </View>
    ))}
  </View>
);

const styles = StyleSheet.create({
  skeleton: {
    backgroundColor: COLORS.gray[200],
  },
  cardSkeleton: {
    backgroundColor: COLORS.surface,
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.lg,
    marginBottom: SPACING.md,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  cardFooter: {
    flexDirection: 'row',
    gap: SPACING.sm,
    marginTop: SPACING.md,
  },
  listItem: {
    marginHorizontal: SPACING.xl,
  },
});
