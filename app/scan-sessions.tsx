import { IconSymbol } from "@/components/ui/icon-symbol";
import { scanService, ScanSessionDetail } from "@/services/scan.service";
import { router, Stack } from "expo-router";
import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

type StatusFilter = 'all' | 'completed' | 'in_progress';
type ScanTypeFilter = 'all' | 'entry' | 'exit' | 'inspection' | 'maintenance' | 'routine';
type SuccessFilter = 'all' | 'high' | 'medium' | 'low';

export default function ScanSessionsScreen() {
  const [sessions, setSessions] = useState<any[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [scanTypeFilter, setScanTypeFilter] = useState<ScanTypeFilter>('all');
  const [successFilter, setSuccessFilter] = useState<SuccessFilter>('all');
  const [isLoading, setIsLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    loadSessions();
  }, [statusFilter, scanTypeFilter, successFilter]);

  const loadSessions = async () => {
    try {
      const filters: any = { per_page: 100 };

      if (statusFilter !== 'all') {
        filters.completed = statusFilter === 'completed';
      }

      if (scanTypeFilter !== 'all') {
        filters.scan_type = scanTypeFilter;
      }

      if (successFilter !== 'all') {
        if (successFilter === 'high') filters.success_rate_min = 95;
        else if (successFilter === 'medium') filters.success_rate_min = 80;
      }

      const response = await scanService.getScanSessions(filters);
      setSessions(response.data);
    } catch (error) {
      console.error('Error loading scan sessions:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await loadSessions();
    setRefreshing(false);
  }, [statusFilter, scanTypeFilter, successFilter]);

  // Filter by search query
  const filteredSessions = useMemo(() => {
    if (!searchQuery.trim()) return sessions;

    const query = searchQuery.toLowerCase();
    return sessions.filter(session =>
      session.session_id.toLowerCase().includes(query) ||
      session.vehicle.license_plate.toLowerCase().includes(query) ||
      session.depot.depot_name.toLowerCase().includes(query)
    );
  }, [sessions, searchQuery]);

  // Calculate filter counts
  const filterCounts = useMemo(() => {
    return {
      all: sessions.length,
      completed: sessions.filter(s => s.end_time).length,
      in_progress: sessions.filter(s => !s.end_time).length,
    };
  }, [sessions]);

  const getSuccessRateColor = (rate: number): string => {
    if (rate >= 95) return "#34C759";
    if (rate >= 80) return "#FF9500";
    return "#FF3B30";
  };

  const formatDateTime = (dateStr: string): string => {
    const date = new Date(dateStr);
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const month = months[date.getMonth()];
    const day = date.getDate();
    let hours = date.getHours();
    const minutes = date.getMinutes();
    const ampm = hours >= 12 ? 'PM' : 'AM';
    hours = hours % 12;
    hours = hours ? hours : 12;
    const minutesStr = minutes < 10 ? '0' + minutes : minutes;
    return `${month} ${day} at ${hours}:${minutesStr} ${ampm}`;
  };

  const getSyncStatusColor = (status: string): string => {
    switch (status?.toLowerCase()) {
      case 'synced':
        return '#34C759';
      case 'pending':
        return '#FF9500';
      case 'cancelled':
        return '#999';
      default:
        return '#999';
    }
  };

  const renderSessionCard = useCallback(({ item: session }: { item: any }) => {
    const successRate = session.read_success_rate || 0;
    const statusColor = getSuccessRateColor(successRate);
    const isCompleted = !!session.end_time;
    const syncStatusColor = getSyncStatusColor(session.sync_status);

    return (
      <TouchableOpacity
        style={styles.sessionCard}
        onPress={() => router.push(`/scan-session-details?session_id=${session.session_id}`)}
        activeOpacity={0.7}
      >
        <View style={styles.cardHeader}>
          <View style={styles.cardHeaderLeft}>
            <IconSymbol
              name={isCompleted ? "checkmark.circle.fill" : "clock.fill"}
              size={20}
              color={isCompleted ? "#34C759" : "#FF9500"}
            />
            <Text style={styles.sessionId}>{session.session_id}</Text>
          </View>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <View style={[styles.syncBadge, { backgroundColor: syncStatusColor + '20' }]}>
              <Text style={[styles.syncText, { color: syncStatusColor }]}>
                {session.sync_status || 'pending'}
              </Text>
            </View>
            <View style={[styles.successBadge, { backgroundColor: statusColor + '20' }]}>
              <Text style={[styles.successText, { color: statusColor }]}>
                {successRate.toFixed(0)}%
              </Text>
            </View>
          </View>
        </View>

        <View style={styles.cardContent}>
          <View style={styles.infoRow}>
            <IconSymbol name="car.fill" size={16} color="#666" />
            <Text style={styles.infoText}>{session.vehicle.license_plate}</Text>
          </View>

          <View style={styles.infoRow}>
            <IconSymbol name="building.2.fill" size={16} color="#666" />
            <Text style={styles.infoText}>{session.depot.depot_name}</Text>
          </View>

          <View style={styles.infoRow}>
            <IconSymbol name="tag.fill" size={16} color="#666" />
            <Text style={styles.infoText}>
              {session.scan_type.charAt(0).toUpperCase() + session.scan_type.slice(1)}
            </Text>
          </View>

          <View style={styles.infoRow}>
            <IconSymbol name="clock" size={16} color="#666" />
            <Text style={styles.infoText}>{formatDateTime(session.start_time)}</Text>
          </View>
        </View>

        <View style={styles.cardFooter}>
          <View style={styles.statsRow}>
            <View style={styles.statItem}>
              <Text style={styles.statValue}>{session.expected_tire_count}</Text>
              <Text style={styles.statLabel}>Expected</Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.statItem}>
              <Text style={styles.statValue}>{session.actual_read_count}</Text>
              <Text style={styles.statLabel}>Read</Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.statItem}>
              <Text style={[styles.statValue, { color: session.exceptions_count > 0 ? '#FF3B30' : '#34C759' }]}>
                {session.exceptions_count}
              </Text>
              <Text style={styles.statLabel}>Exceptions</Text>
            </View>
          </View>
        </View>

        <View style={styles.chevronContainer}>
          <IconSymbol name="chevron.right" size={16} color="#999" />
        </View>
      </TouchableOpacity>
    );
  }, []);

  const ListHeaderComponent = useCallback(() => (
    <>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Scan Sessions</Text>
        <View style={styles.statsRow}>
          <View style={styles.statBadge}>
            <Text style={styles.statBadgeLabel}>Total:</Text>
            <Text style={styles.statBadgeValue}>{filterCounts.all}</Text>
          </View>
        </View>
      </View>

      {/* Search Bar */}
      <View style={styles.searchContainer}>
        <View style={styles.searchBar}>
          <IconSymbol name="magnifyingglass" size={20} color="#999" />
          <TextInput
            style={styles.searchInput}
            placeholder="Search by session ID, vehicle, depot..."
            placeholderTextColor="#999"
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
          {searchQuery.length > 0 && (
            <TouchableOpacity onPress={() => setSearchQuery('')}>
              <IconSymbol name="xmark.circle.fill" size={20} color="#999" />
            </TouchableOpacity>
          )}
        </View>
      </View>

      {/* Status Filters */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.filterContainer}
        contentContainerStyle={styles.filterContent}
      >
        {[
          { key: 'all' as StatusFilter, label: 'All', count: filterCounts.all },
          { key: 'completed' as StatusFilter, label: 'Completed', count: filterCounts.completed },
          { key: 'in_progress' as StatusFilter, label: 'In Progress', count: filterCounts.in_progress },
        ].map((filter) => (
          <TouchableOpacity
            key={filter.key}
            style={[
              styles.filterChip,
              statusFilter === filter.key && styles.filterChipActive,
            ]}
            onPress={() => setStatusFilter(filter.key)}
            activeOpacity={0.7}
          >
            <Text
              style={[
                styles.filterChipText,
                statusFilter === filter.key && styles.filterChipTextActive,
              ]}
            >
              {filter.label}
            </Text>
            <View
              style={[
                styles.filterChipBadge,
                statusFilter === filter.key && styles.filterChipBadgeActive,
              ]}
            >
              <Text
                style={[
                  styles.filterChipBadgeText,
                  statusFilter === filter.key && styles.filterChipBadgeTextActive,
                ]}
              >
                {filter.count}
              </Text>
            </View>
          </TouchableOpacity>
        ))}
      </ScrollView>

      {/* Scan Type Filters */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.filterContainer}
        contentContainerStyle={styles.filterContent}
      >
        {[
          { key: 'all' as ScanTypeFilter, label: 'All Types' },
          { key: 'entry' as ScanTypeFilter, label: 'Entry' },
          { key: 'exit' as ScanTypeFilter, label: 'Exit' },
          { key: 'inspection' as ScanTypeFilter, label: 'Inspection' },
          { key: 'maintenance' as ScanTypeFilter, label: 'Maintenance' },
          { key: 'routine' as ScanTypeFilter, label: 'Routine' },
        ].map((filter) => (
          <TouchableOpacity
            key={filter.key}
            style={[
              styles.typeChip,
              scanTypeFilter === filter.key && styles.typeChipActive,
            ]}
            onPress={() => setScanTypeFilter(filter.key)}
            activeOpacity={0.7}
          >
            <Text
              style={[
                styles.typeChipText,
                scanTypeFilter === filter.key && styles.typeChipTextActive,
              ]}
            >
              {filter.label}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      {/* Success Rate Filters */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.filterContainer}
        contentContainerStyle={styles.filterContent}
      >
        {[
          { key: 'all' as SuccessFilter, label: 'All Success Rates', color: '#999' },
          { key: 'high' as SuccessFilter, label: '≥95% (High)', color: '#34C759' },
          { key: 'medium' as SuccessFilter, label: '80-94% (Medium)', color: '#FF9500' },
          { key: 'low' as SuccessFilter, label: '<80% (Low)', color: '#FF3B30' },
        ].map((filter) => (
          <TouchableOpacity
            key={filter.key}
            style={[
              styles.successChip,
              successFilter === filter.key && { backgroundColor: filter.color + '20', borderColor: filter.color },
            ]}
            onPress={() => setSuccessFilter(filter.key)}
            activeOpacity={0.7}
          >
            <Text
              style={[
                styles.successChipText,
                successFilter === filter.key && { color: filter.color },
              ]}
            >
              {filter.label}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>
    </>
  ), [searchQuery, statusFilter, scanTypeFilter, successFilter, filterCounts]);

  if (isLoading) {
    return (
      <>
        <Stack.Screen options={{ headerShown: false }} />
        <SafeAreaView style={styles.container} edges={["top"]}>
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color="#6366F1" />
            <Text style={styles.loadingText}>Loading scan sessions...</Text>
          </View>
        </SafeAreaView>
      </>
    );
  }

  return (
    <>
      <Stack.Screen options={{ headerShown: false }} />
      <SafeAreaView style={styles.container} edges={["top"]}>
        <FlatList
          data={filteredSessions}
          renderItem={renderSessionCard}
          keyExtractor={(item) => item.session_id}
          ListHeaderComponent={ListHeaderComponent}
          contentContainerStyle={styles.listContent}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
          showsVerticalScrollIndicator={false}
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <IconSymbol name="tray" size={48} color="#999" />
              <Text style={styles.emptyText}>No scan sessions found</Text>
              <Text style={styles.emptySubtext}>
                {searchQuery ? 'Try adjusting your search or filters' : 'Start a new scan session'}
              </Text>
            </View>
          }
        />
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
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 12,
    backgroundColor: "#fff",
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: "700",
    color: "#1a1a1a",
  },
  statsRow: {
    flexDirection: "row",
    gap: 8,
  },
  statBadge: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#f0f0f0",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    gap: 4,
  },
  statBadgeLabel: {
    fontSize: 13,
    color: "#666",
  },
  statBadgeValue: {
    fontSize: 14,
    fontWeight: "700",
    color: "#1a1a1a",
  },
  searchContainer: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: "#fff",
  },
  searchBar: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#f0f0f0",
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    gap: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 15,
    color: "#1a1a1a",
  },
  filterContainer: {
    backgroundColor: "#fff",
    paddingBottom: 12,
  },
  filterContent: {
    paddingHorizontal: 16,
    gap: 8,
  },
  filterChip: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#f0f0f0",
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    gap: 8,
  },
  filterChipActive: {
    backgroundColor: "#6366F1",
  },
  filterChipText: {
    fontSize: 14,
    fontWeight: "600",
    color: "#666",
  },
  filterChipTextActive: {
    color: "#fff",
  },
  filterChipBadge: {
    backgroundColor: "#fff",
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 10,
  },
  filterChipBadgeActive: {
    backgroundColor: "rgba(255, 255, 255, 0.3)",
  },
  filterChipBadgeText: {
    fontSize: 12,
    fontWeight: "700",
    color: "#1a1a1a",
  },
  filterChipBadgeTextActive: {
    color: "#fff",
  },
  typeChip: {
    backgroundColor: "#f0f0f0",
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
  },
  typeChipActive: {
    backgroundColor: "#FF9500",
  },
  typeChipText: {
    fontSize: 13,
    fontWeight: "600",
    color: "#666",
  },
  typeChipTextActive: {
    color: "#fff",
  },
  successChip: {
    backgroundColor: "#f0f0f0",
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 2,
    borderColor: "transparent",
  },
  successChipText: {
    fontSize: 13,
    fontWeight: "600",
    color: "#666",
  },
  listContent: {
    paddingBottom: 20,
  },
  sessionCard: {
    backgroundColor: "#fff",
    marginHorizontal: 16,
    marginTop: 12,
    borderRadius: 12,
    padding: 14,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
    position: "relative",
  },
  cardHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 12,
    paddingRight: 24,
  },
  cardHeaderLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  sessionId: {
    fontSize: 14,
    fontWeight: "700",
    color: "#1a1a1a",
  },
  successBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  successText: {
    fontSize: 13,
    fontWeight: "700",
  },
  syncBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  syncText: {
    fontSize: 11,
    fontWeight: "700",
    textTransform: "capitalize",
  },
  cardContent: {
    gap: 8,
    marginBottom: 12,
  },
  infoRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  infoText: {
    fontSize: 14,
    color: "#666",
  },
  cardFooter: {
    borderTopWidth: 1,
    borderTopColor: "#f0f0f0",
    paddingTop: 12,
  },
  statsRow: {
    flexDirection: "row",
    justifyContent: "space-around",
    alignItems: "center",
  },
  statItem: {
    alignItems: "center",
    flex: 1,
  },
  statValue: {
    fontSize: 20,
    fontWeight: "700",
    color: "#1a1a1a",
    marginBottom: 2,
  },
  statLabel: {
    fontSize: 12,
    color: "#999",
  },
  statDivider: {
    width: 1,
    height: 30,
    backgroundColor: "#e0e0e0",
  },
  chevronContainer: {
    position: "absolute",
    right: 14,
    top: "50%",
    transform: [{ translateY: -8 }],
  },
  emptyContainer: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 60,
    paddingHorizontal: 40,
  },
  emptyText: {
    fontSize: 18,
    fontWeight: "600",
    color: "#1a1a1a",
    marginTop: 16,
    marginBottom: 8,
  },
  emptySubtext: {
    fontSize: 14,
    color: "#999",
    textAlign: "center",
  },
});
