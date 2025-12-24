import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Dimensions,
  RefreshControl,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { IconSymbol } from '@/components/ui/icon-symbol';
import { Card, ListSkeleton } from '@/components/ui';
import { router } from 'expo-router';
import { useAuth } from '@/contexts/AuthContext';
import { useDataCache } from '@/contexts/DataCacheContext';
import { dashboardService, DashboardStats, RecentActivity, DashboardAlert, UserStats } from '@/services/dashboard.service';
import { notificationService } from '@/services/notification.service';
import { COLORS, SPACING, TYPOGRAPHY, BORDER_RADIUS, SHADOWS } from '@/constants/design-system';
import { logger } from '@/utils/logger';

const { width } = Dimensions.get('window');

export default function DashboardScreen() {
  const { user, isAuthenticated } = useAuth();
  const { getCachedData, setCachedData, isCacheValid } = useDataCache();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [userStats, setUserStats] = useState<UserStats | null>(null);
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
        userStats: UserStats;
        alerts: DashboardAlert[];
        activities: RecentActivity[];
        unreadCount: number;
      }>('dashboard');

      if (cached?.data) {
        setStats(cached.data.stats);
        setUserStats(cached.data.userStats);
        setAlerts(cached.data.alerts);
        setActivities(cached.data.activities);
        setUnreadCount(cached.data.unreadCount);
        setIsLoading(false);
        return;
      }
    }

    try {
      // Load data with individual error handling to prevent one failure from breaking everything
      const [statsData, userStatsData, alertsData, activitiesData, notificationData] = await Promise.allSettled([
        dashboardService.getStats(),
        dashboardService.getUserStats(),
        dashboardService.getAlerts(),
        dashboardService.getRecentActivity(4),
        notificationService.getNotifications({ status: 'new' }),
      ]);

      // Set stats if successful
      if (statsData.status === 'fulfilled') {
        setStats(statsData.value);
      } else {
        logger.error('Error loading dashboard stats', statsData.reason);
      }

      // Set user stats if successful
      if (userStatsData.status === 'fulfilled') {
        setUserStats(userStatsData.value);
      } else {
        logger.error('Error loading user stats', userStatsData.reason);
      }

      // Set alerts if successful
      if (alertsData.status === 'fulfilled') {
        setAlerts(alertsData.value);
      } else {
        logger.error('Error loading dashboard alerts', alertsData.reason);
        setAlerts([]);
      }

      // Set activities if successful
      if (activitiesData.status === 'fulfilled') {
        setActivities(activitiesData.value);
      } else {
        logger.error('Error loading recent activities', activitiesData.reason);
        setActivities([]);
      }

      // Set notifications if successful
      if (notificationData.status === 'fulfilled') {
        setUnreadCount(notificationData.value.unread_count);
      } else {
        logger.error('Error loading notifications count', notificationData.reason);
        setUnreadCount(0);
      }

      // Save to cache
      if (statsData.status === 'fulfilled') {
        setCachedData('dashboard', {
          stats: statsData.value,
          userStats: userStatsData.status === 'fulfilled' ? userStatsData.value : null,
          alerts: alertsData.status === 'fulfilled' ? alertsData.value : [],
          activities: activitiesData.status === 'fulfilled' ? activitiesData.value : [],
          unreadCount: notificationData.status === 'fulfilled' ? notificationData.value.unread_count : 0,
        });
      }
    } catch (error) {
      logger.error('Error loading dashboard data', error);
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
        <View style={styles.header}>
          <View>
            <Text style={styles.greeting}>Welcome back,</Text>
            <Text style={styles.userName}>{user?.name || 'User'}</Text>
          </View>
        </View>
        <ListSkeleton count={4} />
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

        {/* User Performance Stats */}
        {userStats && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Your Performance</Text>
            <View style={styles.performanceContainer}>
              <View style={styles.performanceCard}>
                <IconSymbol name="qrcode.viewfinder" size={24} color="#6366F1" />
                <Text style={styles.performanceValue}>{userStats.scans_completed}</Text>
                <Text style={styles.performanceLabel}>Scans Completed</Text>
              </View>

              <View style={styles.performanceCard}>
                <IconSymbol name="checkmark.seal.fill" size={24} color="#10B981" />
                <Text style={styles.performanceValue}>{userStats.success_rate}%</Text>
                <Text style={styles.performanceLabel}>Success Rate</Text>
              </View>

              <View style={styles.performanceCard}>
                <IconSymbol name="wrench.fill" size={24} color="#8B5CF6" />
                <Text style={styles.performanceValue}>{userStats.work_orders_completed}</Text>
                <Text style={styles.performanceLabel}>WOs Completed</Text>
              </View>

              <View style={styles.performanceCard}>
                <IconSymbol name="exclamationmark.triangle.fill" size={24} color="#F59E0B" />
                <Text style={styles.performanceValue}>{userStats.exceptions_found}</Text>
                <Text style={styles.performanceLabel}>Exceptions Found</Text>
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
                <IconSymbol name="wrench.fill" size={28} color="#fff" />
              </View>
              <Text style={styles.actionText}>Work Orders</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.actionButton}
              onPress={() => router.push('/scan-sessions')}
              activeOpacity={0.7}
            >
              <View style={[styles.actionIcon, { backgroundColor: '#F59E0B' }]}>
                <IconSymbol name="wave.3.right" size={28} color="#fff" />
              </View>
              <Text style={styles.actionText}>My Scans</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.actionButton}
              onPress={() => router.push('/vehicles')}
              activeOpacity={0.7}
            >
              <View style={[styles.actionIcon, { backgroundColor: '#8B5CF6' }]}>
                <IconSymbol name="car.fill" size={28} color="#fff" />
              </View>
              <Text style={styles.actionText}>Vehicles</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Recent Activity */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Recent Activity</Text>
            <TouchableOpacity onPress={() => router.push('/scan-sessions')}>
              <Text style={styles.viewAllText}>View All</Text>
            </TouchableOpacity>
          </View>

          {activities.length > 0 ? (
            <View style={styles.activityList}>
              {activities.map((activity) => (
                <TouchableOpacity
                  key={activity.id}
                  style={styles.activityItem}
                  activeOpacity={0.7}
                  onPress={() => {
                    if (activity.type === 'scan_completed') {
                      router.push('/scan-sessions');
                    } else if (activity.type === 'work_order_completed') {
                      router.push('/work-orders');
                    }
                  }}
                >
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
    backgroundColor: COLORS.background,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: SPACING.xl,
    paddingTop: SPACING.md,
  },
  greeting: {
    fontSize: TYPOGRAPHY.fontSize.md,
    color: COLORS.text.secondary,
    marginBottom: SPACING.xs,
  },
  userName: {
    fontSize: TYPOGRAPHY.fontSize.xxl,
    fontWeight: TYPOGRAPHY.fontWeight.bold,
    color: COLORS.text.primary,
  },
  notificationButton: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: COLORS.surface,
    justifyContent: 'center',
    alignItems: 'center',
    ...SHADOWS.md,
  },
  badge: {
    position: 'absolute',
    top: SPACING.sm,
    right: SPACING.sm,
    backgroundColor: COLORS.error.main,
    borderRadius: BORDER_RADIUS.full,
    minWidth: 20,
    height: 20,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: SPACING.xs + 2,
    zIndex: 1,
  },
  badgeText: {
    color: '#FFFFFF',
    fontSize: TYPOGRAPHY.fontSize.xs + 1,
    fontWeight: TYPOGRAPHY.fontWeight.bold,
  },
  alertBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.warning.light,
    marginHorizontal: SPACING.xl,
    padding: SPACING.lg,
    borderRadius: BORDER_RADIUS.lg,
    marginBottom: SPACING.xl,
    borderLeftWidth: 4,
    borderLeftColor: COLORS.error.main,
  },
  alertIcon: {
    marginRight: SPACING.md,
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
  viewAllText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#6366F1',
  },
  performanceContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  performanceCard: {
    width: (width - 52) / 2,
    backgroundColor: '#fff',
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 2,
  },
  performanceValue: {
    fontSize: 24,
    fontWeight: '700',
    color: '#1a1a1a',
    marginTop: 8,
    marginBottom: 4,
  },
  performanceLabel: {
    fontSize: 12,
    color: '#666',
    textAlign: 'center',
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
