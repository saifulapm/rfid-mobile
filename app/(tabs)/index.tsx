import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  SafeAreaView,
  Dimensions,
} from 'react-native';
import { IconSymbol } from '@/components/ui/icon-symbol';
import { router } from 'expo-router';

const { width } = Dimensions.get('window');

export default function DashboardScreen() {
  return (
    <SafeAreaView style={styles.container}>
      <ScrollView showsVerticalScrollIndicator={false}>
        {/* Header */}
        <View style={styles.header}>
          <View>
            <Text style={styles.greeting}>Welcome back,</Text>
            <Text style={styles.userName}>Ahmed Al-Hassan</Text>
          </View>
          <TouchableOpacity
            style={styles.notificationButton}
            onPress={() => router.push('/notifications')}
          >
            <View style={styles.badge}>
              <Text style={styles.badgeText}>3</Text>
            </View>
            <IconSymbol name="bell.fill" size={24} color="#1a1a1a" />
          </TouchableOpacity>
        </View>

        {/* Alert Banner */}
        <TouchableOpacity style={styles.alertBanner} activeOpacity={0.8}>
          <View style={styles.alertIcon}>
            <IconSymbol name="exclamationmark.triangle.fill" size={24} color="#ff3b30" />
          </View>
          <View style={styles.alertContent}>
            <Text style={styles.alertTitle}>3 High Priority Alerts</Text>
            <Text style={styles.alertDescription}>Potential tire theft detected</Text>
          </View>
          <IconSymbol name="chevron.right" size={20} color="#666" />
        </TouchableOpacity>

        {/* KPI Cards */}
        <View style={styles.kpiContainer}>
          <View style={styles.kpiRow}>
            <View style={[styles.kpiCard, { backgroundColor: '#6366F1' }]}>
              <IconSymbol name="car.fill" size={32} color="#fff" />
              <Text style={styles.kpiValue}>487</Text>
              <Text style={styles.kpiLabel}>Active Vehicles</Text>
              <View style={styles.kpiChange}>
                <IconSymbol name="arrow.up" size={12} color="#A5F3FC" />
                <Text style={styles.kpiChangeText}>+12 this week</Text>
              </View>
            </View>

            <View style={[styles.kpiCard, { backgroundColor: '#10B981' }]}>
              <IconSymbol name="checkmark.seal.fill" size={32} color="#fff" />
              <Text style={styles.kpiValue}>98.5%</Text>
              <Text style={styles.kpiLabel}>Scan Success Rate</Text>
              <View style={styles.kpiChange}>
                <IconSymbol name="arrow.up" size={12} color="#A5F3FC" />
                <Text style={styles.kpiChangeText}>+2.3% vs last month</Text>
              </View>
            </View>
          </View>

          <View style={styles.kpiRow}>
            <View style={[styles.kpiCard, { backgroundColor: '#F59E0B' }]}>
              <IconSymbol name="exclamationmark.circle.fill" size={32} color="#fff" />
              <Text style={styles.kpiValue}>23</Text>
              <Text style={styles.kpiLabel}>Exceptions Today</Text>
              <View style={styles.kpiChange}>
                <IconSymbol name="arrow.down" size={12} color="#FCA5A5" />
                <Text style={styles.kpiChangeText}>-5 from yesterday</Text>
              </View>
            </View>

            <View style={[styles.kpiCard, { backgroundColor: '#8B5CF6' }]}>
              <IconSymbol name="wrench.fill" size={32} color="#fff" />
              <Text style={styles.kpiValue}>142</Text>
              <Text style={styles.kpiLabel}>Work Orders</Text>
              <View style={styles.kpiChange}>
                <Text style={styles.kpiChangeText}>67 pending</Text>
              </View>
            </View>
          </View>
        </View>

        {/* Quick Actions */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Quick Actions</Text>
          <View style={styles.quickActions}>
            <TouchableOpacity
              style={styles.actionButton}
              onPress={() => router.push('/scan')}
              activeOpacity={0.7}
            >
              <View style={[styles.actionIcon, { backgroundColor: '#6366F1' }]}>
                <IconSymbol name="qrcode.viewfinder" size={28} color="#fff" />
              </View>
              <Text style={styles.actionText}>Start Scan</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.actionButton}
              activeOpacity={0.7}
            >
              <View style={[styles.actionIcon, { backgroundColor: '#10B981' }]}>
                <IconSymbol name="plus.circle.fill" size={28} color="#fff" />
              </View>
              <Text style={styles.actionText}>New Work Order</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.actionButton}
              activeOpacity={0.7}
            >
              <View style={[styles.actionIcon, { backgroundColor: '#F59E0B' }]}>
                <IconSymbol name="list.bullet" size={28} color="#fff" />
              </View>
              <Text style={styles.actionText}>View Exceptions</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.actionButton}
              activeOpacity={0.7}
            >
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
            <TouchableOpacity>
              <Text style={styles.seeAllText}>See All</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.activityList}>
            {[
              {
                icon: 'checkmark.circle.fill',
                color: '#10B981',
                title: 'Scan Completed',
                description: 'Vehicle RUH-7845 - All tires verified',
                time: '5 min ago',
              },
              {
                icon: 'exclamationmark.triangle.fill',
                color: '#F59E0B',
                title: 'Exception Detected',
                description: 'Vehicle JED-3421 - 1 missing tire',
                time: '23 min ago',
              },
              {
                icon: 'wrench.fill',
                color: '#8B5CF6',
                title: 'Work Order Completed',
                description: 'WO-2891 - Tire rotation on DAM-5632',
                time: '1 hour ago',
              },
              {
                icon: 'lock.fill',
                color: '#EF4444',
                title: 'Vehicle Locked',
                description: 'RUH-9823 - High confidence theft alert',
                time: '2 hours ago',
              },
            ].map((activity, index) => (
              <TouchableOpacity
                key={index}
                style={styles.activityItem}
                activeOpacity={0.7}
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
    zIndex: 1,
  },
  badgeText: {
    color: '#fff',
    fontSize: 12,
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
  },
  kpiValue: {
    fontSize: 32,
    fontWeight: '700',
    color: '#fff',
    marginTop: 12,
    marginBottom: 4,
  },
  kpiLabel: {
    fontSize: 14,
    color: '#fff',
    opacity: 0.9,
    marginBottom: 8,
  },
  kpiChange: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  kpiChangeText: {
    fontSize: 12,
    color: '#fff',
    opacity: 0.8,
    marginLeft: 4,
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
  seeAllText: {
    fontSize: 14,
    color: '#6366F1',
    fontWeight: '600',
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
});
