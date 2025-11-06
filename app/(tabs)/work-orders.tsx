import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  SafeAreaView,
} from 'react-native';
import { IconSymbol } from '@/components/ui/icon-symbol';

const DUMMY_WORK_ORDERS = [
  {
    id: 'WO-3421',
    type: 'Tire Replacement',
    vehicle: 'RUH-7845',
    priority: 'high',
    status: 'pending',
    createdAt: '2 hours ago',
    assignedTo: 'You',
    description: 'Replace worn front left tire',
    tirePosition: 'FL',
  },
  {
    id: 'WO-3420',
    type: 'Tire Rotation',
    vehicle: 'JED-3421',
    priority: 'medium',
    status: 'in_progress',
    createdAt: '5 hours ago',
    assignedTo: 'Ahmed Al-Hassan',
    description: 'Regular tire rotation schedule',
    tirePosition: 'All',
  },
  {
    id: 'WO-3419',
    type: 'Pressure Check',
    vehicle: 'DAM-5632',
    priority: 'low',
    status: 'pending',
    createdAt: '1 day ago',
    assignedTo: 'You',
    description: 'Weekly pressure inspection',
    tirePosition: 'All',
  },
  {
    id: 'WO-3418',
    type: 'Tire Repair',
    vehicle: 'RUH-9823',
    priority: 'high',
    status: 'completed',
    createdAt: '2 days ago',
    assignedTo: 'Mohammed Ali',
    description: 'Puncture repair on rear tire',
    tirePosition: 'RR1-O',
  },
  {
    id: 'WO-3417',
    type: 'Tire Installation',
    vehicle: 'JED-1234',
    priority: 'medium',
    status: 'completed',
    createdAt: '3 days ago',
    assignedTo: 'Ahmed Al-Hassan',
    description: 'New tire installation',
    tirePosition: 'MR2-I',
  },
];

export default function WorkOrdersScreen() {
  const [filter, setFilter] = useState<string>('all');

  const filteredOrders = DUMMY_WORK_ORDERS.filter((order) => {
    if (filter === 'all') return true;
    return order.status === filter;
  });

  const getPriorityColor = (priority: string) => {
    switch (priority) {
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
    switch (status) {
      case 'pending':
        return '#FF9500';
      case 'in_progress':
        return '#007AFF';
      case 'completed':
        return '#34C759';
      default:
        return '#999';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'pending':
        return 'clock.fill';
      case 'in_progress':
        return 'gear';
      case 'completed':
        return 'checkmark.circle.fill';
      default:
        return 'circle.fill';
    }
  };

  const getTypeIcon = (type: string) => {
    switch (type) {
      case 'Tire Replacement':
        return 'arrow.triangle.2.circlepath';
      case 'Tire Rotation':
        return 'arrow.clockwise.circle.fill';
      case 'Pressure Check':
        return 'gauge';
      case 'Tire Repair':
        return 'wrench.fill';
      case 'Tire Installation':
        return 'plus.circle.fill';
      default:
        return 'wrench.fill';
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Work Orders</Text>
        <View style={styles.statsRow}>
          <View style={styles.statBadge}>
            <Text style={styles.statLabel}>Pending:</Text>
            <Text style={[styles.statValue, { color: '#FF9500' }]}>
              {DUMMY_WORK_ORDERS.filter(w => w.status === 'pending').length}
            </Text>
          </View>
          <View style={[styles.statBadge, { backgroundColor: '#E3F2FD' }]}>
            <Text style={styles.statLabel}>In Progress:</Text>
            <Text style={[styles.statValue, { color: '#007AFF' }]}>
              {DUMMY_WORK_ORDERS.filter(w => w.status === 'in_progress').length}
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
          { key: 'all', label: 'All', count: DUMMY_WORK_ORDERS.length },
          { key: 'pending', label: 'Pending', count: DUMMY_WORK_ORDERS.filter(w => w.status === 'pending').length },
          { key: 'in_progress', label: 'In Progress', count: DUMMY_WORK_ORDERS.filter(w => w.status === 'in_progress').length },
          { key: 'completed', label: 'Completed', count: DUMMY_WORK_ORDERS.filter(w => w.status === 'completed').length },
        ].map((filterItem) => (
          <TouchableOpacity
            key={filterItem.key}
            style={[
              styles.filterChip,
              filter === filterItem.key && styles.filterChipActive,
            ]}
            onPress={() => setFilter(filterItem.key)}
          >
            <Text
              style={[
                styles.filterChipText,
                filter === filterItem.key && styles.filterChipTextActive,
              ]}
            >
              {filterItem.label}
            </Text>
            <View style={[
              styles.filterBadge,
              filter === filterItem.key && styles.filterBadgeActive,
            ]}>
              <Text style={[
                styles.filterBadgeText,
                filter === filterItem.key && styles.filterBadgeTextActive,
              ]}>
                {filterItem.count}
              </Text>
            </View>
          </TouchableOpacity>
        ))}
      </ScrollView>

      {/* Work Orders List */}
      <ScrollView
        style={styles.listContainer}
        showsVerticalScrollIndicator={false}
      >
        {filteredOrders.map((order) => (
          <TouchableOpacity
            key={order.id}
            style={styles.workOrderCard}
            activeOpacity={0.7}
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
                    name={getTypeIcon(order.type) as any}
                    size={24}
                    color={getStatusColor(order.status)}
                  />
                </View>
                <View>
                  <Text style={styles.orderId}>{order.id}</Text>
                  <Text style={styles.orderType}>{order.type}</Text>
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
              <View style={styles.infoRow}>
                <IconSymbol name="car.fill" size={16} color="#666" />
                <Text style={styles.infoText}>Vehicle: {order.vehicle}</Text>
              </View>
              <View style={styles.infoRow}>
                <IconSymbol name="mappin.circle.fill" size={16} color="#666" />
                <Text style={styles.infoText}>Position: {order.tirePosition}</Text>
              </View>
              <View style={styles.infoRow}>
                <IconSymbol name="person.fill" size={16} color="#666" />
                <Text style={styles.infoText}>Assigned: {order.assignedTo}</Text>
              </View>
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
                    size={14}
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
              <View style={styles.timeContainer}>
                <IconSymbol name="clock.fill" size={14} color="#999" />
                <Text style={styles.timeText}>{order.createdAt}</Text>
              </View>
            </View>

            {order.status === 'pending' && order.assignedTo === 'You' && (
              <TouchableOpacity style={styles.actionButton}>
                <Text style={styles.actionButtonText}>Start Work</Text>
                <IconSymbol name="play.fill" size={16} color="#fff" />
              </TouchableOpacity>
            )}

            {order.status === 'in_progress' && order.assignedTo.includes('Ahmed') && (
              <TouchableOpacity
                style={[styles.actionButton, { backgroundColor: '#34C759' }]}
              >
                <Text style={styles.actionButtonText}>Complete</Text>
                <IconSymbol name="checkmark" size={16} color="#fff" />
              </TouchableOpacity>
            )}
          </TouchableOpacity>
        ))}
      </ScrollView>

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
  header: {
    padding: 20,
    paddingTop: 10,
  },
  headerTitle: {
    fontSize: 32,
    fontWeight: '700',
    color: '#1a1a1a',
    marginBottom: 12,
  },
  statsRow: {
    flexDirection: 'row',
    gap: 12,
  },
  statBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFF3CD',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    gap: 6,
  },
  statLabel: {
    fontSize: 14,
    color: '#666',
    fontWeight: '500',
  },
  statValue: {
    fontSize: 16,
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
    paddingHorizontal: 16,
    paddingVertical: 6,
    borderRadius: 16,
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#ddd',
    gap: 8,
  },
  filterChipActive: {
    backgroundColor: '#6366F1',
    borderColor: '#6366F1',
  },
  filterChipText: {
    fontSize: 14,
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
  listContainer: {
    flex: 1,
    paddingHorizontal: 20,
  },
  workOrderCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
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
    marginBottom: 12,
  },
  cardHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  typeIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
  },
  orderId: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1a1a1a',
  },
  orderType: {
    fontSize: 14,
    color: '#666',
    marginTop: 2,
  },
  priorityBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 6,
  },
  priorityText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#fff',
  },
  cardBody: {
    marginBottom: 12,
    gap: 8,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  infoText: {
    fontSize: 14,
    color: '#666',
  },
  cardDescription: {
    backgroundColor: '#f8f9fa',
    padding: 12,
    borderRadius: 8,
    marginBottom: 12,
  },
  descriptionText: {
    fontSize: 14,
    color: '#1a1a1a',
    lineHeight: 20,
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
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 6,
    gap: 6,
  },
  statusText: {
    fontSize: 13,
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
    marginTop: 12,
    paddingVertical: 12,
    borderRadius: 8,
    gap: 8,
  },
  actionButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#fff',
  },
  fab: {
    position: 'absolute',
    right: 20,
    bottom: 20,
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#007AFF',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#007AFF',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 12,
    elevation: 8,
  },
});
