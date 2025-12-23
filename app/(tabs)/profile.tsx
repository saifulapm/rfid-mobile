import { IconSymbol } from "@/components/ui/icon-symbol";
import { useAuth } from "@/contexts/AuthContext";
import { dashboardService, UserStats } from "@/services/dashboard.service";
import React, { useEffect, useState, useCallback } from "react";
import {
  Alert,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  RefreshControl,
  ActivityIndicator,
} from "react-native";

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
      console.error('Error loading user stats:', error);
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
              console.error('Logout error:', error);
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
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#6366F1" />
          <Text style={styles.loadingText}>Loading profile...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor="#6366F1"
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
              {userStats.exceptions_found > 0 && (
                <View style={styles.statChange}>
                  <Text style={[styles.statChangeText, { color: '#FF9500' }]}>
                    {userStats.exceptions_found} exceptions
                  </Text>
                </View>
              )}
            </View>
          </View>
        )}

        {/* Quick Actions */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Account</Text>
          <View style={styles.menuContainer}>
            <TouchableOpacity style={styles.menuItem}>
              <View style={styles.menuIconContainer}>
                <IconSymbol name="person.circle.fill" size={24} color="#007AFF" />
              </View>
              <View style={styles.menuContent}>
                <Text style={styles.menuLabel}>Edit Profile</Text>
                <Text style={styles.menuDescription}>Update your information</Text>
              </View>
              <IconSymbol name="chevron.right" size={20} color="#999" />
            </TouchableOpacity>

            <TouchableOpacity style={styles.menuItem}>
              <View style={styles.menuIconContainer}>
                <IconSymbol name="lock.fill" size={24} color="#5856D6" />
              </View>
              <View style={styles.menuContent}>
                <Text style={styles.menuLabel}>Change Password</Text>
                <Text style={styles.menuDescription}>Update security settings</Text>
              </View>
              <IconSymbol name="chevron.right" size={20} color="#999" />
            </TouchableOpacity>

            <TouchableOpacity style={styles.menuItem}>
              <View style={styles.menuIconContainer}>
                <IconSymbol name="bell.fill" size={24} color="#FF9500" />
              </View>
              <View style={styles.menuContent}>
                <Text style={styles.menuLabel}>Notifications</Text>
                <Text style={styles.menuDescription}>Manage alert preferences</Text>
              </View>
              <View style={styles.switchContainer}>
                <View style={styles.switchOn}>
                  <View style={styles.switchThumb} />
                </View>
              </View>
            </TouchableOpacity>
          </View>
        </View>

        {/* App Settings */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>App Settings</Text>
          <View style={styles.menuContainer}>
            <TouchableOpacity style={styles.menuItem}>
              <View style={styles.menuIconContainer}>
                <IconSymbol name="antenna.radiowaves.left.and.right" size={24} color="#34C759" />
              </View>
              <View style={styles.menuContent}>
                <Text style={styles.menuLabel}>RFID Scanner Settings</Text>
                <Text style={styles.menuDescription}>Configure scanner options</Text>
              </View>
              <IconSymbol name="chevron.right" size={20} color="#999" />
            </TouchableOpacity>

            <TouchableOpacity style={styles.menuItem}>
              <View style={styles.menuIconContainer}>
                <IconSymbol name="icloud.fill" size={24} color="#007AFF" />
              </View>
              <View style={styles.menuContent}>
                <Text style={styles.menuLabel}>Offline Mode</Text>
                <Text style={styles.menuDescription}>Sync when connected</Text>
              </View>
              <View style={styles.switchContainer}>
                <View style={styles.switchOn}>
                  <View style={styles.switchThumb} />
                </View>
              </View>
            </TouchableOpacity>

            <TouchableOpacity style={styles.menuItem}>
              <View style={styles.menuIconContainer}>
                <IconSymbol name="paintbrush.fill" size={24} color="#FF2D55" />
              </View>
              <View style={styles.menuContent}>
                <Text style={styles.menuLabel}>Theme</Text>
                <Text style={styles.menuDescription}>Light mode</Text>
              </View>
              <IconSymbol name="chevron.right" size={20} color="#999" />
            </TouchableOpacity>
          </View>
        </View>

        {/* Support */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Support</Text>
          <View style={styles.menuContainer}>
            <TouchableOpacity style={styles.menuItem}>
              <View style={styles.menuIconContainer}>
                <IconSymbol name="questionmark.circle.fill" size={24} color="#5856D6" />
              </View>
              <View style={styles.menuContent}>
                <Text style={styles.menuLabel}>Help Center</Text>
                <Text style={styles.menuDescription}>FAQs and guides</Text>
              </View>
              <IconSymbol name="chevron.right" size={20} color="#999" />
            </TouchableOpacity>

            <TouchableOpacity style={styles.menuItem}>
              <View style={styles.menuIconContainer}>
                <IconSymbol name="info.circle.fill" size={24} color="#007AFF" />
              </View>
              <View style={styles.menuContent}>
                <Text style={styles.menuLabel}>About</Text>
                <Text style={styles.menuDescription}>Version 1.0.0</Text>
              </View>
              <IconSymbol name="chevron.right" size={20} color="#999" />
            </TouchableOpacity>

            <TouchableOpacity style={styles.menuItem}>
              <View style={styles.menuIconContainer}>
                <IconSymbol name="doc.text.fill" size={24} color="#999" />
              </View>
              <View style={styles.menuContent}>
                <Text style={styles.menuLabel}>Terms & Privacy</Text>
                <Text style={styles.menuDescription}>Legal information</Text>
              </View>
              <IconSymbol name="chevron.right" size={20} color="#999" />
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
            <IconSymbol name="arrow.right.square.fill" size={24} color="#FF3B30" />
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
    backgroundColor: "#f8f9fa",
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
    alignItems: "center",
    padding: 32,
    paddingTop: 20,
  },
  avatarContainer: {
    position: "relative",
    marginBottom: 16,
  },
  avatar: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: "#6366F1",
    justifyContent: "center",
    alignItems: "center",
    shadowColor: "#6366F1",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 12,
    elevation: 8,
  },
  avatarText: {
    fontSize: 36,
    fontWeight: "700",
    color: "#fff",
  },
  statusDot: {
    position: "absolute",
    bottom: 5,
    right: 5,
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: "#34C759",
    borderWidth: 3,
    borderColor: "#f8f9fa",
  },
  userName: {
    fontSize: 28,
    fontWeight: "700",
    color: "#1a1a1a",
    marginBottom: 4,
  },
  userRole: {
    fontSize: 16,
    color: "#6366F1",
    fontWeight: "600",
    marginBottom: 4,
  },
  userDepot: {
    fontSize: 14,
    color: "#666",
  },
  statsContainer: {
    flexDirection: "row",
    paddingHorizontal: 20,
    gap: 12,
    marginBottom: 24,
  },
  statCard: {
    flex: 1,
    backgroundColor: "#fff",
    padding: 16,
    borderRadius: 12,
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 2,
    minHeight: 110,
  },
  statValue: {
    fontSize: 24,
    fontWeight: "700",
    color: "#6366F1",
    marginBottom: 4,
  },
  statLabel: {
    fontSize: 11,
    color: "#666",
    textAlign: "center",
    marginBottom: 8,
    lineHeight: 14,
  },
  statChange: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  statChangeText: {
    fontSize: 10,
    color: "#10B981",
    fontWeight: "600",
  },
  section: {
    paddingHorizontal: 20,
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: "700",
    color: "#1a1a1a",
    marginBottom: 12,
  },
  menuContainer: {
    backgroundColor: "#fff",
    borderRadius: 12,
    overflow: "hidden",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 2,
  },
  menuItem: {
    flexDirection: "row",
    alignItems: "center",
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: "#f0f0f0",
  },
  menuIconContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "#f8f9fa",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 12,
  },
  menuContent: {
    flex: 1,
  },
  menuLabel: {
    fontSize: 16,
    fontWeight: "600",
    color: "#1a1a1a",
    marginBottom: 2,
  },
  menuDescription: {
    fontSize: 13,
    color: "#666",
  },
  switchContainer: {
    marginLeft: 8,
  },
  switchOn: {
    width: 51,
    height: 31,
    borderRadius: 15.5,
    backgroundColor: "#34C759",
    justifyContent: "center",
    paddingHorizontal: 2,
  },
  switchThumb: {
    width: 27,
    height: 27,
    borderRadius: 13.5,
    backgroundColor: "#fff",
    alignSelf: "flex-end",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 2,
    elevation: 2,
  },
  logoutButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#fff",
    padding: 16,
    borderRadius: 12,
    gap: 12,
    borderWidth: 2,
    borderColor: "#FF3B30",
  },
  logoutButtonText: {
    fontSize: 18,
    fontWeight: "600",
    color: "#FF3B30",
  },
  footer: {
    alignItems: "center",
    paddingVertical: 32,
  },
  footerText: {
    fontSize: 14,
    color: "#999",
    marginBottom: 4,
  },
  footerVersion: {
    fontSize: 12,
    color: "#ccc",
    marginBottom: 4,
  },
  footerCopyright: {
    fontSize: 12,
    color: "#ccc",
  },
});
