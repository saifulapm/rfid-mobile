import { IconSymbol } from "@/components/ui/icon-symbol";
import { workOrderService, WorkOrderDetail } from "@/services/workorder.service";
import { router, useLocalSearchParams } from "expo-router";
import React, { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Modal,
  Platform,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";

export default function WorkOrderDetailsScreen() {
  const { wo_id } = useLocalSearchParams<{ wo_id: string }>();
  const insets = useSafeAreaInsets();
  const [workOrder, setWorkOrder] = useState<WorkOrderDetail | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [showCancelModal, setShowCancelModal] = useState(false);
  const [cancelReason, setCancelReason] = useState("");

  useEffect(() => {
    if (wo_id) {
      loadWorkOrder();
    }
  }, [wo_id]);

  const loadWorkOrder = async () => {
    try {
      const data = await workOrderService.getWorkOrder(wo_id);
      setWorkOrder(data);
    } catch (error: any) {
      console.error("Error loading work order:", error);
      Alert.alert("Error", "Failed to load work order details");
    } finally {
      setIsLoading(false);
    }
  };

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await loadWorkOrder();
    setRefreshing(false);
  }, [wo_id]);

  const handleStartWork = async () => {
    Alert.alert(
      "Start Work",
      "Are you sure you want to start working on this order?",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Start",
          onPress: async () => {
            try {
              await workOrderService.startWorkOrder(wo_id);
              Alert.alert("Success", "Work order started successfully");
              await loadWorkOrder();
            } catch (error: any) {
              Alert.alert("Error", error.message || "Failed to start work order");
            }
          },
        },
      ]
    );
  };

  const handleCompleteWork = () => {
    router.push(`/work-order-complete?wo_id=${wo_id}`);
  };

  const handleCancelWork = () => {
    setShowCancelModal(true);
  };

  const submitCancellation = async () => {
    if (!cancelReason || cancelReason.trim().length === 0) {
      Alert.alert("Error", "Please provide a cancellation reason");
      return;
    }

    try {
      await workOrderService.cancelWorkOrder(wo_id, cancelReason.trim());
      setShowCancelModal(false);
      setCancelReason("");
      Alert.alert("Success", "Work order cancelled successfully", [
        { text: "OK", onPress: () => router.replace("/(tabs)/work-orders") },
      ]);
    } catch (error: any) {
      Alert.alert("Error", error.message || "Failed to cancel work order");
    }
  };

  const handleEditWork = () => {
    router.push(`/work-order-edit?wo_id=${wo_id}`);
  };

  const getStatusColor = (status: string) => {
    switch (status.toLowerCase()) {
      case "open":
      case "pending":
        return "#FF9500";
      case "assigned":
        return "#6366F1";
      case "in_progress":
        return "#007AFF";
      case "completed":
        return "#34C759";
      case "cancelled":
        return "#999";
      default:
        return "#999";
    }
  };

  const getPriorityColor = (priority: string) => {
    switch (priority.toLowerCase()) {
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

  const getStatusIcon = (status: string) => {
    switch (status.toLowerCase()) {
      case "open":
      case "pending":
        return "clock.fill";
      case "assigned":
        return "person.circle.fill";
      case "in_progress":
        return "gear";
      case "completed":
        return "checkmark.circle.fill";
      case "cancelled":
        return "xmark.circle.fill";
      default:
        return "circle.fill";
    }
  };

  const formatDate = (dateString: string | undefined) => {
    if (!dateString) return "N/A";
    const date = new Date(dateString);
    return date.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const formatCurrency = (amount: number | undefined) => {
    if (amount === undefined || amount === null) return "N/A";
    const numAmount = typeof amount === 'string' ? parseFloat(amount) : amount;
    if (isNaN(numAmount)) return "N/A";
    return `$${numAmount.toFixed(2)}`;
  };

  if (isLoading) {
    return (
      <SafeAreaView style={styles.container} edges={["top"]}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#6366F1" />
          <Text style={styles.loadingText}>Loading work order...</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (!workOrder) {
    return (
      <SafeAreaView style={styles.container} edges={["top"]}>
        <View style={styles.errorContainer}>
          <IconSymbol name="exclamationmark.triangle.fill" size={64} color="#FF3B30" />
          <Text style={styles.errorText}>Work order not found</Text>
          <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
            <Text style={styles.backButtonText}>Go Back</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  const status = workOrder.status.toLowerCase();
  const canStart = status === "open" || status === "pending" || status === "assigned";
  const canComplete = status === "in_progress";
  const canModify = status !== "completed" && status !== "cancelled";

  // Build timeline events
  const timelineEvents = [
    workOrder.scheduled_date && {
      title: "Work Order Created",
      timestamp: workOrder.scheduled_date,
      icon: "doc.badge.plus" as const,
      color: "#6366F1",
    },
    workOrder.started_at && {
      title: "Work Started",
      timestamp: workOrder.started_at,
      icon: "play.fill" as const,
      color: "#007AFF",
    },
    workOrder.completed_at && {
      title: "Work Completed",
      timestamp: workOrder.completed_at,
      icon: "checkmark.circle.fill" as const,
      color: "#34C759",
    },
  ].filter(Boolean) as Array<{ title: string; timestamp: string; icon: any; color: string }>;

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.headerBack} onPress={() => router.back()}>
          <IconSymbol name="chevron.left" size={24} color="#007AFF" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Work Order Details</Text>
        <View style={{ width: 44 }} />
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.contentContainer}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#6366F1" />}
      >
        {/* Status Banner */}
        <View style={[styles.statusBanner, { backgroundColor: getStatusColor(workOrder.status) + "20" }]}>
          <IconSymbol name={getStatusIcon(workOrder.status)} size={48} color={getStatusColor(workOrder.status)} />
          <Text style={[styles.statusBannerTitle, { color: getStatusColor(workOrder.status) }]}>
            {workOrder.status.replace("_", " ").toUpperCase()}
          </Text>
          <Text style={styles.statusBannerSubtitle}>WO ID: {workOrder.wo_id}</Text>
        </View>

        {/* Basic Info Section */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Work Order Information</Text>
          <View style={styles.card}>
            <View style={styles.infoRow}>
              <View style={[styles.iconContainer, { backgroundColor: '#EEF2FF' }]}>
                <IconSymbol name="wrench.fill" size={18} color="#6366F1" />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.infoLabel}>Work Type</Text>
                <Text style={styles.infoValue}>{workOrder.work_type}</Text>
              </View>
            </View>

            <View style={styles.infoRow}>
              <View style={[styles.iconContainer, { backgroundColor: getPriorityColor(workOrder.priority) + '20' }]}>
                <IconSymbol name="flag.fill" size={18} color={getPriorityColor(workOrder.priority)} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.infoLabel}>Priority</Text>
                <View style={[styles.priorityBadge, { backgroundColor: getPriorityColor(workOrder.priority) }]}>
                  <Text style={styles.priorityText}>{workOrder.priority.toUpperCase()}</Text>
                </View>
              </View>
            </View>

            {workOrder.scheduled_date && (
              <View style={styles.infoRow}>
                <IconSymbol name="calendar" size={18} color="#666" />
                <View style={{ flex: 1 }}>
                  <Text style={styles.infoLabel}>Scheduled Date</Text>
                  <Text style={styles.infoValue}>{formatDate(workOrder.scheduled_date)}</Text>
                </View>
              </View>
            )}

            {workOrder.description && (
              <View style={styles.descriptionBox}>
                <Text style={styles.descriptionLabel}>Description</Text>
                <Text style={styles.descriptionText}>{workOrder.description}</Text>
              </View>
            )}
          </View>
        </View>

        {/* Extended Details Section */}
        {(workOrder.estimated_duration ||
          workOrder.started_at ||
          workOrder.completed_at ||
          workOrder.labor_hours ||
          workOrder.parts_cost ||
          workOrder.completion_notes) && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Additional Details</Text>
            <View style={styles.card}>
              {workOrder.estimated_duration && (
                <View style={styles.infoRow}>
                  <View style={[styles.iconContainer, { backgroundColor: '#F0F9FF' }]}>
                    <IconSymbol name="clock.fill" size={18} color="#0284C7" />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.infoLabel}>Estimated Duration</Text>
                    <Text style={styles.infoValue}>{workOrder.estimated_duration} hours</Text>
                  </View>
                </View>
              )}

              {workOrder.started_at && (
                <View style={styles.infoRow}>
                  <IconSymbol name="play.fill" size={18} color="#007AFF" />
                  <View style={{ flex: 1 }}>
                    <Text style={styles.infoLabel}>Started At</Text>
                    <Text style={styles.infoValue}>{formatDate(workOrder.started_at)}</Text>
                  </View>
                </View>
              )}

              {workOrder.completed_at && (
                <View style={styles.infoRow}>
                  <IconSymbol name="checkmark.circle.fill" size={18} color="#34C759" />
                  <View style={{ flex: 1 }}>
                    <Text style={styles.infoLabel}>Completed At</Text>
                    <Text style={styles.infoValue}>{formatDate(workOrder.completed_at)}</Text>
                  </View>
                </View>
              )}

              {workOrder.labor_hours !== undefined && workOrder.labor_hours !== null && (
                <View style={styles.infoRow}>
                  <IconSymbol name="person.fill" size={18} color="#666" />
                  <View style={{ flex: 1 }}>
                    <Text style={styles.infoLabel}>Labor Hours</Text>
                    <Text style={styles.infoValue}>{workOrder.labor_hours} hours</Text>
                  </View>
                </View>
              )}

              {workOrder.parts_cost !== undefined && workOrder.parts_cost !== null && (
                <View style={styles.infoRow}>
                  <IconSymbol name="dollarsign.circle.fill" size={18} color="#666" />
                  <View style={{ flex: 1 }}>
                    <Text style={styles.infoLabel}>Parts Cost</Text>
                    <Text style={styles.infoValue}>{formatCurrency(workOrder.parts_cost)}</Text>
                  </View>
                </View>
              )}

              {workOrder.completion_notes && (
                <View style={styles.descriptionBox}>
                  <Text style={styles.descriptionLabel}>Completion Notes</Text>
                  <Text style={styles.descriptionText}>{workOrder.completion_notes}</Text>
                </View>
              )}
            </View>
          </View>
        )}

        {/* Vehicle Details Section */}
        {workOrder.vehicle && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Vehicle Information</Text>
            <View style={styles.card}>
              <View style={styles.vehicleHeader}>
                <IconSymbol name="car.fill" size={32} color="#6366F1" />
                <View style={{ flex: 1, marginLeft: 12 }}>
                  <Text style={styles.vehiclePlate}>{workOrder.vehicle.license_plate}</Text>
                  <Text style={styles.vehicleType}>{workOrder.vehicle.vehicle_type}</Text>
                  <Text style={styles.vehicleId}>ID: {workOrder.vehicle.vehicle_id}</Text>
                </View>
              </View>
            </View>
          </View>
        )}

        {/* Depot & Technician Section */}
        {(workOrder.depot || workOrder.technician) && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Location & Assignment</Text>
            <View style={styles.card}>
              {workOrder.depot && (
                <View style={styles.infoRow}>
                  <View style={[styles.iconContainer, { backgroundColor: '#FFF7ED' }]}>
                    <IconSymbol name="location.fill" size={18} color="#FF9500" />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.infoLabel}>Depot</Text>
                    <Text style={styles.infoValue}>{workOrder.depot.depot_name}</Text>
                    <Text style={styles.infoSubtext}>ID: {workOrder.depot.depot_id}</Text>
                  </View>
                </View>
              )}

              {workOrder.technician && (
                <View style={styles.infoRow}>
                  <IconSymbol name="person.crop.circle.fill" size={18} color="#6366F1" />
                  <View style={{ flex: 1 }}>
                    <Text style={styles.infoLabel}>Assigned Technician</Text>
                    <Text style={styles.infoValue}>{workOrder.technician.name}</Text>
                  </View>
                </View>
              )}
            </View>
          </View>
        )}

        {/* Timeline Section */}
        {timelineEvents.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Timeline</Text>
            <View style={styles.card}>
              {timelineEvents.map((event, index) => (
                <View key={index} style={styles.timelineItem}>
                  <View style={[styles.timelineDot, { backgroundColor: event.color }]}>
                    <IconSymbol name={event.icon} size={14} color="#fff" />
                  </View>
                  <View style={styles.timelineContent}>
                    <Text style={styles.timelineTitle}>{event.title}</Text>
                    <Text style={styles.timelineDate}>{formatDate(event.timestamp)}</Text>
                  </View>
                  {index < timelineEvents.length - 1 && <View style={styles.timelineLine} />}
                </View>
              ))}
            </View>
          </View>
        )}

        {/* Spacer for action buttons */}
        <View style={{ height: 100 }} />
      </ScrollView>

      {/* Action Buttons */}
      <View style={[styles.actionBar, { paddingBottom: Math.max(insets.bottom, 16) }]}>
        {canStart && (
          <TouchableOpacity style={[styles.actionButton, { backgroundColor: "#007AFF" }]} onPress={handleStartWork}>
            <IconSymbol name="play.fill" size={18} color="#fff" />
            <Text style={styles.actionButtonText}>Start Work</Text>
          </TouchableOpacity>
        )}

        {canComplete && (
          <TouchableOpacity style={[styles.actionButton, { backgroundColor: "#34C759" }]} onPress={handleCompleteWork}>
            <IconSymbol name="checkmark.circle.fill" size={18} color="#fff" />
            <Text style={styles.actionButtonText}>Complete</Text>
          </TouchableOpacity>
        )}

        {canModify && (
          <>
            <TouchableOpacity style={[styles.actionButtonSecondary]} onPress={handleEditWork}>
              <IconSymbol name="pencil" size={18} color="#6366F1" />
              <Text style={[styles.actionButtonText, { color: "#6366F1" }]}>Edit</Text>
            </TouchableOpacity>

            <TouchableOpacity style={[styles.actionButtonSecondary]} onPress={handleCancelWork}>
              <IconSymbol name="xmark.circle" size={18} color="#FF3B30" />
              <Text style={[styles.actionButtonText, { color: "#FF3B30" }]}>Cancel</Text>
            </TouchableOpacity>
          </>
        )}
      </View>

      {/* Cancel Reason Modal */}
      <Modal
        visible={showCancelModal}
        transparent
        animationType="fade"
        onRequestClose={() => {
          setShowCancelModal(false);
          setCancelReason("");
        }}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Cancel Work Order</Text>
              <TouchableOpacity
                onPress={() => {
                  setShowCancelModal(false);
                  setCancelReason("");
                }}
              >
                <IconSymbol name="xmark" size={24} color="#666" />
              </TouchableOpacity>
            </View>

            <Text style={styles.modalLabel}>Cancellation Reason</Text>
            <TextInput
              style={styles.modalInput}
              placeholder="Enter reason for cancellation..."
              placeholderTextColor="#999"
              value={cancelReason}
              onChangeText={setCancelReason}
              multiline
              numberOfLines={4}
              textAlignVertical="top"
              autoFocus
            />

            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={[styles.modalButton, styles.modalButtonCancel]}
                onPress={() => {
                  setShowCancelModal(false);
                  setCancelReason("");
                }}
              >
                <Text style={styles.modalButtonCancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalButton, styles.modalButtonSubmit]}
                onPress={submitCancellation}
              >
                <Text style={styles.modalButtonSubmitText}>Submit</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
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
    fontSize: 16,
    color: "#666",
    marginTop: 16,
    marginBottom: 20,
  },
  backButton: {
    paddingHorizontal: 16,
    paddingVertical: 10,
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
  contentContainer: {
    padding: 16,
    paddingBottom: 24,
  },
  statusBanner: {
    alignItems: "center",
    padding: 20,
    borderRadius: 16,
    marginBottom: 20,
  },
  statusBannerTitle: {
    fontSize: 20,
    fontWeight: "700",
    marginTop: 10,
  },
  statusBannerSubtitle: {
    fontSize: 13,
    color: "#666",
    marginTop: 4,
  },
  section: {
    marginBottom: 20,
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: "700",
    color: "#1a1a1a",
    marginBottom: 12,
  },
  card: {
    backgroundColor: "#fff",
    borderRadius: 12,
    padding: 14,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
  },
  infoRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    marginBottom: 14,
    gap: 10,
  },
  iconContainer: {
    width: 36,
    height: 36,
    borderRadius: 10,
    justifyContent: "center",
    alignItems: "center",
  },
  infoLabel: {
    fontSize: 12,
    color: "#999",
    marginBottom: 4,
  },
  infoValue: {
    fontSize: 14,
    fontWeight: "600",
    color: "#1a1a1a",
  },
  infoSubtext: {
    fontSize: 11,
    color: "#999",
    marginTop: 2,
    fontFamily: Platform.OS === "ios" ? "Courier" : "monospace",
  },
  priorityBadge: {
    alignSelf: "flex-start",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 5,
  },
  priorityText: {
    fontSize: 10,
    fontWeight: "700",
    color: "#fff",
  },
  descriptionBox: {
    backgroundColor: "#f8f9fa",
    padding: 10,
    borderRadius: 8,
    marginTop: 4,
  },
  descriptionLabel: {
    fontSize: 12,
    color: "#999",
    marginBottom: 6,
  },
  descriptionText: {
    fontSize: 13,
    color: "#1a1a1a",
    lineHeight: 18,
  },
  vehicleHeader: {
    flexDirection: "row",
    alignItems: "center",
  },
  vehiclePlate: {
    fontSize: 18,
    fontWeight: "700",
    color: "#1a1a1a",
  },
  vehicleType: {
    fontSize: 13,
    color: "#666",
    marginTop: 2,
  },
  vehicleId: {
    fontSize: 11,
    color: "#999",
    marginTop: 2,
    fontFamily: Platform.OS === "ios" ? "Courier" : "monospace",
  },
  timelineItem: {
    position: "relative",
    paddingLeft: 40,
    marginBottom: 16,
  },
  timelineDot: {
    position: "absolute",
    left: 0,
    top: 0,
    width: 28,
    height: 28,
    borderRadius: 14,
    justifyContent: "center",
    alignItems: "center",
  },
  timelineLine: {
    position: "absolute",
    left: 13,
    top: 28,
    width: 2,
    height: "100%",
    backgroundColor: "#e0e0e0",
  },
  timelineContent: {
    flex: 1,
  },
  timelineTitle: {
    fontSize: 14,
    fontWeight: "600",
    color: "#1a1a1a",
    marginBottom: 4,
  },
  timelineDate: {
    fontSize: 12,
    color: "#666",
  },
  actionBar: {
    flexDirection: "row",
    padding: 16,
    backgroundColor: "#fff",
    borderTopWidth: 1,
    borderTopColor: "#f0f0f0",
    gap: 8,
  },
  actionButton: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 10,
    borderRadius: 10,
    gap: 4,
  },
  actionButtonSecondary: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 10,
    borderRadius: 10,
    gap: 4,
    backgroundColor: "#f8f9fa",
    borderWidth: 1,
    borderColor: "#e0e0e0",
  },
  actionButtonText: {
    fontSize: 13,
    fontWeight: "600",
    color: "#fff",
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.5)",
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
  },
  modalContent: {
    backgroundColor: "#fff",
    borderRadius: 16,
    padding: 20,
    width: "100%",
    maxWidth: 400,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 12,
    elevation: 8,
  },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 20,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: "#1a1a1a",
  },
  modalLabel: {
    fontSize: 14,
    fontWeight: "600",
    color: "#1a1a1a",
    marginBottom: 8,
  },
  modalInput: {
    borderWidth: 1,
    borderColor: "#e0e0e0",
    borderRadius: 12,
    padding: 12,
    fontSize: 14,
    color: "#1a1a1a",
    minHeight: 100,
    textAlignVertical: "top",
    marginBottom: 20,
  },
  modalButtons: {
    flexDirection: "row",
    gap: 10,
  },
  modalButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: "center",
  },
  modalButtonCancel: {
    backgroundColor: "#f8f9fa",
    borderWidth: 1,
    borderColor: "#e0e0e0",
  },
  modalButtonCancelText: {
    fontSize: 14,
    fontWeight: "600",
    color: "#666",
  },
  modalButtonSubmit: {
    backgroundColor: "#FF3B30",
  },
  modalButtonSubmitText: {
    fontSize: 14,
    fontWeight: "600",
    color: "#fff",
  },
});
