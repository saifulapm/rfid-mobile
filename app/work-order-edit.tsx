import { IconSymbol } from "@/components/ui/icon-symbol";
import { workOrderService, WorkOrderDetail } from "@/services/workorder.service";
import { router, useLocalSearchParams } from "expo-router";
import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

type Priority = "high" | "medium" | "low";

export default function WorkOrderEditScreen() {
  const { wo_id } = useLocalSearchParams<{ wo_id: string }>();
  const [workOrder, setWorkOrder] = useState<WorkOrderDetail | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Form fields
  const [description, setDescription] = useState("");
  const [priority, setPriority] = useState<Priority>("medium");
  const [scheduledDate, setScheduledDate] = useState("");

  useEffect(() => {
    if (wo_id) {
      loadWorkOrder();
    }
  }, [wo_id]);

  const loadWorkOrder = async () => {
    try {
      const data = await workOrderService.getWorkOrder(wo_id);
      setWorkOrder(data);

      // Pre-populate form fields
      setDescription(data.description || "");
      setPriority((data.priority?.toLowerCase() as Priority) || "medium");
      setScheduledDate(data.scheduled_date || "");
    } catch (error: any) {
      console.error("Error loading work order:", error);
      Alert.alert("Error", "Failed to load work order details", [
        { text: "OK", onPress: () => router.back() },
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  const validate = (): boolean => {
    if (!description || description.trim().length === 0) {
      Alert.alert("Validation Error", "Description is required");
      return false;
    }

    if (description.trim().length < 10) {
      Alert.alert("Validation Error", "Description must be at least 10 characters");
      return false;
    }

    if (!scheduledDate || scheduledDate.trim().length === 0) {
      Alert.alert("Validation Error", "Scheduled date is required");
      return false;
    }

    return true;
  };

  const handleSubmit = async () => {
    if (!validate()) {
      return;
    }

    Alert.alert(
      "Confirm Changes",
      "Are you sure you want to save these changes?",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Save",
          onPress: async () => {
            setIsSubmitting(true);
            try {
              const data = {
                description: description.trim(),
                priority: priority.charAt(0).toUpperCase() + priority.slice(1),
                scheduled_date: scheduledDate.trim(),
              };

              await workOrderService.updateWorkOrder(wo_id, data);

              Alert.alert("Success", "Work order updated successfully", [
                { text: "OK", onPress: () => router.back() },
              ]);
            } catch (error: any) {
              console.error("Error updating work order:", error);
              Alert.alert("Error", error.message || "Failed to update work order");
            } finally {
              setIsSubmitting(false);
            }
          },
        },
      ]
    );
  };

  const getPriorityColor = (p: Priority): string => {
    switch (p) {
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

  if (isLoading) {
    return (
      <SafeAreaView style={styles.container} edges={["top"]}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#6366F1" />
          <Text style={styles.loadingText}>Loading...</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (!workOrder) {
    return (
      <SafeAreaView style={styles.container} edges={["top"]}>
        <View style={styles.errorContainer}>
          <Text style={styles.errorText}>Work order not found</Text>
          <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
            <Text style={styles.backButtonText}>Go Back</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity style={styles.headerBack} onPress={() => router.back()}>
            <IconSymbol name="chevron.left" size={24} color="#007AFF" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Edit Work Order</Text>
          <View style={{ width: 44 }} />
        </View>

        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.contentContainer}
        >
          {/* Work Order Summary */}
          <View style={styles.summaryCard}>
            <View style={styles.summaryHeader}>
              <IconSymbol name="wrench.fill" size={24} color="#6366F1" />
              <View style={{ flex: 1, marginLeft: 12 }}>
                <Text style={styles.summaryWoId}>{workOrder.wo_id}</Text>
                <Text style={styles.summaryWorkType}>{workOrder.work_type}</Text>
                {workOrder.vehicle && (
                  <Text style={styles.summaryVehicle}>
                    Vehicle: {workOrder.vehicle.license_plate}
                  </Text>
                )}
              </View>
            </View>
          </View>

          {/* Form Section */}
          <View style={styles.formCard}>
            <Text style={styles.formTitle}>Edit Details</Text>

            {/* Description Input */}
            <View style={styles.inputContainer}>
              <Text style={styles.label}>
                Description <Text style={styles.required}>*</Text>
              </Text>
              <View style={[styles.inputWrapper, styles.textareaWrapper]}>
                <IconSymbol name="note.text" size={18} color="#666" style={styles.textareaIcon} />
                <TextInput
                  style={[styles.input, styles.textarea]}
                  placeholder="Enter work order description..."
                  placeholderTextColor="#999"
                  value={description}
                  onChangeText={setDescription}
                  multiline
                  numberOfLines={4}
                  textAlignVertical="top"
                  editable={!isSubmitting}
                />
              </View>
              <Text style={styles.helperText}>Minimum 10 characters</Text>
            </View>

            {/* Priority Selector */}
            <View style={styles.inputContainer}>
              <Text style={styles.label}>
                Priority <Text style={styles.required}>*</Text>
              </Text>
              <View style={styles.priorityContainer}>
                {(["high", "medium", "low"] as Priority[]).map((p) => (
                  <TouchableOpacity
                    key={p}
                    style={[
                      styles.priorityChip,
                      priority === p && {
                        backgroundColor: getPriorityColor(p),
                        borderColor: getPriorityColor(p),
                      },
                    ]}
                    onPress={() => setPriority(p)}
                    disabled={isSubmitting}
                    activeOpacity={0.7}
                  >
                    <Text
                      style={[
                        styles.priorityChipText,
                        priority === p && styles.priorityChipTextActive,
                      ]}
                    >
                      {p.charAt(0).toUpperCase() + p.slice(1)}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
              <Text style={styles.helperText}>Select work order priority level</Text>
            </View>

            {/* Scheduled Date Input */}
            <View style={styles.inputContainer}>
              <Text style={styles.label}>
                Scheduled Date <Text style={styles.required}>*</Text>
              </Text>
              <View style={styles.inputWrapper}>
                <IconSymbol name="calendar" size={18} color="#666" />
                <TextInput
                  style={styles.input}
                  placeholder="YYYY-MM-DD"
                  placeholderTextColor="#999"
                  value={scheduledDate}
                  onChangeText={setScheduledDate}
                  editable={!isSubmitting}
                />
              </View>
              <Text style={styles.helperText}>Format: YYYY-MM-DD (e.g. 2025-01-15)</Text>
            </View>

            {/* Save Button */}
            <TouchableOpacity
              style={[styles.submitButton, isSubmitting && styles.submitButtonDisabled]}
              onPress={handleSubmit}
              disabled={isSubmitting}
              activeOpacity={0.8}
            >
              {isSubmitting ? (
                <ActivityIndicator size="small" color="#fff" />
              ) : (
                <>
                  <IconSymbol name="checkmark.circle.fill" size={20} color="#fff" />
                  <Text style={styles.submitButtonText}>Save Changes</Text>
                </>
              )}
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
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
    paddingBottom: 40,
  },
  summaryCard: {
    backgroundColor: "#fff",
    borderRadius: 12,
    padding: 14,
    marginBottom: 20,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
  },
  summaryHeader: {
    flexDirection: "row",
    alignItems: "center",
  },
  summaryWoId: {
    fontSize: 16,
    fontWeight: "700",
    color: "#1a1a1a",
  },
  summaryWorkType: {
    fontSize: 13,
    color: "#666",
    marginTop: 2,
  },
  summaryVehicle: {
    fontSize: 12,
    color: "#999",
    marginTop: 4,
  },
  formCard: {
    backgroundColor: "#fff",
    borderRadius: 12,
    padding: 16,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
  },
  formTitle: {
    fontSize: 17,
    fontWeight: "700",
    color: "#1a1a1a",
    marginBottom: 16,
  },
  inputContainer: {
    marginBottom: 20,
  },
  label: {
    fontSize: 14,
    fontWeight: "600",
    color: "#1a1a1a",
    marginBottom: 8,
  },
  required: {
    color: "#FF3B30",
  },
  inputWrapper: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#fff",
    borderWidth: 1,
    borderColor: "#e0e0e0",
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    gap: 10,
  },
  textareaWrapper: {
    alignItems: "flex-start",
    paddingVertical: 12,
  },
  textareaIcon: {
    marginTop: 2,
  },
  input: {
    flex: 1,
    fontSize: 14,
    color: "#1a1a1a",
  },
  textarea: {
    minHeight: 80,
    textAlignVertical: "top",
  },
  helperText: {
    fontSize: 12,
    color: "#999",
    marginTop: 6,
  },
  priorityContainer: {
    flexDirection: "row",
    gap: 10,
  },
  priorityChip: {
    flex: 1,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: "#e0e0e0",
    backgroundColor: "#fff",
    alignItems: "center",
  },
  priorityChipText: {
    fontSize: 14,
    fontWeight: "600",
    color: "#666",
  },
  priorityChipTextActive: {
    color: "#fff",
  },
  submitButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#6366F1",
    paddingVertical: 14,
    borderRadius: 12,
    gap: 8,
    marginTop: 8,
  },
  submitButtonDisabled: {
    opacity: 0.6,
  },
  submitButtonText: {
    fontSize: 16,
    fontWeight: "600",
    color: "#fff",
  },
});
