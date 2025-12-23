import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  SafeAreaView,
  TextInput,
  FlatList,
  RefreshControl,
  ActivityIndicator,
} from 'react-native';
import { IconSymbol } from '@/components/ui/icon-symbol';
import { router } from 'expo-router';
import { vehicleService, Vehicle } from '@/services/vehicle.service';
import { useAuth } from '@/contexts/AuthContext';

type StatusType = 'all' | 'active' | 'warning' | 'locked' | 'maintenance' | 'retired';

export default function VehiclesScreen() {
  const { isAuthenticated } = useAuth();
  const [allVehicles, setAllVehicles] = useState<Vehicle[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterStatus, setFilterStatus] = useState<StatusType>('all');
  const [isLoading, setIsLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    if (isAuthenticated) {
      loadVehicles();
    }
  }, [isAuthenticated]);

  // Debounced search - only search via API
  useEffect(() => {
    if (!isAuthenticated) return;
    if (!searchQuery.trim()) return;

    const timer = setTimeout(() => {
      searchVehiclesFromAPI();
    }, 300);

    return () => clearTimeout(timer);
  }, [searchQuery]);

  const loadVehicles = async () => {
    try {
      const response = await vehicleService.getVehicles({ per_page: 500 });
      setAllVehicles(response.data);
    } catch (error) {
      console.error('Error loading vehicles:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const searchVehiclesFromAPI = async () => {
    try {
      const response = await vehicleService.getVehicles({
        search: searchQuery.trim(),
        per_page: 500,
      });
      setAllVehicles(response.data);
    } catch (error) {
      console.error('Error searching vehicles:', error);
    }
  };

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    setSearchQuery(''); // Clear search on refresh
    await loadVehicles();
    setRefreshing(false);
  }, []);

  // Filter vehicles client-side for accurate counts
  const filteredVehicles = useMemo(() => {
    let filtered = allVehicles;

    // Apply status filter
    if (filterStatus !== 'all') {
      filtered = filtered.filter(v => v.status === filterStatus);
    }

    return filtered;
  }, [allVehicles, filterStatus]);

  // Calculate filter counts from ALL vehicles
  const filterCounts = useMemo(() => {
    return {
      all: allVehicles.length,
      active: allVehicles.filter(v => v.status === 'active').length,
      warning: allVehicles.filter(v => v.status === 'warning').length,
      locked: allVehicles.filter(v => v.status === 'locked').length,
      maintenance: allVehicles.filter(v => v.status === 'maintenance').length,
      retired: allVehicles.filter(v => v.status === 'retired').length,
    };
  }, [allVehicles]);

  const getStatusColor = (status: string) => {
    switch (status.toLowerCase()) {
      case 'active':
        return '#34C759';
      case 'warning':
        return '#FF9500';
      case 'locked':
        return '#FF3B30';
      case 'maintenance':
        return '#5856D6';
      case 'retired':
        return '#8E8E93';
      case 'inactive':
        return '#999';
      default:
        return '#999';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status.toLowerCase()) {
      case 'active':
        return 'checkmark.circle.fill';
      case 'warning':
        return 'exclamationmark.triangle.fill';
      case 'locked':
        return 'lock.fill';
      case 'maintenance':
        return 'wrench.fill';
      case 'retired':
        return 'arrow.down.circle.fill';
      case 'inactive':
        return 'circle.fill';
      default:
        return 'circle.fill';
    }
  };

  const renderVehicleCard = useCallback(({ item: vehicle }: { item: Vehicle }) => (
    <TouchableOpacity
      style={styles.vehicleCard}
      activeOpacity={0.7}
      onPress={() => {
        // Navigate to vehicle details
        // router.push(`/vehicles/${vehicle.vehicle_id}`);
      }}
    >
      <View style={styles.vehicleHeader}>
        <View style={styles.vehicleHeaderLeft}>
          <View style={[styles.statusDot, { backgroundColor: getStatusColor(vehicle.status) }]} />
          <Text style={styles.licensePlate}>{vehicle.license_plate}</Text>
        </View>
        {vehicle.exceptions > 0 && (
          <View style={styles.exceptionBadge}>
            <IconSymbol name="exclamationmark" size={12} color="#fff" />
            <Text style={styles.exceptionBadgeText}>{vehicle.exceptions}</Text>
          </View>
        )}
      </View>

      <View style={styles.vehicleInfo}>
        <View style={styles.infoRow}>
          <IconSymbol name="car.fill" size={16} color="#666" />
          <Text style={styles.infoText}>
            {vehicle.vehicle_type || 'Unknown'} {vehicle.make && `- ${vehicle.make}`} {vehicle.model}
          </Text>
        </View>
        {vehicle.depot && (
          <View style={styles.infoRow}>
            <IconSymbol name="location.fill" size={16} color="#666" />
            <Text style={styles.infoText}>{vehicle.depot.depot_name}</Text>
          </View>
        )}
      </View>

      <View style={styles.vehicleFooter}>
        <View style={styles.tireInfo}>
          <IconSymbol name="circle.grid.3x3.fill" size={16} color="#007AFF" />
          <Text style={styles.tireCount}>{vehicle.expected_tire_count} Tires</Text>
        </View>
        {vehicle.template && (
          <Text style={styles.templateText}>{vehicle.template.template_name}</Text>
        )}
      </View>

      <View style={[styles.statusBar, { backgroundColor: getStatusColor(vehicle.status) + '20' }]}>
        <IconSymbol name={getStatusIcon(vehicle.status) as any} size={16} color={getStatusColor(vehicle.status)} />
        <Text style={[styles.statusText, { color: getStatusColor(vehicle.status) }]}>
          {vehicle.status.charAt(0).toUpperCase() + vehicle.status.slice(1)}
        </Text>
      </View>
    </TouchableOpacity>
  ), []);

  const ListHeaderComponent = useCallback(() => (
    <>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Vehicles</Text>
        <View style={styles.statsRow}>
          <View style={styles.statBadge}>
            <Text style={styles.statLabel}>Total:</Text>
            <Text style={styles.statValue}>{filterCounts.all}</Text>
          </View>
          <View style={[styles.statBadge, { backgroundColor: '#FFF3CD' }]}>
            <Text style={styles.statLabel}>Alerts:</Text>
            <Text style={[styles.statValue, { color: '#FF9500' }]}>
              {allVehicles.filter(v => v.exceptions > 0).length}
            </Text>
          </View>
        </View>
      </View>

      {/* Search Bar */}
      <View style={styles.searchContainer}>
        <View style={styles.searchBar}>
          <IconSymbol name="magnifyingglass" size={20} color="#999" />
          <TextInput
            style={styles.searchInput}
            placeholder="Search by license, type, or depot"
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
          { key: 'all' as StatusType, label: 'All', count: filterCounts.all },
          { key: 'active' as StatusType, label: 'Active', count: filterCounts.active },
          { key: 'warning' as StatusType, label: 'Warning', count: filterCounts.warning },
          { key: 'locked' as StatusType, label: 'Locked', count: filterCounts.locked },
          { key: 'maintenance' as StatusType, label: 'Maintenance', count: filterCounts.maintenance },
          { key: 'retired' as StatusType, label: 'Retired', count: filterCounts.retired },
        ].map((filter) => (
          <TouchableOpacity
            key={filter.key}
            style={[
              styles.filterChip,
              filterStatus === filter.key && styles.filterChipActive,
            ]}
            onPress={() => setFilterStatus(filter.key)}
          >
            <Text
              style={[
                styles.filterChipText,
                filterStatus === filter.key && styles.filterChipTextActive,
              ]}
            >
              {filter.label}
            </Text>
            <View style={[
              styles.filterBadge,
              filterStatus === filter.key && styles.filterBadgeActive,
            ]}>
              <Text style={[
                styles.filterBadgeText,
                filterStatus === filter.key && styles.filterBadgeTextActive,
              ]}>
                {filter.count}
              </Text>
            </View>
          </TouchableOpacity>
        ))}
      </ScrollView>
    </>
  ), [filterCounts, searchQuery, filterStatus, allVehicles]);

  const ListEmptyComponent = useCallback(() => (
    <View style={styles.emptyState}>
      <IconSymbol name="car.fill" size={64} color="#ddd" />
      <Text style={styles.emptyText}>No vehicles found</Text>
      <Text style={styles.emptySubtext}>
        {searchQuery ? 'Try adjusting your search' : 'No vehicles available'}
      </Text>
    </View>
  ), [searchQuery]);

  if (isLoading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#6366F1" />
          <Text style={styles.loadingText}>Loading vehicles...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <FlatList
        data={filteredVehicles}
        renderItem={renderVehicleCard}
        keyExtractor={(item) => item.vehicle_id}
        ListHeaderComponent={ListHeaderComponent}
        ListEmptyComponent={ListEmptyComponent}
        contentContainerStyle={styles.listContentContainer}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor="#6366F1"
          />
        }
        // Performance optimizations
        removeClippedSubviews={true}
        maxToRenderPerBatch={10}
        updateCellsBatchingPeriod={50}
        initialNumToRender={10}
        windowSize={10}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8f9fa',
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
  listContentContainer: {
    paddingBottom: 20,
  },
  header: {
    padding: 20,
    paddingTop: 10,
  },
  headerTitle: {
    fontSize: 32,
    fontWeight: '700',
    color: '#1a1a1a',
    marginBottom: 12,
  },
  statsRow: {
    flexDirection: 'row',
    gap: 12,
  },
  statBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#E8F5E9',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    gap: 6,
  },
  statLabel: {
    fontSize: 14,
    color: '#666',
    fontWeight: '500',
  },
  statValue: {
    fontSize: 16,
    color: '#34C759',
    fontWeight: '700',
  },
  searchContainer: {
    paddingHorizontal: 20,
    marginBottom: 12,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    borderRadius: 12,
    paddingHorizontal: 16,
    height: 48,
    gap: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  searchInput: {
    flex: 1,
    fontSize: 16,
    color: '#1a1a1a',
  },
  filterContainer: {
    maxHeight: 44,
    marginBottom: 12,
  },
  filterContent: {
    paddingHorizontal: 20,
    gap: 8,
  },
  filterChip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 6,
    borderRadius: 16,
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#ddd',
    gap: 8,
  },
  filterChipActive: {
    backgroundColor: '#6366F1',
    borderColor: '#6366F1',
  },
  filterChipText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#666',
  },
  filterChipTextActive: {
    color: '#fff',
  },
  filterBadge: {
    backgroundColor: '#f0f0f0',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 10,
    minWidth: 24,
    alignItems: 'center',
  },
  filterBadgeActive: {
    backgroundColor: 'rgba(255, 255, 255, 0.3)',
  },
  filterBadgeText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#666',
  },
  filterBadgeTextActive: {
    color: '#fff',
  },
  vehicleCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    marginHorizontal: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
  },
  vehicleHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  vehicleHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  statusDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
  },
  licensePlate: {
    fontSize: 20,
    fontWeight: '700',
    color: '#1a1a1a',
  },
  exceptionBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FF3B30',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    gap: 4,
  },
  exceptionBadgeText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '700',
  },
  vehicleInfo: {
    marginBottom: 12,
    gap: 8,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  infoText: {
    fontSize: 14,
    color: '#666',
    flex: 1,
  },
  vehicleFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#f0f0f0',
    marginBottom: 12,
  },
  tireInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  tireCount: {
    fontSize: 14,
    fontWeight: '600',
    color: '#007AFF',
  },
  templateText: {
    fontSize: 12,
    color: '#999',
  },
  statusBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 8,
    borderRadius: 8,
  },
  statusText: {
    fontSize: 14,
    fontWeight: '600',
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
  },
  emptyText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#666',
    marginTop: 16,
  },
  emptySubtext: {
    fontSize: 14,
    color: '#999',
    marginTop: 8,
  },
});
