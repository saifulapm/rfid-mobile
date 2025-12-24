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
import { IconSymbol } from '@/components/ui/icon-symbol';
import { EmptyState, ListSkeleton } from '@/components/ui';
import { router } from 'expo-router';
import { notificationService, Notification, NotificationStats } from '@/services/notification.service';
import { useAuth } from '@/contexts/AuthContext';
import { COLORS, SPACING, TYPOGRAPHY, BORDER_RADIUS, SHADOWS } from '@/constants/design-system';
import { logger } from '@/utils/logger';

type FilterType = 'all' | 'unread' | 'acknowledged' | 'resolved' | 'critical' | 'high' | 'medium' | 'low';

export default function NotificationsScreen() {
  const { isAuthenticated, user } = useAuth();
  const [allNotifications, setAllNotifications] = useState<Notification[]>([]);
  const [stats, setStats] = useState<NotificationStats | null>(null);
  const [filter, setFilter] = useState<FilterType>('all');
  const [isLoading, setIsLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    if (isAuthenticated) {
      loadNotifications();
    }
  }, [isAuthenticated]);

  const loadNotifications = async () => {
    try {
      const [notificationsResponse, statsResponse] = await Promise.all([
        notificationService.getNotifications({ per_page: 500 }),
        notificationService.getStats(user?.depot_id),
      ]);
      setAllNotifications(notificationsResponse.data);
      setStats(statsResponse);
    } catch (error) {
      logger.error('Error loading notifications', error);
    } finally {
      setIsLoading(false);
    }
  };

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await loadNotifications();
    setRefreshing(false);
  }, []);

  // Filter notifications client-side for accurate counts
  const filteredNotifications = useMemo(() => {
    let filtered = allNotifications;

    if (filter === 'unread') {
      filtered = filtered.filter(n => n.status === 'new');
    } else if (filter === 'acknowledged') {
      filtered = filtered.filter(n => n.status === 'acknowledged');
    } else if (filter === 'resolved') {
      filtered = filtered.filter(n => n.status === 'resolved');
    } else if (filter !== 'all') {
      // Filter by severity
      filtered = filtered.filter(n => n.severity === filter && n.status !== 'resolved');
    }

    return filtered;
  }, [allNotifications, filter]);

  // Calculate filter counts from ALL notifications
  const filterCounts = useMemo(() => {
    return {
      all: allNotifications.length,
      unread: allNotifications.filter(n => n.status === 'new').length,
      acknowledged: allNotifications.filter(n => n.status === 'acknowledged').length,
      resolved: allNotifications.filter(n => n.status === 'resolved').length,
      critical: allNotifications.filter(n => n.severity === 'critical' && n.status !== 'resolved').length,
      high: allNotifications.filter(n => n.severity === 'high' && n.status !== 'resolved').length,
      medium: allNotifications.filter(n => n.severity === 'medium' && n.status !== 'resolved').length,
      low: allNotifications.filter(n => n.severity === 'low' && n.status !== 'resolved').length,
    };
  }, [allNotifications]);

  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case 'critical':
        return '#FF3B30';
      case 'high':
        return '#FF9500';
      case 'medium':
        return '#FFCC00';
      case 'low':
        return '#007AFF';
      default:
        return '#999';
    }
  };

  const getSeverityIcon = (severity: string) => {
    switch (severity) {
      case 'critical':
        return 'exclamationmark.triangle.fill';
      case 'high':
        return 'exclamationmark.circle.fill';
      case 'medium':
        return 'info.circle.fill';
      case 'low':
        return 'info.circle.fill';
      default:
        return 'bell.fill';
    }
  };

  const getTimeAgo = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins} min ago`;
    if (diffHours < 24) return `${diffHours} hour${diffHours > 1 ? 's' : ''} ago`;
    return `${diffDays} day${diffDays > 1 ? 's' : ''} ago`;
  };

  const handleMarkAllRead = async () => {
    const unreadNotifications = allNotifications.filter(n => n.status === 'new');

    if (unreadNotifications.length === 0) {
      Alert.alert('Info', 'No unread notifications');
      return;
    }

    try {
      // Acknowledge all unread notifications
      await Promise.all(
        unreadNotifications.map(n => notificationService.acknowledge(n.notification_id))
      );
      Alert.alert('Success', 'All notifications marked as read');
      loadNotifications();
    } catch (error: any) {
      Alert.alert('Error', error.message || 'Failed to mark all as read');
    }
  };

  const handleNotificationPress = async (notification: Notification) => {
    // If notification is new, acknowledge it
    if (notification.status === 'new') {
      try {
        await notificationService.acknowledge(notification.notification_id);
        loadNotifications();
      } catch (error) {
        logger.error('Error acknowledging notification', error);
      }
    }

    // Navigate to vehicle details if notification has a vehicle
    if (notification.vehicle) {
      router.push(`/vehicle-details?vehicle_id=${notification.vehicle.vehicle_id}`);
    }
  };

  const renderNotificationCard = useCallback(({ item: notification }: { item: Notification }) => (
    <TouchableOpacity
      style={[
        styles.notificationCard,
        notification.status === 'new' && styles.notificationCardUnread,
      ]}
      activeOpacity={0.7}
      onPress={() => handleNotificationPress(notification)}
    >
      <View style={styles.notificationContent}>
        {/* Header with icon and title inline */}
        <View style={styles.notificationHeader}>
          <View
            style={[
              styles.notificationIconInline,
              { backgroundColor: getSeverityColor(notification.severity) + '20' },
            ]}
          >
            <IconSymbol
              name={getSeverityIcon(notification.severity) as any}
              size={20}
              color={getSeverityColor(notification.severity)}
            />
          </View>
          <Text style={styles.notificationTitle}>{notification.title}</Text>
          {notification.status === 'new' && <View style={styles.unreadDot} />}
        </View>

        {/* Description with full width */}
        <Text style={styles.notificationDescription}>
          {notification.message}
        </Text>

        {/* Meta tags with full width */}
        <View style={styles.metaTags}>
          {notification.vehicle && (
            <View style={styles.vehicleTag}>
              <IconSymbol name="car.fill" size={12} color="#1976d2" />
              <Text style={styles.vehicleTagText}>{notification.vehicle.license_plate}</Text>
            </View>
          )}
          {notification.depot && (
            <View style={styles.depotTag}>
              <IconSymbol name="location.fill" size={12} color="#7b1fa2" />
              <Text style={styles.depotTagText}>{notification.depot.depot_name}</Text>
            </View>
          )}
        </View>

        {/* Footer with full width */}
        <View style={styles.notificationFooter}>
          <IconSymbol name="clock.fill" size={12} color="#999" />
          <Text style={styles.notificationTime}>{getTimeAgo(notification.created_at)}</Text>
          {notification.status === 'acknowledged' && (
            <View style={styles.statusBadge}>
              <Text style={styles.statusBadgeText}>Acknowledged</Text>
            </View>
          )}
          {notification.status === 'resolved' && (
            <View style={[styles.statusBadge, styles.statusBadgeResolved]}>
              <Text style={[styles.statusBadgeText, styles.statusBadgeResolvedText]}>Resolved</Text>
            </View>
          )}
          <View style={[styles.severityBadge, { backgroundColor: getSeverityColor(notification.severity) }]}>
            <Text style={styles.severityBadgeText}>
              {notification.severity.toUpperCase()}
            </Text>
          </View>
        </View>
      </View>
    </TouchableOpacity>
  ), []);

  const ListHeaderComponent = useCallback(() => (
    <>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
          <IconSymbol name="chevron.left" size={24} color="#007AFF" />
        </TouchableOpacity>
        <View style={styles.headerContent}>
          <Text style={styles.headerTitle}>Notifications</Text>
          {filterCounts.unread > 0 && (
            <View style={styles.badge}>
              <Text style={styles.badgeText}>{filterCounts.unread > 9 ? '9+' : filterCounts.unread}</Text>
            </View>
          )}
        </View>
        <TouchableOpacity style={styles.markAllButton} onPress={handleMarkAllRead}>
          <Text style={styles.markAllText}>Mark All</Text>
        </TouchableOpacity>
      </View>

      {/* Stats Overview */}
      {stats && (
        <View style={styles.statsContainer}>
          <View style={styles.statCard}>
            <Text style={styles.statValue}>{stats.new}</Text>
            <Text style={styles.statLabel}>New</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={styles.statValue}>{stats.by_severity.critical}</Text>
            <Text style={styles.statLabel}>Critical</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={styles.statValue}>{stats.by_severity.high}</Text>
            <Text style={styles.statLabel}>High</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={styles.statValue}>{stats.resolved}</Text>
            <Text style={styles.statLabel}>Resolved</Text>
          </View>
        </View>
      )}

      {/* Filters */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.filterContainer}
        contentContainerStyle={styles.filterContent}
      >
        {[
          { key: 'all' as FilterType, label: 'All', count: filterCounts.all },
          { key: 'unread' as FilterType, label: 'Unread', count: filterCounts.unread },
          { key: 'acknowledged' as FilterType, label: 'Acknowledged', count: filterCounts.acknowledged },
          { key: 'resolved' as FilterType, label: 'Resolved', count: filterCounts.resolved },
          { key: 'critical' as FilterType, label: 'Critical', count: filterCounts.critical },
          { key: 'high' as FilterType, label: 'High', count: filterCounts.high },
          { key: 'medium' as FilterType, label: 'Medium', count: filterCounts.medium },
          { key: 'low' as FilterType, label: 'Low', count: filterCounts.low },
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
            {filterItem.count > 0 && (
              <View
                style={[
                  styles.filterBadge,
                  filter === filterItem.key && styles.filterBadgeActive,
                ]}
              >
                <Text
                  style={[
                    styles.filterBadgeText,
                    filter === filterItem.key && styles.filterBadgeTextActive,
                  ]}
                >
                  {filterItem.count}
                </Text>
              </View>
            )}
          </TouchableOpacity>
        ))}
      </ScrollView>
    </>
  ), [filterCounts, filter]);

  const ListEmptyComponent = useCallback(() => (
    <EmptyState
      icon="bell.slash.fill"
      title="No Notifications"
      description="You're all caught up! Check back later for updates."
    />
  ), []);

  if (isLoading) {
    return (
      <SafeAreaView style={styles.container} edges={['top']}>
        <View style={styles.header}>
          <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
            <IconSymbol name="chevron.left" size={24} color={COLORS.primary[500]} />
          </TouchableOpacity>
          <View style={styles.headerContent}>
            <Text style={styles.headerTitle}>Notifications</Text>
          </View>
          <View style={{ width: 44 }} />
        </View>
        <ListSkeleton count={6} />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <FlatList
        data={filteredNotifications}
        renderItem={renderNotificationCard}
        keyExtractor={(item) => item.notification_id.toString()}
        ListHeaderComponent={ListHeaderComponent}
        ListEmptyComponent={ListEmptyComponent}
        contentContainerStyle={styles.listContentContainer}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor="#007AFF"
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
    paddingBottom: SPACING.xl,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
    backgroundColor: COLORS.surface,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  backButton: {
    width: 44,
    height: 44,
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerContent: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1a1a1a',
  },
  badge: {
    backgroundColor: '#FF3B30',
    borderRadius: 10,
    minWidth: 20,
    height: 20,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 6,
  },
  badgeText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '700',
  },
  markAllButton: {
    paddingHorizontal: 8,
    paddingVertical: 8,
  },
  markAllText: {
    fontSize: 14,
    color: '#007AFF',
    fontWeight: '600',
  },
  statsContainer: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    paddingVertical: 16,
    gap: 12,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  statCard: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    backgroundColor: '#f8f9fa',
    borderRadius: 8,
  },
  statValue: {
    fontSize: 20,
    fontWeight: '700',
    color: '#1a1a1a',
    marginBottom: 4,
  },
  statLabel: {
    fontSize: 11,
    color: '#666',
    textAlign: 'center',
  },
  filterContainer: {
    maxHeight: 44,
    marginTop: 12,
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
    backgroundColor: '#007AFF',
    borderColor: '#007AFF',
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
  notificationCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    marginHorizontal: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
  },
  notificationCardUnread: {
    borderLeftWidth: 4,
    borderLeftColor: '#007AFF',
  },
  notificationContent: {
    flex: 1,
  },
  notificationHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
    gap: 8,
  },
  notificationIconInline: {
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
  },
  notificationTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1a1a1a',
    flex: 1,
    lineHeight: 20,
  },
  unreadDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#007AFF',
    marginLeft: 8,
  },
  notificationDescription: {
    fontSize: 14,
    color: '#666',
    lineHeight: 20,
    marginBottom: 8,
  },
  metaTags: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 8,
  },
  vehicleTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#e3f2fd',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  vehicleTagText: {
    fontSize: 12,
    color: '#1976d2',
    fontWeight: '600',
  },
  depotTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#f3e5f5',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  depotTagText: {
    fontSize: 12,
    color: '#7b1fa2',
    fontWeight: '600',
  },
  notificationFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  notificationTime: {
    fontSize: 12,
    color: '#999',
    flex: 1,
  },
  severityBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 8,
  },
  severityBadgeText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#fff',
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 8,
    backgroundColor: '#f0f0f0',
  },
  statusBadgeText: {
    fontSize: 10,
    fontWeight: '600',
    color: '#666',
  },
  statusBadgeResolved: {
    backgroundColor: '#e8f5e9',
  },
  statusBadgeResolvedText: {
    color: '#2e7d32',
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 80,
  },
  emptyStateTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#1a1a1a',
    marginTop: 16,
    marginBottom: 8,
  },
  emptyStateText: {
    fontSize: 14,
    color: '#999',
    textAlign: 'center',
  },
});
