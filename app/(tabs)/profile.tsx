import React, { useEffect, useState, useCallback } from "react";
import {
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  RefreshControl,
} from "react-native";
import { SafeAreaView } from 'react-native-safe-area-context';
import { IconSymbol, Card, ListSkeleton } from "@/components/ui";
import { useAuth } from "@/contexts/AuthContext";
import { dashboardService, UserStats } from "@/services/dashboard.service";
import { router } from "expo-router";
import { COLORS, SPACING, TYPOGRAPHY, BORDER_RADIUS, SHADOWS } from '@/constants/design-system';
import { logger } from '@/utils/logger';

export default function ProfileScreen() {
  const { user, logout, isAuthenticated } = useAuth();
  const [userStats, setUserStats] = useState<UserStats | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    if (isAuthenticated) {
      loadUserStats();
    }
  }, [isAuthenticated]);

  const loadUserStats = async () => {
    try {
      const stats = await dashboardService.getUserStats();
      setUserStats(stats);
    } catch (error) {
      logger.error('Error loading user stats', error);
    } finally {
      setIsLoading(false);
    }
  };

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await loadUserStats();
    setRefreshing(false);
  }, []);

  const handleLogout = () => {
    Alert.alert(
      "Logout",
      "Are you sure you want to logout?",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Logout",
          style: "destructive",
          onPress: async () => {
            try {
              await logout();
            } catch (error) {
              logger.error('Logout error', error);
            }
          },
        },
      ],
    );
  };

  // Generate avatar initials from user name
  const getAvatarInitials = () => {
    if (!user?.name) return '?';
    const names = user.name.split(' ');
    if (names.length >= 2) {
      return `${names[0][0]}${names[1][0]}`.toUpperCase();
    }
    return user.name.substring(0, 2).toUpperCase();
  };

  if (isLoading) {
    return (
      <SafeAreaView style={styles.container} edges={['top']}>
        <View style={styles.header}>
          <Text style={styles.userName}>Profile</Text>
        </View>
        <ListSkeleton count={4} />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={COLORS.primary[500]}
          />
        }
      >
        {/* Header */}
        <View style={styles.header}>
          <View style={styles.avatarContainer}>
            <View style={styles.avatar}>
              <Text style={styles.avatarText}>{getAvatarInitials()}</Text>
            </View>
            <View style={styles.statusDot} />
          </View>
          <Text style={styles.userName}>{user?.name || 'User'}</Text>
          {user?.certification_level && (
            <Text style={styles.userRole}>{user.certification_level}</Text>
          )}
          {user?.email && (
            <Text style={styles.userDepot}>{user.email}</Text>
          )}
        </View>

        {/* Stats Cards */}
        {userStats && (
          <View style={styles.statsContainer}>
            <View style={styles.statCard}>
              <Text style={styles.statValue}>{userStats.scans_completed}</Text>
              <Text style={styles.statLabel}>Scans Completed</Text>
            </View>
            <View style={styles.statCard}>
              <Text style={styles.statValue}>{userStats.success_rate}%</Text>
              <Text style={styles.statLabel}>Success Rate</Text>
            </View>
            <View style={styles.statCard}>
              <Text style={styles.statValue}>{userStats.work_orders_completed}</Text>
              <Text style={styles.statLabel}>Work Orders</Text>
            </View>
          </View>
        )}

        {/* Activity Section */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Activity</Text>
          <View style={styles.menuContainer}>
            <TouchableOpacity style={styles.menuItem} onPress={() => router.push('/scan-sessions')}>
              <View style={styles.menuIconContainer}>
                <IconSymbol name="wave.3.right" size={24} color={COLORS.warning.main} />
              </View>
              <View style={styles.menuContent}>
                <Text style={styles.menuLabel}>My Scan Sessions</Text>
                <Text style={styles.menuDescription}>View scan history and reports</Text>
              </View>
              <IconSymbol name="chevron.right" size={20} color={COLORS.text.tertiary} />
            </TouchableOpacity>

            <TouchableOpacity style={styles.menuItem} onPress={() => router.push('/notifications')}>
              <View style={styles.menuIconContainer}>
                <IconSymbol name="bell.fill" size={24} color={COLORS.error.main} />
              </View>
              <View style={styles.menuContent}>
                <Text style={styles.menuLabel}>Notifications</Text>
                <Text style={styles.menuDescription}>Alerts and updates</Text>
              </View>
              <IconSymbol name="chevron.right" size={20} color={COLORS.text.tertiary} />
            </TouchableOpacity>
          </View>
        </View>

        {/* Quick Actions */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Account</Text>
          <View style={styles.menuContainer}>
            <TouchableOpacity style={styles.menuItem} onPress={() => router.push('/edit-profile')}>
              <View style={styles.menuIconContainer}>
                <IconSymbol name="person.circle.fill" size={24} color={COLORS.primary[500]} />
              </View>
              <View style={styles.menuContent}>
                <Text style={styles.menuLabel}>Edit Profile</Text>
                <Text style={styles.menuDescription}>Update your information</Text>
              </View>
              <IconSymbol name="chevron.right" size={20} color={COLORS.text.tertiary} />
            </TouchableOpacity>

            <TouchableOpacity style={styles.menuItem} onPress={() => router.push('/change-password')}>
              <View style={styles.menuIconContainer}>
                <IconSymbol name="lock.fill" size={24} color={COLORS.severity.medium} />
              </View>
              <View style={styles.menuContent}>
                <Text style={styles.menuLabel}>Change Password</Text>
                <Text style={styles.menuDescription}>Update security settings</Text>
              </View>
              <IconSymbol name="chevron.right" size={20} color={COLORS.text.tertiary} />
            </TouchableOpacity>
          </View>
        </View>

        {/* App Settings */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>App Settings</Text>
          <View style={styles.menuContainer}>
            <TouchableOpacity style={styles.menuItem} onPress={() => router.push('/rfid-settings')}>
              <View style={styles.menuIconContainer}>
                <IconSymbol name="antenna.radiowaves.left.and.right" size={24} color={COLORS.success.main} />
              </View>
              <View style={styles.menuContent}>
                <Text style={styles.menuLabel}>RFID Scanner Settings</Text>
                <Text style={styles.menuDescription}>Configure scanner options</Text>
              </View>
              <IconSymbol name="chevron.right" size={20} color={COLORS.text.tertiary} />
            </TouchableOpacity>
          </View>
        </View>

        {/* Support */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Support</Text>
          <View style={styles.menuContainer}>
            <TouchableOpacity style={styles.menuItem} onPress={() => router.push('/help-center')}>
              <View style={styles.menuIconContainer}>
                <IconSymbol name="questionmark.circle.fill" size={24} color={COLORS.severity.medium} />
              </View>
              <View style={styles.menuContent}>
                <Text style={styles.menuLabel}>Help Center</Text>
                <Text style={styles.menuDescription}>FAQs and guides</Text>
              </View>
              <IconSymbol name="chevron.right" size={20} color={COLORS.text.tertiary} />
            </TouchableOpacity>

            <TouchableOpacity style={styles.menuItem} onPress={() => router.push('/terms-privacy')}>
              <View style={styles.menuIconContainer}>
                <IconSymbol name="doc.text.fill" size={24} color={COLORS.text.tertiary} />
              </View>
              <View style={styles.menuContent}>
                <Text style={styles.menuLabel}>Terms & Privacy</Text>
                <Text style={styles.menuDescription}>Legal information</Text>
              </View>
              <IconSymbol name="chevron.right" size={20} color={COLORS.text.tertiary} />
            </TouchableOpacity>
          </View>
        </View>

        {/* Logout Button */}
        <View style={styles.section}>
          <TouchableOpacity
            style={styles.logoutButton}
            onPress={handleLogout}
            activeOpacity={0.8}
          >
            <IconSymbol name="arrow.right.square.fill" size={24} color={COLORS.error.main} />
            <Text style={styles.logoutButtonText}>Logout</Text>
          </TouchableOpacity>
        </View>

        {/* App Info */}
        <View style={styles.footer}>
          <Text style={styles.footerText}>RFID Tire Management</Text>
          <Text style={styles.footerVersion}>Version 1.0.0 (Build 1)</Text>
          <Text style={styles.footerCopyright}>© 2025 All Rights Reserved</Text>
        </View>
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
    alignItems: "center",
    padding: SPACING.xxxl,
    paddingTop: SPACING.xl,
  },
  avatarContainer: {
    position: "relative",
    marginBottom: SPACING.lg,
  },
  avatar: {
    width: 100,
    height: 100,
    borderRadius: BORDER_RADIUS.full,
    backgroundColor: COLORS.primary[500],
    justifyContent: "center",
    alignItems: "center",
    ...SHADOWS.lg,
  },
  avatarText: {
    fontSize: TYPOGRAPHY.fontSize.xxxl + 4,
    fontWeight: TYPOGRAPHY.fontWeight.bold,
    color: COLORS.surface,
  },
  statusDot: {
    position: "absolute",
    bottom: 5,
    right: 5,
    width: 20,
    height: 20,
    borderRadius: BORDER_RADIUS.full,
    backgroundColor: COLORS.success.main,
    borderWidth: 3,
    borderColor: COLORS.background,
  },
  userName: {
    fontSize: TYPOGRAPHY.fontSize.xxl + 4,
    fontWeight: TYPOGRAPHY.fontWeight.bold,
    color: COLORS.text.primary,
    marginBottom: SPACING.xs,
  },
  userRole: {
    fontSize: TYPOGRAPHY.fontSize.md,
    color: COLORS.primary[500],
    fontWeight: TYPOGRAPHY.fontWeight.semibold,
    marginBottom: SPACING.xs,
  },
  userDepot: {
    fontSize: TYPOGRAPHY.fontSize.md,
    color: COLORS.text.secondary,
  },
  statsContainer: {
    flexDirection: "row",
    paddingHorizontal: SPACING.xl,
    gap: SPACING.md,
    marginBottom: SPACING.xxl,
  },
  statCard: {
    flex: 1,
    backgroundColor: COLORS.surface,
    padding: SPACING.md,
    borderRadius: BORDER_RADIUS.lg,
    alignItems: "center",
    justifyContent: "center",
    ...SHADOWS.sm,
    height: 95,
  },
  statValue: {
    fontSize: TYPOGRAPHY.fontSize.xxl,
    fontWeight: TYPOGRAPHY.fontWeight.bold,
    color: COLORS.primary[500],
    marginBottom: SPACING.xs,
  },
  statLabel: {
    fontSize: TYPOGRAPHY.fontSize.xs,
    color: COLORS.text.secondary,
    textAlign: "center",
    marginBottom: SPACING.sm,
    lineHeight: 14,
  },
  section: {
    paddingHorizontal: SPACING.xl,
    marginBottom: SPACING.xxl,
  },
  sectionTitle: {
    fontSize: TYPOGRAPHY.fontSize.xl,
    fontWeight: TYPOGRAPHY.fontWeight.bold,
    color: COLORS.text.primary,
    marginBottom: SPACING.md,
  },
  menuContainer: {
    backgroundColor: COLORS.surface,
    borderRadius: BORDER_RADIUS.lg,
    overflow: "hidden",
    ...SHADOWS.sm,
  },
  menuItem: {
    flexDirection: "row",
    alignItems: "center",
    padding: SPACING.lg,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  menuIconContainer: {
    width: 40,
    height: 40,
    borderRadius: BORDER_RADIUS.full,
    backgroundColor: COLORS.background,
    justifyContent: "center",
    alignItems: "center",
    marginRight: SPACING.md,
  },
  menuContent: {
    flex: 1,
  },
  menuLabel: {
    fontSize: TYPOGRAPHY.fontSize.md,
    fontWeight: TYPOGRAPHY.fontWeight.semibold,
    color: COLORS.text.primary,
    marginBottom: 2,
  },
  menuDescription: {
    fontSize: TYPOGRAPHY.fontSize.sm,
    color: COLORS.text.secondary,
  },
  logoutButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: COLORS.surface,
    padding: SPACING.lg,
    borderRadius: BORDER_RADIUS.lg,
    gap: SPACING.md,
    borderWidth: 2,
    borderColor: COLORS.error.main,
  },
  logoutButtonText: {
    fontSize: TYPOGRAPHY.fontSize.lg,
    fontWeight: TYPOGRAPHY.fontWeight.semibold,
    color: COLORS.error.main,
  },
  footer: {
    alignItems: "center",
    paddingVertical: SPACING.xxxl,
  },
  footerText: {
    fontSize: TYPOGRAPHY.fontSize.md,
    color: COLORS.text.tertiary,
    marginBottom: SPACING.xs,
  },
  footerVersion: {
    fontSize: TYPOGRAPHY.fontSize.sm,
    color: COLORS.gray[300],
    marginBottom: SPACING.xs,
  },
  footerCopyright: {
    fontSize: TYPOGRAPHY.fontSize.sm,
    color: COLORS.gray[300],
  },
});
