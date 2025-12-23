import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Dimensions,
  RefreshControl,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { IconSymbol } from '@/components/ui/icon-symbol';
import { router } from 'expo-router';
import { useAuth } from '@/contexts/AuthContext';
import { useDataCache } from '@/contexts/DataCacheContext';
import { dashboardService, DashboardStats, RecentActivity, DashboardAlert } from '@/services/dashboard.service';
import { notificationService } from '@/services/notification.service';

const { width } = Dimensions.get('window');

export default function DashboardScreen() {
  const { user, isAuthenticated } = useAuth();
  const { getCachedData, setCachedData, isCacheValid } = useDataCache();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [alerts, setAlerts] = useState<DashboardAlert[]>([]);
  const [activities, setActivities] = useState<RecentActivity[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    if (isAuthenticated) {
      loadDashboardData(false);
    }
  }, [isAuthenticated]);

  const loadDashboardData = async (forceRefresh: boolean = false) => {
    if (!isAuthenticated) return;

    // Check cache first (2 minutes cache)
    const CACHE_DURATION = 2 * 60 * 1000;
    if (!forceRefresh && isCacheValid('dashboard', CACHE_DURATION)) {
      const cached = getCachedData<{
        stats: DashboardStats;
        alerts: DashboardAlert[];
        activities: RecentActivity[];
        unreadCount: number;
      }>('dashboard');

      if (cached?.data) {
        setStats(cached.data.stats);
        setAlerts(cached.data.alerts);
        setActivities(cached.data.activities);
        setUnreadCount(cached.data.unreadCount);
        setIsLoading(false);
        return;
      }
    }

    try {
      // Load data with individual error handling to prevent one failure from breaking everything
      const [statsData, alertsData, activitiesData, notificationData] = await Promise.allSettled([
        dashboardService.getStats(),
        dashboardService.getAlerts(),
        dashboardService.getRecentActivity(4),
        notificationService.getNotifications({ status: 'new' }),
      ]);

      // Set stats if successful
      if (statsData.status === 'fulfilled') {
        setStats(statsData.value);
      } else {
        console.error('Error loading stats:', statsData.reason);
      }

      // Set alerts if successful
      if (alertsData.status === 'fulfilled') {
        setAlerts(alertsData.value);
      } else {
        console.error('Error loading alerts:', alertsData.reason);
        setAlerts([]);
      }

      // Set activities if successful
      if (activitiesData.status === 'fulfilled') {
        setActivities(activitiesData.value);
      } else {
        console.error('Error loading activities:', activitiesData.reason);
        setActivities([]);
      }

      // Set notifications if successful
      if (notificationData.status === 'fulfilled') {
        setUnreadCount(notificationData.value.unread_count);
      } else {
        console.error('Error loading notifications:', notificationData.reason);
        setUnreadCount(0);
      }

      // Save to cache
      if (statsData.status === 'fulfilled') {
        setCachedData('dashboard', {
          stats: statsData.value,
          alerts: alertsData.status === 'fulfilled' ? alertsData.value : [],
          activities: activitiesData.status === 'fulfilled' ? activitiesData.value : [],
          unreadCount: notificationData.status === 'fulfilled' ? notificationData.value.unread_count : 0,
        });
      }
    } catch (error) {
      console.error('Error loading dashboard:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await loadDashboardData(true); // Force refresh
    setRefreshing(false);
  }, []);

  if (isLoading) {
    return (
      <SafeAreaView style={styles.container} edges={['top']}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#6366F1" />
          <Text style={styles.loadingText}>Loading dashboard...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#6366F1" />}
      >
        {/* Header */}
        <View style={styles.header}>
          <View>
            <Text style={styles.greeting}>Welcome back,</Text>
            <Text style={styles.userName}>{user?.name || 'User'}</Text>
          </View>
          <TouchableOpacity style={styles.notificationButton} onPress={() => router.push('/notifications')}>
            {unreadCount > 0 && (
              <View style={styles.badge}>
                <Text style={styles.badgeText}>{unreadCount > 9 ? '9+' : unreadCount}</Text>
              </View>
            )}
            <IconSymbol name="bell.fill" size={24} color="#1a1a1a" />
          </TouchableOpacity>
        </View>

        {/* Alert Banner */}
        {alerts.length > 0 && (
          <TouchableOpacity
            style={styles.alertBanner}
            activeOpacity={0.8}
            onPress={() => router.push('/notifications')}
          >
            <View style={styles.alertIcon}>
              <IconSymbol name="exclamationmark.triangle.fill" size={24} color="#ff3b30" />
            </View>
            <View style={styles.alertContent}>
              <Text style={styles.alertTitle}>{alerts[0].title}</Text>
              <Text style={styles.alertDescription}>{alerts[0].description}</Text>
            </View>
            <IconSymbol name="chevron.right" size={20} color="#666" />
          </TouchableOpacity>
        )}

        {/* KPI Cards */}
        {stats && (
          <View style={styles.kpiContainer}>
            <View style={styles.kpiRow}>
              <View style={[styles.kpiCard, { backgroundColor: '#6366F1' }]}>
                <IconSymbol name="car.fill" size={32} color="#fff" />
                <Text style={styles.kpiValue}>{stats.active_vehicles}</Text>
                <Text style={styles.kpiLabel}>Active Vehicles</Text>
              </View>

              <View style={[styles.kpiCard, { backgroundColor: '#10B981' }]}>
                <IconSymbol name="checkmark.seal.fill" size={32} color="#fff" />
                <Text style={styles.kpiValue}>{stats.scan_success_rate}%</Text>
                <Text style={styles.kpiLabel}>Scan Success Rate</Text>
              </View>
            </View>

            <View style={styles.kpiRow}>
              <View style={[styles.kpiCard, { backgroundColor: '#F59E0B' }]}>
                <IconSymbol name="exclamationmark.circle.fill" size={32} color="#fff" />
                <Text style={styles.kpiValue}>{stats.exceptions_today}</Text>
                <Text style={styles.kpiLabel}>Exceptions Today</Text>
              </View>

              <View style={[styles.kpiCard, { backgroundColor: '#8B5CF6' }]}>
                <IconSymbol name="wrench.fill" size={32} color="#fff" />
                <Text style={styles.kpiValue}>{stats.work_orders_pending}</Text>
                <Text style={styles.kpiLabel}>Pending Work Orders</Text>
              </View>
            </View>
          </View>
        )}

        {/* Quick Actions */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Quick Actions</Text>
          <View style={styles.quickActions}>
            <TouchableOpacity style={styles.actionButton} onPress={() => router.push('/scan')} activeOpacity={0.7}>
              <View style={[styles.actionIcon, { backgroundColor: '#6366F1' }]}>
                <IconSymbol name="qrcode.viewfinder" size={28} color="#fff" />
              </View>
              <Text style={styles.actionText}>Start Scan</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.actionButton}
              onPress={() => router.push('/work-orders')}
              activeOpacity={0.7}
            >
              <View style={[styles.actionIcon, { backgroundColor: '#10B981' }]}>
                <IconSymbol name="plus.circle.fill" size={28} color="#fff" />
              </View>
              <Text style={styles.actionText}>New Work Order</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.actionButton}
              onPress={() => router.push('/notifications')}
              activeOpacity={0.7}
            >
              <View style={[styles.actionIcon, { backgroundColor: '#F59E0B' }]}>
                <IconSymbol name="list.bullet" size={28} color="#fff" />
              </View>
              <Text style={styles.actionText}>View Exceptions</Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.actionButton} activeOpacity={0.7}>
              <View style={[styles.actionIcon, { backgroundColor: '#8B5CF6' }]}>
                <IconSymbol name="doc.text.fill" size={28} color="#fff" />
              </View>
              <Text style={styles.actionText}>Daily Report</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Recent Activity */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Recent Activity</Text>
          </View>

          {activities.length > 0 ? (
            <View style={styles.activityList}>
              {activities.map((activity) => (
                <TouchableOpacity key={activity.id} style={styles.activityItem} activeOpacity={0.7}>
                  <View style={[styles.activityIcon, { backgroundColor: activity.color + '20' }]}>
                    <IconSymbol name={activity.icon as any} size={24} color={activity.color} />
                  </View>
                  <View style={styles.activityContent}>
                    <Text style={styles.activityTitle}>{activity.title}</Text>
                    <Text style={styles.activityDescription}>{activity.description}</Text>
                  </View>
                  <View style={styles.activityTime}>
                    <Text style={styles.activityTimeText}>{activity.time}</Text>
                    <IconSymbol name="chevron.right" size={16} color="#999" />
                  </View>
                </TouchableOpacity>
              ))}
            </View>
          ) : (
            <View style={styles.emptyState}>
              <Text style={styles.emptyText}>No recent activity</Text>
            </View>
          )}
        </View>

        {/* Bottom Spacing */}
        <View style={{ height: 20 }} />
      </ScrollView>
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
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    paddingTop: 10,
  },
  greeting: {
    fontSize: 16,
    color: '#666',
    marginBottom: 4,
  },
  userName: {
    fontSize: 24,
    fontWeight: '700',
    color: '#1a1a1a',
  },
  notificationButton: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#fff',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
  },
  badge: {
    position: 'absolute',
    top: 8,
    right: 8,
    backgroundColor: '#FF3B30',
    borderRadius: 10,
    minWidth: 20,
    height: 20,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 6,
    zIndex: 1,
  },
  badgeText: {
    color: '#fff',
    fontSize: 11,
    fontWeight: '700',
  },
  alertBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFF3CD',
    marginHorizontal: 20,
    padding: 16,
    borderRadius: 12,
    marginBottom: 20,
    borderLeftWidth: 4,
    borderLeftColor: '#FF3B30',
  },
  alertIcon: {
    marginRight: 12,
  },
  alertContent: {
    flex: 1,
  },
  alertTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1a1a1a',
    marginBottom: 2,
  },
  alertDescription: {
    fontSize: 14,
    color: '#666',
  },
  kpiContainer: {
    paddingHorizontal: 20,
  },
  kpiRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  kpiCard: {
    width: (width - 52) / 2,
    padding: 16,
    borderRadius: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 4,
    minHeight: 120,
  },
  kpiValue: {
    fontSize: 28,
    fontWeight: '700',
    color: '#fff',
    marginTop: 8,
    marginBottom: 4,
  },
  kpiLabel: {
    fontSize: 12,
    color: '#fff',
    opacity: 0.95,
    lineHeight: 16,
  },
  section: {
    paddingHorizontal: 20,
    marginTop: 24,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#1a1a1a',
    marginBottom: 16,
  },
  quickActions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  actionButton: {
    width: (width - 52) / 2,
    alignItems: 'center',
    backgroundColor: '#fff',
    padding: 20,
    borderRadius: 12,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 2,
  },
  actionIcon: {
    width: 56,
    height: 56,
    borderRadius: 28,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
  },
  actionText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1a1a1a',
    textAlign: 'center',
  },
  activityList: {
    backgroundColor: '#fff',
    borderRadius: 12,
    overflow: 'hidden',
  },
  activityItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  activityIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  activityContent: {
    flex: 1,
  },
  activityTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1a1a1a',
    marginBottom: 2,
  },
  activityDescription: {
    fontSize: 14,
    color: '#666',
  },
  activityTime: {
    alignItems: 'flex-end',
  },
  activityTimeText: {
    fontSize: 12,
    color: '#999',
    marginBottom: 4,
  },
  emptyState: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 40,
    alignItems: 'center',
  },
  emptyText: {
    fontSize: 16,
    color: '#999',
  },
});
