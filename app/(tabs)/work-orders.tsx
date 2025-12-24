import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  FlatList,
  RefreshControl,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { IconSymbol, StatusBadge, PriorityBadge, EmptyState, ListSkeleton } from '@/components/ui';
import { useAuth } from '@/contexts/AuthContext';
import { workOrderService, WorkOrder } from '@/services/workorder.service';
import { COLORS, SPACING, TYPOGRAPHY, BORDER_RADIUS, SHADOWS } from '@/constants/design-system';
import { logger } from '@/utils/logger';

type StatusFilter = 'all' | 'open' | 'assigned' | 'in_progress' | 'completed';

export default function WorkOrdersScreen() {
  const { isAuthenticated, user } = useAuth();
  const [allWorkOrders, setAllWorkOrders] = useState<WorkOrder[]>([]);
  const [filterStatus, setFilterStatus] = useState<StatusFilter>('all');
  const [isLoading, setIsLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    if (isAuthenticated) {
      loadWorkOrders();
    }
  }, [isAuthenticated]);

  const loadWorkOrders = async () => {
    try {
      // Load all work orders (open, assigned, in_progress, AND completed)
      // We need to make separate calls since backend filters by status
      const [openResponse, assignedResponse, inProgressResponse, completedResponse] = await Promise.all([
        workOrderService.getWorkOrders({ per_page: 100, status: 'open' }),
        workOrderService.getWorkOrders({ per_page: 100, status: 'assigned' }),
        workOrderService.getWorkOrders({ per_page: 100, status: 'in_progress' }),
        workOrderService.getWorkOrders({ per_page: 100, status: 'completed' }),
      ]);

      // Merge all work orders
      const allWOs = [
        ...openResponse.data,
        ...assignedResponse.data,
        ...inProgressResponse.data,
        ...completedResponse.data,
      ];

      setAllWorkOrders(allWOs);
    } catch (error) {
      logger.error('Error loading work orders', error);
    } finally {
      setIsLoading(false);
    }
  };

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await loadWorkOrders();
    setRefreshing(false);
  }, []);

  // Filter work orders client-side
  const filteredWorkOrders = useMemo(() => {
    if (filterStatus === 'all') return allWorkOrders;

    // Map 'open' to include both 'open' and 'pending' statuses (NOT assigned)
    if (filterStatus === 'open') {
      return allWorkOrders.filter(wo =>
        wo.status === 'open' || wo.status === 'pending'
      );
    }

    return allWorkOrders.filter(wo => wo.status === filterStatus);
  }, [allWorkOrders, filterStatus]);

  // Calculate filter counts
  const filterCounts = useMemo(() => {
    return {
      all: allWorkOrders.length,
      open: allWorkOrders.filter(wo => wo.status === 'open' || wo.status === 'pending').length,
      assigned: allWorkOrders.filter(wo => wo.status === 'assigned').length,
      in_progress: allWorkOrders.filter(wo => wo.status === 'in_progress').length,
      completed: allWorkOrders.filter(wo => wo.status === 'completed').length,
    };
  }, [allWorkOrders]);

  const handleStartWork = async (woId: string) => {
    try {
      await workOrderService.startWorkOrder(woId);
      Alert.alert('Success', 'Work order started');
      loadWorkOrders(); // Reload to get updated status
    } catch (error: any) {
      Alert.alert('Error', error.message || 'Failed to start work order');
    }
  };

  const handleCompleteWork = async (woId: string) => {
    // In a real app, you'd show a form to get labor hours and notes
    Alert.alert(
      'Complete Work Order',
      'Enter completion details',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Complete',
          onPress: async () => {
            try {
              await workOrderService.completeWorkOrder(woId, {
                labor_hours: 1,
                completion_notes: 'Completed via mobile app',
              });
              Alert.alert('Success', 'Work order completed');
              loadWorkOrders();
            } catch (error: any) {
              Alert.alert('Error', error.message || 'Failed to complete work order');
            }
          },
        },
      ]
    );
  };

  const getTypeIcon = (type: string) => {
    const lowerType = type.toLowerCase();
    if (lowerType.includes('replace')) return 'arrow.triangle.2.circlepath';
    if (lowerType.includes('rotation')) return 'arrow.clockwise.circle.fill';
    if (lowerType.includes('pressure') || lowerType.includes('check')) return 'gauge';
    if (lowerType.includes('repair')) return 'wrench.fill';
    if (lowerType.includes('install')) return 'plus.circle.fill';
    return 'wrench.fill';
  };

  const renderWorkOrderCard = useCallback(({ item: order }: { item: WorkOrder }) => (
    <TouchableOpacity
      style={styles.workOrderCard}
      activeOpacity={0.7}
      onPress={() => router.push(`/work-order-details?wo_id=${order.wo_id}`)}
    >
      <View style={styles.cardHeader}>
        <View style={styles.cardHeaderLeft}>
          <View style={[styles.typeIcon, { backgroundColor: COLORS.primary[50] }]}>
            <IconSymbol
              name={getTypeIcon(order.work_type) as any}
              size={20}
              color={COLORS.primary[500]}
            />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.orderId}>{order.wo_id}</Text>
            <Text style={styles.orderType}>{order.work_type}</Text>
          </View>
        </View>
        <PriorityBadge priority={order.priority as 'low' | 'medium' | 'high' | 'urgent'} size="small" />
      </View>

      <View style={styles.cardBody}>
        {order.vehicle && (
          <View style={styles.infoRow}>
            <IconSymbol name="car.fill" size={14} color={COLORS.text.secondary} />
            <Text style={styles.infoText}>
              Vehicle: {order.vehicle.license_plate}
            </Text>
          </View>
        )}
        {order.depot && (
          <View style={styles.infoRow}>
            <IconSymbol name="location.fill" size={14} color={COLORS.text.secondary} />
            <Text style={styles.infoText}>{order.depot.depot_name}</Text>
          </View>
        )}
      </View>

      <View style={styles.cardDescription}>
        <Text style={styles.descriptionText}>{order.description}</Text>
      </View>

      <View style={styles.cardFooter}>
        <StatusBadge status={order.status as any} size="small" />
        {order.scheduled_date && (
          <View style={styles.timeContainer}>
            <IconSymbol name="clock.fill" size={12} color={COLORS.text.tertiary} />
            <Text style={styles.timeText}>
              {new Date(order.scheduled_date).toLocaleDateString()}
            </Text>
          </View>
        )}
      </View>

      {(order.status === 'open' || order.status === 'pending' || order.status === 'assigned') && (
        <TouchableOpacity
          style={styles.actionButton}
          onPress={() => handleStartWork(order.wo_id)}
        >
          <Text style={styles.actionButtonText}>Start Work</Text>
          <IconSymbol name="play.fill" size={14} color={COLORS.surface} />
        </TouchableOpacity>
      )}

      {order.status === 'in_progress' && (
        <TouchableOpacity
          style={[styles.actionButton, { backgroundColor: COLORS.success.main }]}
          onPress={() => handleCompleteWork(order.wo_id)}
        >
          <Text style={styles.actionButtonText}>Complete</Text>
          <IconSymbol name="checkmark" size={14} color={COLORS.surface} />
        </TouchableOpacity>
      )}
    </TouchableOpacity>
  ), []);

  const ListHeaderComponent = useCallback(() => (
    <>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Work Orders</Text>
        <View style={styles.statsRow}>
          <View style={styles.statBadge}>
            <Text style={styles.statLabel}>Pending:</Text>
            <Text style={[styles.statValue, { color: '#FF9500' }]}>
              {filterCounts.open}
            </Text>
          </View>
          <View style={[styles.statBadge, { backgroundColor: '#E3F2FD' }]}>
            <Text style={styles.statLabel}>In Progress:</Text>
            <Text style={[styles.statValue, { color: '#007AFF' }]}>
              {filterCounts.in_progress}
            </Text>
          </View>
        </View>
      </View>

      {/* Status Filters */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.filterContainer}
        contentContainerStyle={styles.filterContent}
      >
        {[
          { key: 'all' as StatusFilter, label: 'All', count: filterCounts.all },
          { key: 'open' as StatusFilter, label: 'Pending', count: filterCounts.open },
          { key: 'assigned' as StatusFilter, label: 'Assigned', count: filterCounts.assigned },
          { key: 'in_progress' as StatusFilter, label: 'In Progress', count: filterCounts.in_progress },
          { key: 'completed' as StatusFilter, label: 'Completed', count: filterCounts.completed },
        ].map((filterItem) => (
          <TouchableOpacity
            key={filterItem.key}
            style={[
              styles.filterChip,
              filterStatus === filterItem.key && styles.filterChipActive,
            ]}
            onPress={() => setFilterStatus(filterItem.key)}
          >
            <Text
              style={[
                styles.filterChipText,
                filterStatus === filterItem.key && styles.filterChipTextActive,
              ]}
            >
              {filterItem.label}
            </Text>
            <View style={[
              styles.filterBadge,
              filterStatus === filterItem.key && styles.filterBadgeActive,
            ]}>
              <Text style={[
                styles.filterBadgeText,
                filterStatus === filterItem.key && styles.filterBadgeTextActive,
              ]}>
                {filterItem.count}
              </Text>
            </View>
          </TouchableOpacity>
        ))}
      </ScrollView>
    </>
  ), [filterCounts, filterStatus]);

  const ListEmptyComponent = useCallback(() => (
    <EmptyState
      icon="wrench.fill"
      title="No Work Orders"
      description="Work orders will appear here when assigned"
    />
  ), []);

  if (isLoading) {
    return (
      <SafeAreaView style={styles.container} edges={['top']}>
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Work Orders</Text>
        </View>
        <ListSkeleton count={5} />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <FlatList
        data={filteredWorkOrders}
        renderItem={renderWorkOrderCard}
        keyExtractor={(item) => item.wo_id}
        ListHeaderComponent={ListHeaderComponent}
        ListEmptyComponent={ListEmptyComponent}
        contentContainerStyle={styles.listContentContainer}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={COLORS.primary[500]}
          />
        }
        // Performance optimizations
        removeClippedSubviews={true}
        maxToRenderPerBatch={10}
        updateCellsBatchingPeriod={50}
        initialNumToRender={10}
        windowSize={10}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  listContentContainer: {
    paddingBottom: 80,
  },
  header: {
    padding: SPACING.lg,
    paddingTop: SPACING.md,
  },
  headerTitle: {
    fontSize: TYPOGRAPHY.fontSize.xxl,
    fontWeight: TYPOGRAPHY.fontWeight.bold,
    color: COLORS.text.primary,
    marginBottom: SPACING.sm,
  },
  statsRow: {
    flexDirection: 'row',
    gap: SPACING.md,
  },
  statBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.warning.light,
    paddingHorizontal: SPACING.sm,
    paddingVertical: SPACING.xs,
    borderRadius: BORDER_RADIUS.sm,
    gap: SPACING.xs,
  },
  statLabel: {
    fontSize: TYPOGRAPHY.fontSize.sm,
    color: COLORS.text.secondary,
    fontWeight: TYPOGRAPHY.fontWeight.medium,
  },
  statValue: {
    fontSize: TYPOGRAPHY.fontSize.md,
    fontWeight: TYPOGRAPHY.fontWeight.bold,
  },
  filterContainer: {
    maxHeight: 44,
    marginBottom: SPACING.md,
  },
  filterContent: {
    paddingHorizontal: SPACING.xl,
    gap: SPACING.sm,
  },
  filterChip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.xs,
    borderRadius: BORDER_RADIUS.md,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: SPACING.xs,
  },
  filterChipActive: {
    backgroundColor: COLORS.primary[500],
    borderColor: COLORS.primary[500],
  },
  filterChipText: {
    fontSize: TYPOGRAPHY.fontSize.sm,
    fontWeight: TYPOGRAPHY.fontWeight.semibold,
    color: COLORS.text.secondary,
  },
  filterChipTextActive: {
    color: COLORS.surface,
  },
  filterBadge: {
    backgroundColor: COLORS.gray[100],
    paddingHorizontal: SPACING.sm,
    paddingVertical: 2,
    borderRadius: BORDER_RADIUS.sm,
    minWidth: 24,
    alignItems: 'center',
  },
  filterBadgeActive: {
    backgroundColor: 'rgba(255, 255, 255, 0.3)',
  },
  filterBadgeText: {
    fontSize: TYPOGRAPHY.fontSize.sm,
    fontWeight: TYPOGRAPHY.fontWeight.bold,
    color: COLORS.text.secondary,
  },
  filterBadgeTextActive: {
    color: COLORS.surface,
  },
  workOrderCard: {
    backgroundColor: COLORS.surface,
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.md,
    marginBottom: SPACING.sm,
    marginHorizontal: SPACING.lg,
    ...SHADOWS.md,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: SPACING.sm,
  },
  cardHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    flex: 1,
  },
  typeIcon: {
    width: 40,
    height: 40,
    borderRadius: BORDER_RADIUS.full,
    justifyContent: 'center',
    alignItems: 'center',
  },
  orderId: {
    fontSize: TYPOGRAPHY.fontSize.md,
    fontWeight: TYPOGRAPHY.fontWeight.bold,
    color: COLORS.text.primary,
  },
  orderType: {
    fontSize: TYPOGRAPHY.fontSize.sm,
    color: COLORS.text.secondary,
    marginTop: 2,
  },
  cardBody: {
    marginBottom: SPACING.sm,
    gap: SPACING.xs,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.xs,
  },
  infoText: {
    fontSize: TYPOGRAPHY.fontSize.sm,
    color: COLORS.text.secondary,
    flex: 1,
  },
  cardDescription: {
    backgroundColor: COLORS.background,
    padding: SPACING.sm,
    borderRadius: BORDER_RADIUS.md,
    marginBottom: SPACING.sm,
  },
  descriptionText: {
    fontSize: TYPOGRAPHY.fontSize.sm,
    color: COLORS.text.primary,
    lineHeight: 18,
  },
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  timeContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.xs,
  },
  timeText: {
    fontSize: TYPOGRAPHY.fontSize.sm,
    color: COLORS.text.tertiary,
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.primary[500],
    marginTop: SPACING.sm,
    paddingVertical: SPACING.sm,
    borderRadius: BORDER_RADIUS.md,
    gap: SPACING.xs,
  },
  actionButtonText: {
    fontSize: TYPOGRAPHY.fontSize.md,
    fontWeight: TYPOGRAPHY.fontWeight.semibold,
    color: COLORS.surface,
  },
});
