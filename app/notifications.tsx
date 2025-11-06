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
import { router } from 'expo-router';

const NOTIFICATIONS = [
  {
    id: 1,
    type: 'alert',
    icon: 'exclamationmark.triangle.fill',
    color: '#FF3B30',
    title: 'High Priority Alert',
    description: 'Vehicle RUH-9823 has 2 missing tires detected with 85% confidence',
    time: '5 min ago',
    read: false,
  },
  {
    id: 2,
    type: 'alert',
    icon: 'exclamationmark.triangle.fill',
    color: '#FF9500',
    title: 'Exception Detected',
    description: 'Vehicle JED-3421 scan shows 1 unexpected tire',
    time: '23 min ago',
    read: false,
  },
  {
    id: 3,
    type: 'alert',
    icon: 'lock.fill',
    color: '#FF3B30',
    title: 'Vehicle Locked',
    description: 'RUH-4521 automatically locked due to theft detection',
    time: '1 hour ago',
    read: false,
  },
  {
    id: 4,
    type: 'success',
    icon: 'checkmark.circle.fill',
    color: '#34C759',
    title: 'Scan Completed',
    description: 'Vehicle DAM-7832 - All 22 tires verified successfully',
    time: '2 hours ago',
    read: true,
  },
  {
    id: 5,
    type: 'info',
    icon: 'wrench.fill',
    color: '#5856D6',
    title: 'Work Order Assigned',
    description: 'New work order WO-3421 assigned to you',
    time: '3 hours ago',
    read: true,
  },
  {
    id: 6,
    type: 'success',
    icon: 'checkmark.seal.fill',
    color: '#34C759',
    title: 'Work Order Completed',
    description: 'WO-3415 marked as completed by Ahmed Al-Hassan',
    time: '5 hours ago',
    read: true,
  },
  {
    id: 7,
    type: 'info',
    icon: 'arrow.triangle.2.circlepath',
    color: '#007AFF',
    title: 'Tire Rotation Due',
    description: 'Vehicle RUH-6543 is due for scheduled tire rotation',
    time: '1 day ago',
    read: true,
  },
  {
    id: 8,
    type: 'info',
    icon: 'gauge',
    color: '#007AFF',
    title: 'Pressure Check Required',
    description: 'Weekly pressure inspection needed for JED-2314',
    time: '1 day ago',
    read: true,
  },
];

export default function NotificationsScreen() {
  const [filter, setFilter] = useState<string>('all');

  const filteredNotifications = NOTIFICATIONS.filter((notif) => {
    if (filter === 'all') return true;
    if (filter === 'unread') return !notif.read;
    return notif.type === filter;
  });

  const unreadCount = NOTIFICATIONS.filter(n => !n.read).length;

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => router.back()}
        >
          <IconSymbol name="chevron.left" size={24} color="#007AFF" />
        </TouchableOpacity>
        <View style={styles.headerContent}>
          <Text style={styles.headerTitle}>Notifications</Text>
          {unreadCount > 0 && (
            <View style={styles.badge}>
              <Text style={styles.badgeText}>{unreadCount}</Text>
            </View>
          )}
        </View>
        <TouchableOpacity style={styles.markAllButton}>
          <Text style={styles.markAllText}>Mark All</Text>
        </TouchableOpacity>
      </View>

      {/* Filters */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.filterContainer}
        contentContainerStyle={styles.filterContent}
      >
        {[
          { key: 'all', label: 'All', count: NOTIFICATIONS.length },
          { key: 'unread', label: 'Unread', count: unreadCount },
          { key: 'alert', label: 'Alerts', count: NOTIFICATIONS.filter(n => n.type === 'alert').length },
          { key: 'success', label: 'Success', count: NOTIFICATIONS.filter(n => n.type === 'success').length },
          { key: 'info', label: 'Info', count: NOTIFICATIONS.filter(n => n.type === 'info').length },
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
            )}
          </TouchableOpacity>
        ))}
      </ScrollView>

      {/* Notifications List */}
      <ScrollView
        style={styles.listContainer}
        showsVerticalScrollIndicator={false}
      >
        {filteredNotifications.map((notification) => (
          <TouchableOpacity
            key={notification.id}
            style={[
              styles.notificationCard,
              !notification.read && styles.notificationCardUnread,
            ]}
            activeOpacity={0.7}
          >
            <View
              style={[
                styles.notificationIcon,
                { backgroundColor: notification.color + '20' },
              ]}
            >
              <IconSymbol
                name={notification.icon as any}
                size={24}
                color={notification.color}
              />
            </View>
            <View style={styles.notificationContent}>
              <View style={styles.notificationHeader}>
                <Text style={styles.notificationTitle}>
                  {notification.title}
                </Text>
                {!notification.read && <View style={styles.unreadDot} />}
              </View>
              <Text style={styles.notificationDescription}>
                {notification.description}
              </Text>
              <View style={styles.notificationFooter}>
                <IconSymbol name="clock.fill" size={12} color="#999" />
                <Text style={styles.notificationTime}>{notification.time}</Text>
              </View>
            </View>
          </TouchableOpacity>
        ))}

        {filteredNotifications.length === 0 && (
          <View style={styles.emptyState}>
            <IconSymbol name="bell.slash.fill" size={64} color="#ddd" />
            <Text style={styles.emptyStateTitle}>No Notifications</Text>
            <Text style={styles.emptyStateText}>
              You're all caught up! Check back later for updates.
            </Text>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8f9fa',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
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
  listContainer: {
    flex: 1,
    paddingHorizontal: 20,
  },
  notificationCard: {
    flexDirection: 'row',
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
  notificationCardUnread: {
    borderLeftWidth: 4,
    borderLeftColor: '#007AFF',
  },
  notificationIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  notificationContent: {
    flex: 1,
  },
  notificationHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  notificationTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1a1a1a',
    flex: 1,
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
  notificationFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  notificationTime: {
    fontSize: 12,
    color: '#999',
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
