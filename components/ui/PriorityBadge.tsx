import React from 'react';
import { View, Text, ViewStyle, TextStyle } from 'react-native';
import { COLORS, TYPOGRAPHY, BORDER_RADIUS, SPACING } from '@/constants/design-system';

type Priority = 'low' | 'medium' | 'high' | 'urgent' | 'critical';

interface PriorityBadgeProps {
  priority: Priority;
  size?: 'small' | 'medium' | 'large';
  style?: ViewStyle;
}

const PRIORITY_CONFIG: Record<
  Priority,
  { label: string; backgroundColor: string; textColor: string }
> = {
  low: {
    label: 'Low',
    backgroundColor: COLORS.priority.low,
    textColor: '#FFFFFF',
  },
  medium: {
    label: 'Medium',
    backgroundColor: COLORS.priority.medium,
    textColor: '#FFFFFF',
  },
  high: {
    label: 'High',
    backgroundColor: COLORS.priority.high,
    textColor: '#FFFFFF',
  },
  urgent: {
    label: 'Urgent',
    backgroundColor: COLORS.priority.urgent,
    textColor: '#FFFFFF',
  },
  critical: {
    label: 'Critical',
    backgroundColor: COLORS.priority.urgent, // Use urgent color for critical (same severity)
    textColor: '#FFFFFF',
  },
};

export const PriorityBadge: React.FC<PriorityBadgeProps> = ({ priority, size = 'medium', style }) => {
  const config = PRIORITY_CONFIG[priority];

  if (!config) {
    console.warn(`Unknown priority: ${priority}`);
    return null;
  }

  const containerStyle: ViewStyle = {
    backgroundColor: config.backgroundColor,
    paddingHorizontal: size === 'small' ? SPACING.xs : size === 'large' ? SPACING.md : SPACING.sm,
    paddingVertical: size === 'small' ? 2 : size === 'large' ? SPACING.xs : 4,
    borderRadius: BORDER_RADIUS.sm,
    alignSelf: 'flex-start',
  };

  const textStyle: TextStyle = {
    color: config.textColor,
    fontSize: size === 'small' ? TYPOGRAPHY.fontSize.xs : size === 'large' ? TYPOGRAPHY.fontSize.base : TYPOGRAPHY.fontSize.sm,
    fontWeight: TYPOGRAPHY.fontWeight.bold,
  };

  return (
    <View style={[containerStyle, style]}>
      <Text style={textStyle}>{config.label.toUpperCase()}</Text>
    </View>
  );
};
