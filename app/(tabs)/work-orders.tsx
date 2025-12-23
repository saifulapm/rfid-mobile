import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  FlatList,
  RefreshControl,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { IconSymbol } from '@/components/ui/icon-symbol';
import { useAuth } from '@/contexts/AuthContext';
import { workOrderService, WorkOrder } from '@/services/workorder.service';

type StatusFilter = 'all' | 'open' | 'in_progress' | 'completed';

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
      // Load all work orders (open, in_progress, AND completed)
      // We need to make separate calls since backend filters by status
      const [openResponse, inProgressResponse, completedResponse] = await Promise.all([
        workOrderService.getWorkOrders({ per_page: 100, status: 'open' }),
        workOrderService.getWorkOrders({ per_page: 100, status: 'in_progress' }),
        workOrderService.getWorkOrders({ per_page: 100, status: 'completed' }),
      ]);

      // Merge all work orders
      const allWOs = [
        ...openResponse.data,
        ...inProgressResponse.data,
        ...completedResponse.data,
      ];

      setAllWorkOrders(allWOs);
    } catch (error) {
      console.error('Error loading work orders:', error);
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

    // Map 'open' to 'pending' for API compatibility
    const apiStatus = filterStatus === 'open' ? 'pending' : filterStatus;
    return allWorkOrders.filter(wo => wo.status === apiStatus);
  }, [allWorkOrders, filterStatus]);

  // Calculate filter counts
  const filterCounts = useMemo(() => {
    return {
      all: allWorkOrders.length,
      open: allWorkOrders.filter(wo => wo.status === 'open' || wo.status === 'pending').length,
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

  const getPriorityColor = (priority: string) => {
    switch (priority.toLowerCase()) {
      case 'high':
        return '#FF3B30';
      case 'medium':
        return '#FF9500';
      case 'low':
        return '#34C759';
      default:
        return '#999';
    }
  };

  const getStatusColor = (status: string) => {
    switch (status.toLowerCase()) {
      case 'open':
      case 'pending':
        return '#FF9500';
      case 'in_progress':
        return '#007AFF';
      case 'completed':
        return '#34C759';
      case 'cancelled':
        return '#999';
      default:
        return '#999';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status.toLowerCase()) {
      case 'open':
      case 'pending':
        return 'clock.fill';
      case 'in_progress':
        return 'gear';
      case 'completed':
        return 'checkmark.circle.fill';
      case 'cancelled':
        return 'xmark.circle.fill';
      default:
        return 'circle.fill';
    }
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
          <View
            style={[
              styles.typeIcon,
              { backgroundColor: getStatusColor(order.status) + '20' },
            ]}
          >
            <IconSymbol
              name={getTypeIcon(order.work_type) as any}
              size={20}
              color={getStatusColor(order.status)}
            />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.orderId}>{order.wo_id}</Text>
            <Text style={styles.orderType}>{order.work_type}</Text>
          </View>
        </View>
        <View
          style={[
            styles.priorityBadge,
            { backgroundColor: getPriorityColor(order.priority) },
          ]}
        >
          <Text style={styles.priorityText}>
            {order.priority.toUpperCase()}
          </Text>
        </View>
      </View>

      <View style={styles.cardBody}>
        {order.vehicle && (
          <View style={styles.infoRow}>
            <IconSymbol name="car.fill" size={14} color="#666" />
            <Text style={styles.infoText}>
              Vehicle: {order.vehicle.license_plate}
            </Text>
          </View>
        )}
        {order.depot && (
          <View style={styles.infoRow}>
            <IconSymbol name="location.fill" size={14} color="#666" />
            <Text style={styles.infoText}>{order.depot.depot_name}</Text>
          </View>
        )}
      </View>

      <View style={styles.cardDescription}>
        <Text style={styles.descriptionText}>{order.description}</Text>
      </View>

      <View style={styles.cardFooter}>
        <View style={styles.statusContainer}>
          <View
            style={[
              styles.statusBadge,
              { backgroundColor: getStatusColor(order.status) + '20' },
            ]}
          >
            <IconSymbol
              name={getStatusIcon(order.status) as any}
              size={12}
              color={getStatusColor(order.status)}
            />
            <Text
              style={[
                styles.statusText,
                { color: getStatusColor(order.status) },
              ]}
            >
              {order.status.replace('_', ' ').charAt(0).toUpperCase() +
                order.status.slice(1).replace('_', ' ')}
            </Text>
          </View>
        </View>
        {order.scheduled_date && (
          <View style={styles.timeContainer}>
            <IconSymbol name="clock.fill" size={12} color="#999" />
            <Text style={styles.timeText}>
              {new Date(order.scheduled_date).toLocaleDateString()}
            </Text>
          </View>
        )}
      </View>

      {(order.status === 'open' || order.status === 'pending') && (
        <TouchableOpacity
          style={styles.actionButton}
          onPress={() => handleStartWork(order.wo_id)}
        >
          <Text style={styles.actionButtonText}>Start Work</Text>
          <IconSymbol name="play.fill" size={14} color="#fff" />
        </TouchableOpacity>
      )}

      {order.status === 'in_progress' && (
        <TouchableOpacity
          style={[styles.actionButton, { backgroundColor: '#34C759' }]}
          onPress={() => handleCompleteWork(order.wo_id)}
        >
          <Text style={styles.actionButtonText}>Complete</Text>
          <IconSymbol name="checkmark" size={14} color="#fff" />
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
    <View style={styles.emptyState}>
      <IconSymbol name="wrench.fill" size={64} color="#ddd" />
      <Text style={styles.emptyText}>No work orders found</Text>
      <Text style={styles.emptySubtext}>
        Work orders will appear here when assigned
      </Text>
    </View>
  ), []);

  if (isLoading) {
    return (
      <SafeAreaView style={styles.container} edges={['top']}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#6366F1" />
          <Text style={styles.loadingText}>Loading work orders...</Text>
        </View>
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
            tintColor="#6366F1"
          />
        }
        // Performance optimizations
        removeClippedSubviews={true}
        maxToRenderPerBatch={10}
        updateCellsBatchingPeriod={50}
        initialNumToRender={10}
        windowSize={10}
      />

      {/* FAB - Create Work Order */}
      <TouchableOpacity style={styles.fab} activeOpacity={0.8}>
        <IconSymbol name="plus" size={28} color="#fff" />
      </TouchableOpacity>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8f9fa',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 12,
    fontSize: 16,
    color: '#666',
  },
  listContentContainer: {
    paddingBottom: 80,
  },
  header: {
    padding: 16,
    paddingTop: 12,
  },
  headerTitle: {
    fontSize: 26,
    fontWeight: '700',
    color: '#1a1a1a',
    marginBottom: 10,
  },
  statsRow: {
    flexDirection: 'row',
    gap: 12,
  },
  statBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFF3CD',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 6,
    gap: 4,
  },
  statLabel: {
    fontSize: 12,
    color: '#666',
    fontWeight: '500',
  },
  statValue: {
    fontSize: 14,
    fontWeight: '700',
  },
  filterContainer: {
    maxHeight: 44,
    marginBottom: 12,
  },
  filterContent: {
    paddingHorizontal: 20,
    gap: 8,
  },
  filterChip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 14,
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#ddd',
    gap: 6,
  },
  filterChipActive: {
    backgroundColor: '#6366F1',
    borderColor: '#6366F1',
  },
  filterChipText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#666',
  },
  filterChipTextActive: {
    color: '#fff',
  },
  filterBadge: {
    backgroundColor: '#f0f0f0',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 10,
    minWidth: 24,
    alignItems: 'center',
  },
  filterBadgeActive: {
    backgroundColor: 'rgba(255, 255, 255, 0.3)',
  },
  filterBadgeText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#666',
  },
  filterBadgeTextActive: {
    color: '#fff',
  },
  workOrderCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 14,
    marginBottom: 10,
    marginHorizontal: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 10,
  },
  cardHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  typeIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  orderId: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1a1a1a',
  },
  orderType: {
    fontSize: 13,
    color: '#666',
    marginTop: 2,
  },
  priorityBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 5,
  },
  priorityText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#fff',
  },
  cardBody: {
    marginBottom: 10,
    gap: 6,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  infoText: {
    fontSize: 13,
    color: '#666',
    flex: 1,
  },
  cardDescription: {
    backgroundColor: '#f8f9fa',
    padding: 10,
    borderRadius: 8,
    marginBottom: 10,
  },
  descriptionText: {
    fontSize: 13,
    color: '#1a1a1a',
    lineHeight: 18,
  },
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  statusContainer: {
    flex: 1,
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: 5,
    gap: 5,
  },
  statusText: {
    fontSize: 12,
    fontWeight: '600',
  },
  timeContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  timeText: {
    fontSize: 12,
    color: '#999',
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#007AFF',
    marginTop: 10,
    paddingVertical: 10,
    borderRadius: 8,
    gap: 6,
  },
  actionButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#fff',
  },
  fab: {
    position: 'absolute',
    right: 16,
    bottom: 16,
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#007AFF',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#007AFF',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 12,
    elevation: 8,
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
  },
  emptyText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#666',
    marginTop: 12,
  },
  emptySubtext: {
    fontSize: 13,
    color: '#999',
    marginTop: 6,
  },
});
