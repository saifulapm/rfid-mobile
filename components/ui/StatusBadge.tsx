import React from 'react';
import { View, Text, StyleSheet, ViewStyle, TextStyle } from 'react-native';
import { COLORS, TYPOGRAPHY, BORDER_RADIUS, SPACING } from '@/constants/design-system';

type Status =
  | 'active'
  | 'inactive'
  | 'warning'
  | 'error'
  | 'locked'
  | 'maintenance'
  | 'retired'
  | 'open'
  | 'assigned'
  | 'in_progress'
  | 'completed'
  | 'cancelled'
  | 'new'
  | 'acknowledged'
  | 'resolved';

interface StatusBadgeProps {
  status: Status;
  size?: 'small' | 'medium' | 'large';
  style?: ViewStyle;
}

const STATUS_CONFIG: Record<
  Status,
  { label: string; backgroundColor: string; textColor: string }
> = {
  // Vehicle statuses
  active: {
    label: 'Active',
    backgroundColor: COLORS.success.light,
    textColor: COLORS.success.dark,
  },
  inactive: {
    label: 'Inactive',
    backgroundColor: COLORS.gray[100],
    textColor: COLORS.gray[600],
  },
  warning: {
    label: 'Warning',
    backgroundColor: COLORS.warning.light,
    textColor: COLORS.warning.dark,
  },
  error: {
    label: 'Error',
    backgroundColor: COLORS.error.light,
    textColor: COLORS.error.dark,
  },
  locked: {
    label: 'Locked',
    backgroundColor: COLORS.error.light,
    textColor: COLORS.error.dark,
  },
  maintenance: {
    label: 'Maintenance',
    backgroundColor: COLORS.warning.light,
    textColor: COLORS.warning.dark,
  },
  retired: {
    label: 'Retired',
    backgroundColor: COLORS.gray[100],
    textColor: COLORS.gray[600],
  },

  // Work order statuses
  open: {
    label: 'Open',
    backgroundColor: COLORS.info.light,
    textColor: COLORS.info.dark,
  },
  assigned: {
    label: 'Assigned',
    backgroundColor: COLORS.primary[100],
    textColor: COLORS.primary[700],
  },
  in_progress: {
    label: 'In Progress',
    backgroundColor: COLORS.warning.light,
    textColor: COLORS.warning.dark,
  },
  completed: {
    label: 'Completed',
    backgroundColor: COLORS.success.light,
    textColor: COLORS.success.dark,
  },
  cancelled: {
    label: 'Cancelled',
    backgroundColor: COLORS.gray[100],
    textColor: COLORS.gray[600],
  },

  // Notification statuses
  new: {
    label: 'New',
    backgroundColor: COLORS.primary[100],
    textColor: COLORS.primary[700],
  },
  acknowledged: {
    label: 'Acknowledged',
    backgroundColor: COLORS.gray[100],
    textColor: COLORS.gray[600],
  },
  resolved: {
    label: 'Resolved',
    backgroundColor: COLORS.success.light,
    textColor: COLORS.success.dark,
  },
};

export const StatusBadge: React.FC<StatusBadgeProps> = ({ status, size = 'medium', style }) => {
  const config = STATUS_CONFIG[status];

  if (!config) {
    console.warn(`Unknown status: ${status}`);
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
    fontWeight: TYPOGRAPHY.fontWeight.semibold,
  };

  return (
    <View style={[containerStyle, style]}>
      <Text style={textStyle}>{config.label}</Text>
    </View>
  );
};
