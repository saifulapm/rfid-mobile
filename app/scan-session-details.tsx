import { IconSymbol } from "@/components/ui/icon-symbol";
import { scanService, ScanSessionDetail } from "@/services/scan.service";
import { router, useLocalSearchParams, Stack } from "expo-router";
import React, { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

interface Exception {
  exception_id: number;
  exception_type: string;
  position_code: string;
  expected_epc?: string;
  actual_epc?: string;
  confidence_level: string;
  confidence_score: number;
  alert_status: string;
}

interface Alert {
  notification_id: number;
  severity: string;
  title: string;
  message: string;
  status: string;
  created_at: string;
}

export default function ScanSessionDetailsScreen() {
  const { session_id } = useLocalSearchParams<{ session_id: string }>();
  const [session, setSession] = useState<ScanSessionDetail | null>(null);
  const [exceptions, setExceptions] = useState<Exception[]>([]);
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    if (session_id) {
      loadSessionData();
    }
  }, [session_id]);

  const loadSessionData = async () => {
    try {
      const [sessionData, exceptionsData, alertsData] = await Promise.all([
        scanService.getScanSession(session_id),
        scanService.getExceptions(session_id),
        scanService.getAlerts(session_id),
      ]);

      setSession(sessionData);
      setExceptions(exceptionsData.exceptions || []);
      setAlerts(alertsData.alerts || []);
    } catch (error: any) {
      console.error("Error loading scan session data:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await loadSessionData();
    setRefreshing(false);
  }, [session_id]);

  const getSuccessRateColor = (rate: number): string => {
    if (rate >= 95) return "#34C759";
    if (rate >= 80) return "#FF9500";
    return "#FF3B30";
  };

  const getConfidenceColor = (level: string): string => {
    switch (level.toLowerCase()) {
      case "high":
        return "#34C759";
      case "medium":
        return "#FF9500";
      case "low":
        return "#FF3B30";
      default:
        return "#999";
    }
  };

  const getSeverityColor = (severity: string): string => {
    switch (severity.toLowerCase()) {
      case "critical":
        return "#DC2626";
      case "high":
        return "#FF3B30";
      case "medium":
        return "#FF9500";
      case "low":
        return "#34C759";
      case "info":
        return "#007AFF";
      default:
        return "#999";
    }
  };

  const getExceptionTypeIcon = (type: string): string => {
    switch (type.toLowerCase()) {
      case "missing_tire":
        return "exclamationmark.triangle.fill";
      case "extra_tire":
        return "plus.circle.fill";
      case "mismatched_tire":
        return "arrow.triangle.2.circlepath";
      case "wrong_position":
        return "arrow.left.arrow.right";
      default:
        return "exclamationmark.circle.fill";
    }
  };

  const formatDateTime = (dateStr: string): string => {
    const date = new Date(dateStr);
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const month = months[date.getMonth()];
    const day = date.getDate();
    const year = date.getFullYear();
    let hours = date.getHours();
    const minutes = date.getMinutes();
    const ampm = hours >= 12 ? 'PM' : 'AM';
    hours = hours % 12;
    hours = hours ? hours : 12;
    const minutesStr = minutes < 10 ? '0' + minutes : minutes;
    return `${month} ${day}, ${year} at ${hours}:${minutesStr} ${ampm}`;
  };

  const formatDuration = (seconds?: number): string => {
    if (!seconds) return "N/A";
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}m ${secs}s`;
  };

  if (isLoading) {
    return (
      <>
        <Stack.Screen options={{ headerShown: false }} />
        <SafeAreaView style={styles.container} edges={["top"]}>
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color="#6366F1" />
            <Text style={styles.loadingText}>Loading scan session...</Text>
          </View>
        </SafeAreaView>
      </>
    );
  }

  if (!session) {
    return (
      <>
        <Stack.Screen options={{ headerShown: false }} />
        <SafeAreaView style={styles.container} edges={["top"]}>
          <View style={styles.errorContainer}>
            <IconSymbol name="exclamationmark.triangle" size={48} color="#FF3B30" />
            <Text style={styles.errorText}>Scan session not found</Text>
            <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
              <Text style={styles.backButtonText}>Go Back</Text>
            </TouchableOpacity>
          </View>
        </SafeAreaView>
      </>
    );
  }

  const successRate = session.read_success_rate || 0;

  return (
    <>
      <Stack.Screen options={{ headerShown: false }} />
      <SafeAreaView style={styles.container} edges={["top"]}>
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity style={styles.headerBack} onPress={() => router.back()}>
            <IconSymbol name="chevron.left" size={24} color="#007AFF" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Scan Session</Text>
          <View style={{ width: 44 }} />
        </View>

        <ScrollView
          showsVerticalScrollIndicator={false}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
          contentContainerStyle={styles.scrollContent}
        >
          {/* Session Info Card */}
          <View style={styles.card}>
            <View style={styles.sessionIdContainer}>
              <Text style={styles.sessionId}>{session.session_id}</Text>
            </View>

            <View style={styles.infoGrid}>
              <View style={styles.infoRow}>
                <View style={[styles.iconContainer, { backgroundColor: '#E3F2FD' }]}>
                  <IconSymbol name="car.fill" size={18} color="#007AFF" />
                </View>
                <View style={styles.infoContent}>
                  <Text style={styles.infoLabel}>Vehicle</Text>
                  <Text style={styles.infoValue}>{session.vehicle.license_plate}</Text>
                </View>
              </View>

              <View style={styles.infoRow}>
                <View style={[styles.iconContainer, { backgroundColor: '#FFF3E0' }]}>
                  <IconSymbol name="building.2.fill" size={18} color="#FF9500" />
                </View>
                <View style={styles.infoContent}>
                  <Text style={styles.infoLabel}>Depot</Text>
                  <Text style={styles.infoValue}>{session.depot.depot_name}</Text>
                </View>
              </View>

              <View style={styles.infoRow}>
                <View style={[styles.iconContainer, { backgroundColor: '#F3E5F5' }]}>
                  <IconSymbol name="tag.fill" size={18} color="#9C27B0" />
                </View>
                <View style={styles.infoContent}>
                  <Text style={styles.infoLabel}>Scan Type</Text>
                  <Text style={styles.infoValue}>
                    {session.scan_type.charAt(0).toUpperCase() + session.scan_type.slice(1)}
                  </Text>
                </View>
              </View>

              <View style={styles.infoRow}>
                <View style={[styles.iconContainer, { backgroundColor: '#E8F5E9' }]}>
                  <IconSymbol name="clock.fill" size={18} color="#34C759" />
                </View>
                <View style={styles.infoContent}>
                  <Text style={styles.infoLabel}>Started</Text>
                  <Text style={styles.infoValue}>{formatDateTime(session.start_time)}</Text>
                </View>
              </View>

              {session.end_time && (
                <View style={styles.infoRow}>
                  <View style={[styles.iconContainer, { backgroundColor: '#FFF9C4' }]}>
                    <IconSymbol name="checkmark.circle.fill" size={18} color="#FBC02D" />
                  </View>
                  <View style={styles.infoContent}>
                    <Text style={styles.infoLabel}>Completed</Text>
                    <Text style={styles.infoValue}>{formatDateTime(session.end_time)}</Text>
                  </View>
                </View>
              )}

              {session.scan_duration_seconds && (
                <View style={styles.infoRow}>
                  <View style={[styles.iconContainer, { backgroundColor: '#E1F5FE' }]}>
                    <IconSymbol name="timer" size={18} color="#00BCD4" />
                  </View>
                  <View style={styles.infoContent}>
                    <Text style={styles.infoLabel}>Duration</Text>
                    <Text style={styles.infoValue}>{formatDuration(session.scan_duration_seconds)}</Text>
                  </View>
                </View>
              )}

              <View style={styles.infoRow}>
                <View style={[styles.iconContainer, {
                  backgroundColor: session.sync_status === 'synced' ? '#E8F5E9' : '#FFF3E0'
                }]}>
                  <IconSymbol
                    name={session.sync_status === 'synced' ? "checkmark.seal.fill" : "arrow.triangle.2.circlepath"}
                    size={18}
                    color={session.sync_status === 'synced' ? '#34C759' : '#FF9500'}
                  />
                </View>
                <View style={styles.infoContent}>
                  <Text style={styles.infoLabel}>Sync Status</Text>
                  <Text style={[styles.infoValue, {
                    color: session.sync_status === 'synced' ? '#34C759' : '#FF9500',
                    textTransform: 'capitalize'
                  }]}>
                    {session.sync_status || 'pending'}
                  </Text>
                </View>
              </View>

              {session.sync_time && (
                <View style={styles.infoRow}>
                  <View style={[styles.iconContainer, { backgroundColor: '#E8F5E9' }]}>
                    <IconSymbol name="clock.badge.checkmark" size={18} color="#34C759" />
                  </View>
                  <View style={styles.infoContent}>
                    <Text style={styles.infoLabel}>Synced At</Text>
                    <Text style={styles.infoValue}>{formatDateTime(session.sync_time)}</Text>
                  </View>
                </View>
              )}
            </View>
          </View>

          {/* Metrics Card */}
          <View style={styles.card}>
            <View style={styles.sectionHeader}>
              <IconSymbol name="chart.bar.fill" size={20} color="#6366F1" />
              <Text style={styles.sectionTitle}>Scan Metrics</Text>
            </View>

            <View style={styles.metricsGrid}>
              <View style={styles.metricBox}>
                <Text style={styles.metricValue}>{session.expected_tire_count}</Text>
                <Text style={styles.metricLabel}>Expected</Text>
              </View>
              <View style={styles.metricBox}>
                <Text style={styles.metricValue}>{session.actual_read_count}</Text>
                <Text style={styles.metricLabel}>Read</Text>
              </View>
              <View style={styles.metricBox}>
                <Text style={[styles.metricValue, { color: getSuccessRateColor(successRate) }]}>
                  {successRate.toFixed(0)}%
                </Text>
                <Text style={styles.metricLabel}>Success</Text>
              </View>
            </View>

            <View style={styles.countersRow}>
              <View style={styles.counterItem}>
                <IconSymbol name="doc.text.fill" size={16} color="#007AFF" />
                <Text style={styles.counterText}>{session.tag_reads_count} Tag Reads</Text>
              </View>
              <View style={styles.counterItem}>
                <IconSymbol name="exclamationmark.triangle.fill" size={16} color="#FF9500" />
                <Text style={styles.counterText}>{exceptions.length} Exceptions</Text>
              </View>
              <View style={styles.counterItem}>
                <IconSymbol name="bell.fill" size={16} color="#FF3B30" />
                <Text style={styles.counterText}>{alerts.length} Alerts</Text>
              </View>
            </View>
          </View>

          {/* Exceptions Card */}
          {exceptions.length > 0 && (
            <View style={styles.card}>
              <View style={styles.sectionHeader}>
                <IconSymbol name="exclamationmark.triangle.fill" size={20} color="#FF9500" />
                <Text style={styles.sectionTitle}>Exceptions ({exceptions.length})</Text>
              </View>

              {exceptions.map((exception) => (
                <View key={exception.exception_id} style={styles.exceptionItem}>
                  <View style={styles.exceptionHeader}>
                    <View style={styles.exceptionLeft}>
                      <IconSymbol
                        name={getExceptionTypeIcon(exception.exception_type)}
                        size={20}
                        color="#FF3B30"
                      />
                      <View style={styles.exceptionInfo}>
                        <Text style={styles.exceptionType}>
                          {exception.exception_type.replace(/_/g, ' ').toUpperCase()}
                        </Text>
                        <Text style={styles.exceptionPosition}>Position: {exception.position_code}</Text>
                      </View>
                    </View>
                    <View
                      style={[
                        styles.confidenceBadge,
                        { backgroundColor: getConfidenceColor(exception.confidence_level) + '20' }
                      ]}
                    >
                      <Text style={[styles.confidenceText, { color: getConfidenceColor(exception.confidence_level) }]}>
                        {exception.confidence_level}
                      </Text>
                    </View>
                  </View>
                  {exception.expected_epc && (
                    <Text style={styles.exceptionDetail}>Expected: {exception.expected_epc}</Text>
                  )}
                  {exception.actual_epc && (
                    <Text style={styles.exceptionDetail}>Actual: {exception.actual_epc}</Text>
                  )}
                </View>
              ))}
            </View>
          )}

          {/* Alerts Card */}
          {alerts.length > 0 && (
            <View style={styles.card}>
              <View style={styles.sectionHeader}>
                <IconSymbol name="bell.fill" size={20} color="#FF3B30" />
                <Text style={styles.sectionTitle}>Alerts ({alerts.length})</Text>
              </View>

              {alerts.map((alert) => (
                <View key={alert.notification_id} style={styles.alertItem}>
                  <View style={styles.alertHeader}>
                    <View
                      style={[
                        styles.severityBadge,
                        { backgroundColor: getSeverityColor(alert.severity) }
                      ]}
                    >
                      <Text style={styles.severityText}>
                        {alert.severity.toUpperCase()}
                      </Text>
                    </View>
                    <Text style={styles.alertDate}>{formatDateTime(alert.created_at)}</Text>
                  </View>
                  <Text style={styles.alertTitle}>{alert.title}</Text>
                  <Text style={styles.alertMessage}>{alert.message}</Text>
                </View>
              ))}
            </View>
          )}

          {/* Quick Actions */}
          <View style={styles.actionsCard}>
            <TouchableOpacity
              style={styles.actionButton}
              onPress={() => router.push(`/vehicle-details?vehicle_id=${session.vehicle.vehicle_id}`)}
              activeOpacity={0.7}
            >
              <IconSymbol name="car.fill" size={20} color="#007AFF" />
              <Text style={styles.actionButtonText}>View Vehicle</Text>
              <IconSymbol name="chevron.right" size={16} color="#999" />
            </TouchableOpacity>
          </View>
        </ScrollView>
      </SafeAreaView>
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#f8f9fa",
  },
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  loadingText: {
    marginTop: 12,
    fontSize: 14,
    color: "#666",
  },
  errorContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
  },
  errorText: {
    fontSize: 18,
    fontWeight: "600",
    color: "#1a1a1a",
    marginTop: 16,
    marginBottom: 24,
  },
  backButton: {
    paddingHorizontal: 24,
    paddingVertical: 12,
    backgroundColor: "#6366F1",
    borderRadius: 10,
  },
  backButtonText: {
    fontSize: 14,
    fontWeight: "600",
    color: "#fff",
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: "#fff",
    borderBottomWidth: 1,
    borderBottomColor: "#f0f0f0",
  },
  headerBack: {
    padding: 4,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: "#1a1a1a",
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 40,
  },
  card: {
    backgroundColor: "#fff",
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
  },
  sessionIdContainer: {
    backgroundColor: "#6366F1",
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 8,
    marginBottom: 16,
    alignSelf: "flex-start",
  },
  sessionId: {
    fontSize: 14,
    fontWeight: "700",
    color: "#fff",
    letterSpacing: 0.5,
  },
  infoGrid: {
    gap: 14,
  },
  infoRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  iconContainer: {
    width: 36,
    height: 36,
    borderRadius: 10,
    justifyContent: "center",
    alignItems: "center",
  },
  infoContent: {
    flex: 1,
  },
  infoLabel: {
    fontSize: 12,
    color: "#999",
    marginBottom: 2,
  },
  infoValue: {
    fontSize: 14,
    fontWeight: "600",
    color: "#1a1a1a",
  },
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: "700",
    color: "#1a1a1a",
  },
  metricsGrid: {
    flexDirection: "row",
    justifyContent: "space-around",
    paddingVertical: 16,
    backgroundColor: "#f8f9fa",
    borderRadius: 10,
    marginBottom: 16,
  },
  metricBox: {
    alignItems: "center",
  },
  metricValue: {
    fontSize: 32,
    fontWeight: "700",
    color: "#6366F1",
    marginBottom: 4,
  },
  metricLabel: {
    fontSize: 13,
    color: "#666",
  },
  countersRow: {
    flexDirection: "row",
    justifyContent: "space-around",
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: "#e0e0e0",
  },
  counterItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  counterText: {
    fontSize: 13,
    color: "#666",
    fontWeight: "500",
  },
  exceptionItem: {
    backgroundColor: "#FFF5F5",
    borderRadius: 10,
    padding: 12,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: "#FFE4E4",
  },
  exceptionHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 8,
  },
  exceptionLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    flex: 1,
  },
  exceptionInfo: {
    flex: 1,
  },
  exceptionType: {
    fontSize: 13,
    fontWeight: "700",
    color: "#1a1a1a",
    marginBottom: 2,
  },
  exceptionPosition: {
    fontSize: 12,
    color: "#666",
  },
  confidenceBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 6,
  },
  confidenceText: {
    fontSize: 11,
    fontWeight: "700",
  },
  exceptionDetail: {
    fontSize: 12,
    color: "#666",
    fontFamily: "monospace",
    marginTop: 2,
  },
  alertItem: {
    backgroundColor: "#f8f9fa",
    borderRadius: 10,
    padding: 12,
    marginBottom: 10,
  },
  alertHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 8,
  },
  severityBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 6,
  },
  severityText: {
    fontSize: 10,
    fontWeight: "700",
    color: "#fff",
  },
  alertDate: {
    fontSize: 11,
    color: "#999",
  },
  alertTitle: {
    fontSize: 14,
    fontWeight: "700",
    color: "#1a1a1a",
    marginBottom: 4,
  },
  alertMessage: {
    fontSize: 13,
    color: "#666",
    lineHeight: 18,
  },
  actionsCard: {
    backgroundColor: "#fff",
    borderRadius: 12,
    padding: 12,
    marginBottom: 16,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
  },
  actionButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingVertical: 12,
    paddingHorizontal: 12,
  },
  actionButtonText: {
    flex: 1,
    fontSize: 15,
    fontWeight: "600",
    color: "#1a1a1a",
  },
});
