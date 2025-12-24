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

export default function WorkOrderCompleteScreen() {
  const { wo_id } = useLocalSearchParams<{ wo_id: string }>();
  const [workOrder, setWorkOrder] = useState<WorkOrderDetail | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Form fields
  const [laborHours, setLaborHours] = useState("");
  const [partsCost, setPartsCost] = useState("");
  const [completionNotes, setCompletionNotes] = useState("");

  useEffect(() => {
    if (wo_id) {
      loadWorkOrder();
    }
  }, [wo_id]);

  const loadWorkOrder = async () => {
    try {
      const data = await workOrderService.getWorkOrder(wo_id);
      setWorkOrder(data);

      // Auto-calculate labor hours based on start time
      if (data.started_at) {
        const startTime = new Date(data.started_at);
        const currentTime = new Date();
        const diffInMs = currentTime.getTime() - startTime.getTime();
        const diffInHours = diffInMs / (1000 * 60 * 60);

        // Round to 1 decimal place and ensure minimum of 0.1 hours
        const calculatedHours = Math.max(0.1, Math.round(diffInHours * 10) / 10);
        setLaborHours(calculatedHours.toString());
      }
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
    if (!laborHours || laborHours.trim().length === 0) {
      Alert.alert("Validation Error", "Labor hours is required");
      return false;
    }

    const laborValue = parseFloat(laborHours);
    if (isNaN(laborValue) || laborValue <= 0) {
      Alert.alert("Validation Error", "Labor hours must be greater than 0");
      return false;
    }

    if (partsCost && partsCost.trim().length > 0) {
      const costValue = parseFloat(partsCost);
      if (isNaN(costValue) || costValue < 0) {
        Alert.alert("Validation Error", "Parts cost cannot be negative");
        return false;
      }
    }

    if (!completionNotes || completionNotes.trim().length < 10) {
      Alert.alert("Validation Error", "Completion notes must be at least 10 characters");
      return false;
    }

    return true;
  };

  const handleSubmit = async () => {
    if (!validate()) {
      return;
    }

    Alert.alert(
      "Confirm Completion",
      "Are you sure you want to mark this work order as completed?",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Complete",
          onPress: async () => {
            setIsSubmitting(true);
            try {
              const data = {
                labor_hours: parseFloat(laborHours),
                parts_cost: partsCost && partsCost.trim().length > 0 ? parseFloat(partsCost) : undefined,
                completion_notes: completionNotes.trim(),
              };

              await workOrderService.completeWorkOrder(wo_id, data);

              Alert.alert("Success", "Work order completed successfully", [
                { text: "OK", onPress: () => router.replace("/(tabs)/work-orders") },
              ]);
            } catch (error: any) {
              console.error("Error completing work order:", error);
              Alert.alert("Error", error.message || "Failed to complete work order");
            } finally {
              setIsSubmitting(false);
            }
          },
        },
      ]
    );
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
          <Text style={styles.headerTitle}>Complete Work Order</Text>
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
                {workOrder.started_at && (
                  <Text style={styles.summaryStartTime}>
                    Started: {new Date(workOrder.started_at).toLocaleString('en-US', {
                      month: 'short',
                      day: 'numeric',
                      hour: 'numeric',
                      minute: '2-digit',
                      hour12: true
                    })}
                  </Text>
                )}
              </View>
            </View>
          </View>

          {/* Form Section */}
          <View style={styles.formCard}>
            <Text style={styles.formTitle}>Completion Details</Text>

            {/* Labor Hours Input */}
            <View style={styles.inputContainer}>
              <View style={styles.labelRow}>
                <Text style={styles.label}>
                  Labor Hours <Text style={styles.required}>*</Text>
                </Text>
                {workOrder.started_at && laborHours && (
                  <View style={styles.autoCalculatedBadge}>
                    <IconSymbol name="wand.and.stars" size={12} color="#6366F1" />
                    <Text style={styles.autoCalculatedText}>Auto-calculated</Text>
                  </View>
                )}
              </View>
              <View style={styles.inputWrapper}>
                <IconSymbol name="clock.fill" size={18} color="#6366F1" />
                <TextInput
                  style={styles.input}
                  placeholder="e.g. 2.5"
                  placeholderTextColor="#999"
                  value={laborHours}
                  onChangeText={setLaborHours}
                  keyboardType="decimal-pad"
                  editable={!isSubmitting}
                />
              </View>
              <Text style={styles.helperText}>
                {workOrder.started_at
                  ? "Calculated from start time - you can edit if needed"
                  : "Enter hours worked on this order"}
              </Text>
            </View>

            {/* Parts Cost Input */}
            <View style={styles.inputContainer}>
              <Text style={styles.label}>Parts Cost</Text>
              <View style={styles.inputWrapper}>
                <IconSymbol name="dollarsign.circle" size={18} color="#666" />
                <TextInput
                  style={styles.input}
                  placeholder="e.g. 125.50"
                  placeholderTextColor="#999"
                  value={partsCost}
                  onChangeText={setPartsCost}
                  keyboardType="decimal-pad"
                  editable={!isSubmitting}
                />
              </View>
              <Text style={styles.helperText}>Optional - Enter cost of parts used</Text>
            </View>

            {/* Completion Notes Input */}
            <View style={styles.inputContainer}>
              <Text style={styles.label}>
                Completion Notes <Text style={styles.required}>*</Text>
              </Text>
              <View style={[styles.inputWrapper, styles.textareaWrapper]}>
                <IconSymbol name="note.text" size={18} color="#666" style={styles.textareaIcon} />
                <TextInput
                  style={[styles.input, styles.textarea]}
                  placeholder="Describe the work completed, any issues found, and recommendations..."
                  placeholderTextColor="#999"
                  value={completionNotes}
                  onChangeText={setCompletionNotes}
                  multiline
                  numberOfLines={6}
                  textAlignVertical="top"
                  editable={!isSubmitting}
                />
              </View>
              <Text style={styles.helperText}>Minimum 10 characters</Text>
            </View>

            {/* Submit Button */}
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
                  <Text style={styles.submitButtonText}>Complete Work Order</Text>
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
  summaryStartTime: {
    fontSize: 12,
    color: "#6366F1",
    marginTop: 6,
    fontWeight: "600",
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
  labelRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 8,
  },
  label: {
    fontSize: 14,
    fontWeight: "600",
    color: "#1a1a1a",
  },
  required: {
    color: "#FF3B30",
  },
  autoCalculatedBadge: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#EEF2FF",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    gap: 4,
  },
  autoCalculatedText: {
    fontSize: 11,
    color: "#6366F1",
    fontWeight: "600",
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
    minHeight: 100,
    textAlignVertical: "top",
  },
  helperText: {
    fontSize: 12,
    color: "#999",
    marginTop: 6,
  },
  submitButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#34C759",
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
