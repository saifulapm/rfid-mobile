import { IconSymbol } from "@/components/ui/icon-symbol";
import { router } from "expo-router";
import React, { useEffect } from "react";
import {
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from 'react-native-safe-area-context';
import { useScanResults } from "@/contexts/ScanResultsContext";

export default function ScanResultsScreen() {
  const { currentResults: scanResults, vehicleId, clearResults } = useScanResults();

  // Clear results when leaving the screen
  useEffect(() => {
    return () => {
      clearResults();
    };
  }, []);

  if (!scanResults) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.errorContainer}>
          <Text style={styles.errorText}>No scan results available</Text>
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => router.back()}
          >
            <Text style={styles.backButtonText}>Go Back</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.headerBackButton}
          onPress={() => router.back()}
        >
          <IconSymbol name="chevron.left" size={24} color="#007AFF" />
          <Text style={styles.headerBackText}>Back</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Scan Results</Text>
        <View style={{ width: 80 }} />
      </View>

      <ScrollView
        style={styles.content}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.contentContainer}
      >
        {/* Success Banner */}
        <View style={[
          styles.successBanner,
          { backgroundColor: scanResults.metrics.read_success_rate >= 95 ? '#D1FAE5' : '#FEF3C7' }
        ]}>
          <IconSymbol
            name={scanResults.metrics.read_success_rate >= 95 ? "checkmark.circle.fill" : "exclamationmark.triangle.fill"}
            size={64}
            color={scanResults.metrics.read_success_rate >= 95 ? "#10B981" : "#F59E0B"}
          />
          <Text style={[
            styles.successTitle,
            { color: scanResults.metrics.read_success_rate >= 95 ? "#10B981" : "#F59E0B" }
          ]}>
            {scanResults.metrics.read_success_rate >= 95 ? 'Scan Complete!' : 'Scan Complete with Issues'}
          </Text>
          <Text style={styles.successSubtitle}>
            {scanResults.metrics.actual_read_count}/{scanResults.metrics.expected_tire_count} tires scanned
          </Text>
          <Text style={styles.vehicleId}>
            Vehicle: {vehicleId}
          </Text>
        </View>

        {/* Metrics */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Scan Metrics</Text>
          <View style={styles.metricsGrid}>
            <View style={styles.metricCard}>
              <IconSymbol name="chart.bar.fill" size={32} color="#6366F1" />
              <Text style={styles.metricCardLabel}>Success Rate</Text>
              <Text style={[
                styles.metricCardValue,
                { color: scanResults.metrics.read_success_rate >= 95 ? '#10B981' : '#F59E0B' }
              ]}>
                {scanResults.metrics.read_success_rate}%
              </Text>
            </View>
            <View style={styles.metricCard}>
              <IconSymbol name="clock.fill" size={32} color="#6366F1" />
              <Text style={styles.metricCardLabel}>Duration</Text>
              <Text style={styles.metricCardValue}>
                {scanResults.metrics.scan_duration_seconds}s
              </Text>
            </View>
            <View style={styles.metricCard}>
              <IconSymbol name="checkmark.shield.fill" size={32} color="#6366F1" />
              <Text style={styles.metricCardLabel}>Confidence</Text>
              <Text style={styles.metricCardValue}>
                {scanResults.metrics.confidence_level || 'N/A'}
              </Text>
            </View>
          </View>
        </View>

        {/* Exceptions */}
        {scanResults.exceptions && scanResults.exceptions.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>
              Exceptions ({scanResults.exceptions.length})
            </Text>
            {scanResults.exceptions.map((exception) => (
              <View key={exception.exception_id} style={styles.exceptionCard}>
                <View style={styles.exceptionHeader}>
                  <IconSymbol
                    name="exclamationmark.triangle.fill"
                    size={24}
                    color="#F59E0B"
                  />
                  <Text style={styles.exceptionType}>
                    {exception.exception_type.replace('_', ' ').toUpperCase()}
                  </Text>
                  <View style={[
                    styles.exceptionBadge,
                    { backgroundColor: exception.alert_status === 'active' ? '#FEE2E2' : '#E5E7EB' }
                  ]}>
                    <Text style={[
                      styles.exceptionBadgeText,
                      { color: exception.alert_status === 'active' ? '#DC2626' : '#6B7280' }
                    ]}>
                      {exception.alert_status}
                    </Text>
                  </View>
                </View>
                <Text style={styles.exceptionPosition}>Position: {exception.position_code}</Text>
                {exception.expected_epc && (
                  <Text style={styles.exceptionDetail}>Expected: {exception.expected_epc}</Text>
                )}
                {exception.actual_epc && (
                  <Text style={styles.exceptionDetail}>Actual: {exception.actual_epc}</Text>
                )}
                <View style={styles.confidenceRow}>
                  <Text style={styles.confidenceLabel}>Confidence:</Text>
                  <Text style={[
                    styles.confidenceValue,
                    { color: exception.confidence_level === 'high' ? '#10B981' : '#F59E0B' }
                  ]}>
                    {exception.confidence_level} ({exception.confidence_score}%)
                  </Text>
                </View>
              </View>
            ))}
          </View>
        )}

        {/* Alerts */}
        {scanResults.alerts && scanResults.alerts.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>
              Alerts ({scanResults.alerts.length})
            </Text>
            {scanResults.alerts.map((alert) => (
              <View key={alert.notification_id} style={styles.alertCard}>
                <View style={styles.alertHeader}>
                  <IconSymbol
                    name="bell.fill"
                    size={24}
                    color={alert.severity === 'high' ? '#DC2626' : alert.severity === 'medium' ? '#F59E0B' : '#3B82F6'}
                  />
                  <Text style={styles.alertTitle}>{alert.title}</Text>
                </View>
                <Text style={styles.alertMessage}>{alert.message}</Text>
                <View style={styles.alertFooter}>
                  <View style={[
                    styles.severityBadge,
                    {
                      backgroundColor:
                        alert.severity === 'high' ? '#FEE2E2' :
                        alert.severity === 'medium' ? '#FEF3C7' : '#DBEAFE'
                    }
                  ]}>
                    <Text style={[
                      styles.severityText,
                      {
                        color:
                          alert.severity === 'high' ? '#DC2626' :
                          alert.severity === 'medium' ? '#F59E0B' : '#3B82F6'
                      }
                    ]}>
                      {alert.severity.toUpperCase()}
                    </Text>
                  </View>
                </View>
              </View>
            ))}
          </View>
        )}

        {/* Work Orders */}
        {scanResults.work_orders && scanResults.work_orders.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>
              Work Orders Created ({scanResults.work_orders.length})
            </Text>
            {scanResults.work_orders.map((wo) => (
              <View key={wo.wo_id} style={styles.workOrderCard}>
                <View style={styles.workOrderHeader}>
                  <IconSymbol name="wrench.fill" size={24} color="#6366F1" />
                  <Text style={styles.workOrderType}>{wo.work_type}</Text>
                  <View style={[
                    styles.priorityBadge,
                    {
                      backgroundColor:
                        wo.priority === 'high' ? '#FEE2E2' :
                        wo.priority === 'medium' ? '#FEF3C7' : '#E0E7FF'
                    }
                  ]}>
                    <Text style={[
                      styles.priorityText,
                      {
                        color:
                          wo.priority === 'high' ? '#DC2626' :
                          wo.priority === 'medium' ? '#F59E0B' : '#6366F1'
                      }
                    ]}>
                      {wo.priority.toUpperCase()}
                    </Text>
                  </View>
                </View>
                <Text style={styles.workOrderDescription}>{wo.description}</Text>
                <Text style={styles.workOrderId}>ID: {wo.wo_id}</Text>
              </View>
            ))}
          </View>
        )}

        {/* No Issues Banner */}
        {(!scanResults.exceptions || scanResults.exceptions.length === 0) &&
         (!scanResults.alerts || scanResults.alerts.length === 0) && (
          <View style={styles.noIssuesBanner}>
            <IconSymbol name="checkmark.seal.fill" size={48} color="#10B981" />
            <Text style={styles.noIssuesTitle}>All Good!</Text>
            <Text style={styles.noIssuesText}>
              No exceptions or alerts detected during this scan.
            </Text>
          </View>
        )}
      </ScrollView>

      {/* Actions */}
      <View style={styles.actions}>
        <TouchableOpacity
          style={styles.actionButton}
          onPress={() => router.replace('/(tabs)/scan')}
        >
          <IconSymbol name="arrow.counterclockwise" size={20} color="#6366F1" />
          <Text style={styles.actionButtonText}>New Scan</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.actionButton, styles.actionButtonPrimary]}
          onPress={() => router.replace('/(tabs)')}
        >
          <IconSymbol name="house.fill" size={20} color="#fff" />
          <Text style={[styles.actionButtonText, styles.actionButtonTextPrimary]}>
            Home
          </Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#f8f9fa",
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
  headerBackButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  headerBackText: {
    fontSize: 16,
    color: "#007AFF",
    fontWeight: "500",
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: "#1a1a1a",
  },
  content: {
    flex: 1,
  },
  contentContainer: {
    padding: 16,
    paddingBottom: 24,
  },
  successBanner: {
    alignItems: "center",
    padding: 20,
    borderRadius: 16,
    marginBottom: 20,
  },
  successTitle: {
    fontSize: 22,
    fontWeight: "700",
    marginTop: 12,
  },
  successSubtitle: {
    fontSize: 15,
    color: "#666",
    marginTop: 6,
  },
  vehicleId: {
    fontSize: 14,
    color: "#666",
    marginTop: 4,
    fontWeight: "600",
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
  metricsGrid: {
    flexDirection: "row",
    gap: 12,
  },
  metricCard: {
    flex: 1,
    backgroundColor: "#fff",
    padding: 14,
    borderRadius: 12,
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
  },
  metricCardLabel: {
    fontSize: 11,
    color: "#666",
    marginTop: 8,
    marginBottom: 6,
    textAlign: "center",
  },
  metricCardValue: {
    fontSize: 20,
    fontWeight: "700",
    color: "#1a1a1a",
  },
  exceptionCard: {
    backgroundColor: "#fff",
    padding: 14,
    borderRadius: 12,
    marginBottom: 10,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
  },
  exceptionHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 10,
    gap: 8,
  },
  exceptionType: {
    flex: 1,
    fontSize: 15,
    fontWeight: "600",
    color: "#1a1a1a",
  },
  exceptionBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  exceptionBadgeText: {
    fontSize: 11,
    fontWeight: "700",
  },
  exceptionPosition: {
    fontSize: 14,
    color: "#666",
    marginBottom: 6,
    fontWeight: "500",
  },
  exceptionDetail: {
    fontSize: 12,
    color: "#999",
    fontFamily: Platform.OS === "ios" ? "Courier" : "monospace",
    marginBottom: 4,
  },
  confidenceRow: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 8,
    gap: 8,
  },
  confidenceLabel: {
    fontSize: 13,
    color: "#666",
  },
  confidenceValue: {
    fontSize: 13,
    fontWeight: "700",
  },
  alertCard: {
    backgroundColor: "#fff",
    padding: 14,
    borderRadius: 12,
    marginBottom: 10,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
  },
  alertHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 10,
    gap: 8,
  },
  alertTitle: {
    flex: 1,
    fontSize: 15,
    fontWeight: "600",
    color: "#1a1a1a",
  },
  alertMessage: {
    fontSize: 14,
    color: "#666",
    marginBottom: 10,
    lineHeight: 20,
  },
  alertFooter: {
    flexDirection: "row",
    justifyContent: "flex-start",
  },
  severityBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  severityText: {
    fontSize: 11,
    fontWeight: "700",
  },
  workOrderCard: {
    backgroundColor: "#fff",
    padding: 14,
    borderRadius: 12,
    marginBottom: 10,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
  },
  workOrderHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 10,
    gap: 8,
  },
  workOrderType: {
    flex: 1,
    fontSize: 15,
    fontWeight: "600",
    color: "#1a1a1a",
  },
  priorityBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  priorityText: {
    fontSize: 11,
    fontWeight: "700",
  },
  workOrderDescription: {
    fontSize: 14,
    color: "#666",
    marginBottom: 8,
    lineHeight: 20,
  },
  workOrderId: {
    fontSize: 12,
    color: "#999",
    fontFamily: Platform.OS === "ios" ? "Courier" : "monospace",
  },
  noIssuesBanner: {
    backgroundColor: "#D1FAE5",
    alignItems: "center",
    padding: 24,
    borderRadius: 16,
  },
  noIssuesTitle: {
    fontSize: 20,
    fontWeight: "700",
    color: "#10B981",
    marginTop: 12,
  },
  noIssuesText: {
    fontSize: 14,
    color: "#666",
    marginTop: 6,
    textAlign: "center",
  },
  actions: {
    flexDirection: "row",
    padding: 16,
    paddingBottom: Platform.OS === "ios" ? 16 : 16,
    backgroundColor: "#fff",
    borderTopWidth: 1,
    borderTopColor: "#f0f0f0",
    gap: 12,
  },
  actionButton: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 14,
    borderRadius: 12,
    backgroundColor: "#F3F4F6",
    gap: 8,
  },
  actionButtonPrimary: {
    backgroundColor: "#6366F1",
  },
  actionButtonText: {
    fontSize: 15,
    fontWeight: "700",
    color: "#1a1a1a",
  },
  actionButtonTextPrimary: {
    color: "#fff",
  },
  errorContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
  },
  errorText: {
    fontSize: 18,
    color: "#666",
    marginBottom: 20,
  },
  backButton: {
    paddingHorizontal: 24,
    paddingVertical: 12,
    backgroundColor: "#6366F1",
    borderRadius: 12,
  },
  backButtonText: {
    fontSize: 16,
    fontWeight: "600",
    color: "#fff",
  },
});
