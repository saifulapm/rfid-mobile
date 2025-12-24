import { IconSymbol } from "@/components/ui/icon-symbol";
import { vehicleService, VehicleDetail, ScanHistory, VehicleWorkOrder } from "@/services/vehicle.service";
import { router, useLocalSearchParams, Stack } from "expo-router";
import React, { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  Platform,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

export default function VehicleDetailsScreen() {
  const { vehicle_id } = useLocalSearchParams<{ vehicle_id: string }>();
  const [vehicle, setVehicle] = useState<VehicleDetail | null>(null);
  const [scanHistory, setScanHistory] = useState<ScanHistory[]>([]);
  const [workOrders, setWorkOrders] = useState<VehicleWorkOrder[]>([]);
  const [lockStatus, setLockStatus] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    if (vehicle_id) {
      loadVehicleData();
    }
  }, [vehicle_id]);

  const loadVehicleData = async () => {
    try {
      const [vehicleData, historyData, workOrdersData, lockData] = await Promise.all([
        vehicleService.getVehicle(vehicle_id),
        vehicleService.getScanHistory(vehicle_id, 5),
        vehicleService.getWorkOrders(vehicle_id),
        vehicleService.getLockStatus(vehicle_id),
      ]);

      setVehicle(vehicleData);
      setScanHistory(historyData.sessions || []);
      setWorkOrders(workOrdersData);
      setLockStatus(lockData);
    } catch (error: any) {
      console.error("Error loading vehicle data:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await loadVehicleData();
    setRefreshing(false);
  }, [vehicle_id]);

  const getStatusColor = (status: string): string => {
    switch (status.toLowerCase()) {
      case "active":
        return "#34C759";
      case "warning":
        return "#FF9500";
      case "locked":
        return "#FF3B30";
      case "maintenance":
        return "#007AFF";
      case "retired":
        return "#999";
      default:
        return "#999";
    }
  };

  const getStatusIcon = (status: string): string => {
    switch (status.toLowerCase()) {
      case "active":
        return "checkmark.circle.fill";
      case "warning":
        return "exclamationmark.triangle.fill";
      case "locked":
        return "lock.fill";
      case "maintenance":
        return "wrench.fill";
      case "retired":
        return "archivebox.fill";
      default:
        return "circle.fill";
    }
  };

  const getPriorityColor = (priority: string): string => {
    switch (priority.toLowerCase()) {
      case "urgent":
        return "#DC2626";
      case "high":
        return "#FF3B30";
      case "medium":
        return "#FF9500";
      case "low":
        return "#34C759";
      default:
        return "#999";
    }
  };

  const formatDate = (dateStr: string): string => {
    const date = new Date(dateStr);
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    return `${months[date.getMonth()]} ${date.getDate()}, ${date.getFullYear()}`;
  };

  if (isLoading) {
    return (
      <>
        <Stack.Screen options={{ headerShown: false }} />
        <SafeAreaView style={styles.container} edges={["top"]}>
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color="#6366F1" />
            <Text style={styles.loadingText}>Loading vehicle details...</Text>
          </View>
        </SafeAreaView>
      </>
    );
  }

  if (!vehicle) {
    return (
      <>
        <Stack.Screen options={{ headerShown: false }} />
        <SafeAreaView style={styles.container} edges={["top"]}>
          <View style={styles.errorContainer}>
            <IconSymbol name="exclamationmark.triangle" size={48} color="#FF3B30" />
            <Text style={styles.errorText}>Vehicle not found</Text>
            <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
              <Text style={styles.backButtonText}>Go Back</Text>
            </TouchableOpacity>
          </View>
        </SafeAreaView>
      </>
    );
  }

  const installedTiresCount = vehicle.current_tires?.length || 0;
  const expectedTiresCount = vehicle.expected_tire_count || 0;
  const missingTiresCount = expectedTiresCount - installedTiresCount;

  return (
    <>
      <Stack.Screen options={{ headerShown: false }} />
      <SafeAreaView style={styles.container} edges={["top"]}>
        {/* Header */}
        <View style={styles.header}>
        <TouchableOpacity style={styles.headerBack} onPress={() => router.back()}>
          <IconSymbol name="chevron.left" size={24} color="#007AFF" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Vehicle Details</Text>
        <View style={{ width: 44 }} />
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        contentContainerStyle={styles.scrollContent}
      >
        {/* Vehicle Info Card */}
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <View style={styles.licensePlateContainer}>
              <Text style={styles.licensePlate}>{vehicle.license_plate}</Text>
            </View>
            <View style={[styles.statusBadge, { backgroundColor: getStatusColor(vehicle.status) + '20' }]}>
              <IconSymbol name={getStatusIcon(vehicle.status)} size={14} color={getStatusColor(vehicle.status)} />
              <Text style={[styles.statusText, { color: getStatusColor(vehicle.status) }]}>
                {vehicle.status.charAt(0).toUpperCase() + vehicle.status.slice(1)}
              </Text>
            </View>
          </View>

          <View style={styles.vehicleInfoGrid}>
            <View style={styles.infoRow}>
              <View style={[styles.iconContainer, { backgroundColor: '#E3F2FD' }]}>
                <IconSymbol name="car.fill" size={18} color="#007AFF" />
              </View>
              <View style={styles.infoContent}>
                <Text style={styles.infoLabel}>Vehicle Type</Text>
                <Text style={styles.infoValue}>{vehicle.vehicle_type}</Text>
              </View>
            </View>

            {(vehicle.make || vehicle.model) && (
              <View style={styles.infoRow}>
                <View style={[styles.iconContainer, { backgroundColor: '#F3E5F5' }]}>
                  <IconSymbol name="tag.fill" size={18} color="#9C27B0" />
                </View>
                <View style={styles.infoContent}>
                  <Text style={styles.infoLabel}>Make & Model</Text>
                  <Text style={styles.infoValue}>
                    {[vehicle.make, vehicle.model, vehicle.year].filter(Boolean).join(' ')}
                  </Text>
                </View>
              </View>
            )}

            <View style={styles.infoRow}>
              <View style={[styles.iconContainer, { backgroundColor: '#FFF3E0' }]}>
                <IconSymbol name="building.2.fill" size={18} color="#FF9500" />
              </View>
              <View style={styles.infoContent}>
                <Text style={styles.infoLabel}>Depot</Text>
                <Text style={styles.infoValue}>{vehicle.depot?.depot_name || 'N/A'}</Text>
              </View>
            </View>

            {vehicle.template && (
              <View style={styles.infoRow}>
                <View style={[styles.iconContainer, { backgroundColor: '#E8F5E9' }]}>
                  <IconSymbol name="doc.text.fill" size={18} color="#34C759" />
                </View>
                <View style={styles.infoContent}>
                  <Text style={styles.infoLabel}>Template</Text>
                  <Text style={styles.infoValue}>{vehicle.template.template_name}</Text>
                </View>
              </View>
            )}
          </View>
        </View>

        {/* Lock Status Warning */}
        {lockStatus?.is_locked && (
          <View style={styles.warningCard}>
            <View style={styles.warningHeader}>
              <IconSymbol name="lock.fill" size={20} color="#FF3B30" />
              <Text style={styles.warningTitle}>Vehicle Locked</Text>
            </View>
            <Text style={styles.warningText}>
              Locked on {formatDate(lockStatus.lock.locked_at)}
            </Text>
            {lockStatus.lock.reason && (
              <Text style={styles.warningReason}>Reason: {lockStatus.lock.reason}</Text>
            )}
          </View>
        )}

        {/* Tire Summary */}
        <View style={styles.card}>
          <View style={styles.sectionHeader}>
            <IconSymbol name="circle.grid.3x3.fill" size={20} color="#6366F1" />
            <Text style={styles.sectionTitle}>Tire Summary</Text>
          </View>

          <View style={styles.tireStatsContainer}>
            <View style={styles.tireStat}>
              <Text style={styles.tireStatNumber}>{installedTiresCount}</Text>
              <Text style={styles.tireStatLabel}>Installed</Text>
            </View>
            <View style={styles.tireStatDivider} />
            <View style={styles.tireStat}>
              <Text style={[styles.tireStatNumber, { color: missingTiresCount > 0 ? '#FF3B30' : '#34C759' }]}>
                {missingTiresCount}
              </Text>
              <Text style={styles.tireStatLabel}>Missing</Text>
            </View>
            <View style={styles.tireStatDivider} />
            <View style={styles.tireStat}>
              <Text style={styles.tireStatNumber}>{expectedTiresCount}</Text>
              <Text style={styles.tireStatLabel}>Expected</Text>
            </View>
          </View>

          {vehicle.current_tires && vehicle.current_tires.length > 0 && (
            <View style={styles.tireListContainer}>
              <Text style={styles.tireListTitle}>Current Tires</Text>
              {vehicle.current_tires.map((tire, index) => (
                <View key={index} style={styles.tireItem}>
                  <View style={styles.tirePosition}>
                    <IconSymbol name="circle.fill" size={8} color="#6366F1" />
                    <Text style={styles.tirePositionText}>{tire.position_code}</Text>
                  </View>
                  <View style={styles.tireDetails}>
                    <Text style={styles.tireSku}>{tire.sku || 'Unknown SKU'}</Text>
                    <Text style={styles.tireEpc}>{tire.epc}</Text>
                  </View>
                </View>
              ))}
            </View>
          )}
        </View>

        {/* Active Work Orders */}
        {workOrders.length > 0 && (
          <View style={styles.card}>
            <View style={styles.sectionHeader}>
              <IconSymbol name="wrench.fill" size={20} color="#FF9500" />
              <Text style={styles.sectionTitle}>Active Work Orders</Text>
            </View>

            {workOrders.map((wo) => (
              <TouchableOpacity
                key={wo.wo_id}
                style={styles.workOrderItem}
                onPress={() => router.push(`/work-order-details?wo_id=${wo.wo_id}`)}
                activeOpacity={0.7}
              >
                <View style={styles.workOrderHeader}>
                  <Text style={styles.workOrderId}>{wo.wo_id}</Text>
                  <View style={[styles.priorityBadge, { backgroundColor: getPriorityColor(wo.priority) + '20' }]}>
                    <Text style={[styles.priorityText, { color: getPriorityColor(wo.priority) }]}>
                      {wo.priority.toUpperCase()}
                    </Text>
                  </View>
                </View>
                <Text style={styles.workOrderType}>{wo.work_type}</Text>
                <Text style={styles.workOrderDesc} numberOfLines={2}>
                  {wo.description}
                </Text>
                {wo.scheduled_date && (
                  <Text style={styles.workOrderDate}>Scheduled: {formatDate(wo.scheduled_date)}</Text>
                )}
              </TouchableOpacity>
            ))}
          </View>
        )}

        {/* Recent Scan History */}
        {scanHistory.length > 0 && (
          <View style={styles.card}>
            <View style={styles.sectionHeader}>
              <IconSymbol name="wave.3.right" size={20} color="#007AFF" />
              <Text style={styles.sectionTitle}>Recent Scans</Text>
            </View>

            {scanHistory.map((session) => {
              const successRate = session.read_success_rate || 0;
              const statusColor = successRate >= 95 ? '#34C759' : successRate >= 80 ? '#FF9500' : '#FF3B30';

              return (
                <TouchableOpacity
                  key={session.session_id}
                  style={styles.scanItem}
                  onPress={() => router.push(`/scan-session-details?session_id=${session.session_id}`)}
                  activeOpacity={0.7}
                >
                  <View style={styles.scanHeader}>
                    <Text style={styles.scanType}>{session.scan_type}</Text>
                    <View style={[styles.scanStatusBadge, { backgroundColor: statusColor + '20' }]}>
                      <Text style={[styles.scanStatusText, { color: statusColor }]}>
                        {successRate.toFixed(0)}%
                      </Text>
                    </View>
                  </View>
                  <Text style={styles.scanDate}>{formatDate(session.start_time)}</Text>
                  <View style={styles.scanStats}>
                    <Text style={styles.scanStat}>
                      Expected: {session.expected_tire_count} | Read: {session.actual_read_count}
                    </Text>
                  </View>
                  <View style={styles.scanChevron}>
                    <IconSymbol name="chevron.right" size={16} color="#999" />
                  </View>
                </TouchableOpacity>
              );
            })}
          </View>
        )}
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
  cardHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 16,
  },
  licensePlateContainer: {
    backgroundColor: "#1a1a1a",
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
  },
  licensePlate: {
    fontSize: 20,
    fontWeight: "700",
    color: "#fff",
    letterSpacing: 2,
  },
  statusBadge: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    gap: 6,
  },
  statusText: {
    fontSize: 13,
    fontWeight: "600",
  },
  vehicleInfoGrid: {
    gap: 16,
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
    fontSize: 15,
    fontWeight: "600",
    color: "#1a1a1a",
  },
  warningCard: {
    backgroundColor: "#FFF5F5",
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: "#FF3B30",
  },
  warningHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: 8,
  },
  warningTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: "#FF3B30",
  },
  warningText: {
    fontSize: 14,
    color: "#666",
    marginBottom: 4,
  },
  warningReason: {
    fontSize: 13,
    color: "#999",
    fontStyle: "italic",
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
  tireStatsContainer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-around",
    paddingVertical: 16,
    backgroundColor: "#f8f9fa",
    borderRadius: 10,
    marginBottom: 16,
  },
  tireStat: {
    alignItems: "center",
    flex: 1,
  },
  tireStatNumber: {
    fontSize: 28,
    fontWeight: "700",
    color: "#6366F1",
    marginBottom: 4,
  },
  tireStatLabel: {
    fontSize: 13,
    color: "#666",
  },
  tireStatDivider: {
    width: 1,
    height: 40,
    backgroundColor: "#e0e0e0",
  },
  tireListContainer: {
    gap: 8,
  },
  tireListTitle: {
    fontSize: 14,
    fontWeight: "600",
    color: "#666",
    marginBottom: 8,
  },
  tireItem: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 12,
    paddingHorizontal: 12,
    backgroundColor: "#f8f9fa",
    borderRadius: 8,
    gap: 12,
  },
  tirePosition: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    minWidth: 60,
  },
  tirePositionText: {
    fontSize: 13,
    fontWeight: "700",
    color: "#6366F1",
  },
  tireDetails: {
    flex: 1,
  },
  tireSku: {
    fontSize: 14,
    fontWeight: "600",
    color: "#1a1a1a",
    marginBottom: 2,
  },
  tireEpc: {
    fontSize: 12,
    color: "#999",
    fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace',
  },
  workOrderItem: {
    paddingVertical: 12,
    paddingHorizontal: 12,
    backgroundColor: "#f8f9fa",
    borderRadius: 10,
    marginBottom: 8,
  },
  workOrderHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 6,
  },
  workOrderId: {
    fontSize: 14,
    fontWeight: "700",
    color: "#1a1a1a",
  },
  priorityBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  priorityText: {
    fontSize: 11,
    fontWeight: "700",
  },
  workOrderType: {
    fontSize: 13,
    color: "#666",
    marginBottom: 4,
  },
  workOrderDesc: {
    fontSize: 13,
    color: "#1a1a1a",
    marginBottom: 6,
  },
  workOrderDate: {
    fontSize: 12,
    color: "#999",
  },
  scanItem: {
    paddingVertical: 12,
    paddingHorizontal: 12,
    backgroundColor: "#f8f9fa",
    borderRadius: 10,
    marginBottom: 8,
    position: "relative",
  },
  scanHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 6,
    paddingRight: 24,
  },
  scanChevron: {
    position: "absolute",
    right: 12,
    top: "50%",
    transform: [{ translateY: -8 }],
  },
  scanType: {
    fontSize: 14,
    fontWeight: "600",
    color: "#1a1a1a",
  },
  scanStatusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 6,
  },
  scanStatusText: {
    fontSize: 13,
    fontWeight: "700",
  },
  scanDate: {
    fontSize: 12,
    color: "#999",
    marginBottom: 6,
  },
  scanStats: {
    paddingTop: 6,
    borderTopWidth: 1,
    borderTopColor: "#e0e0e0",
  },
  scanStat: {
    fontSize: 12,
    color: "#666",
  },
});
