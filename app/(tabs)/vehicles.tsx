import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  FlatList,
  RefreshControl,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { IconSymbol, StatusBadge, EmptyState, ListSkeleton } from '@/components/ui';
import { router } from 'expo-router';
import { vehicleService, Vehicle } from '@/services/vehicle.service';
import { useAuth } from '@/contexts/AuthContext';
import { COLORS, SPACING, TYPOGRAPHY, BORDER_RADIUS, SHADOWS } from '@/constants/design-system';
import { logger } from '@/utils/logger';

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
      logger.error('Error loading vehicles', error);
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
      logger.error('Error searching vehicles', error);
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

  const renderVehicleCard = useCallback(({ item: vehicle }: { item: Vehicle }) => (
    <TouchableOpacity
      style={styles.vehicleCard}
      activeOpacity={0.7}
      onPress={() => {
        router.push(`/vehicle-details?vehicle_id=${vehicle.vehicle_id}`);
      }}
    >
      <View style={styles.vehicleHeader}>
        <View style={styles.vehicleHeaderLeft}>
          <Text style={styles.licensePlate}>{vehicle.license_plate}</Text>
        </View>
        <View style={styles.badgeRow}>
          <StatusBadge status={vehicle.status as any} size="small" />
          {vehicle.exceptions > 0 && (
            <View style={styles.exceptionBadge}>
              <IconSymbol name="exclamationmark" size={12} color={COLORS.surface} />
              <Text style={styles.exceptionBadgeText}>{vehicle.exceptions}</Text>
            </View>
          )}
        </View>
      </View>

      <View style={styles.vehicleInfo}>
        <View style={styles.infoRow}>
          <IconSymbol name="car.fill" size={16} color={COLORS.text.secondary} />
          <Text style={styles.infoText}>
            {vehicle.vehicle_type || 'Unknown'} {vehicle.make && `- ${vehicle.make}`} {vehicle.model}
          </Text>
        </View>
        {vehicle.depot && (
          <View style={styles.infoRow}>
            <IconSymbol name="location.fill" size={16} color={COLORS.text.secondary} />
            <Text style={styles.infoText}>{vehicle.depot.depot_name}</Text>
          </View>
        )}
      </View>

      <View style={styles.vehicleFooter}>
        <View style={styles.tireInfo}>
          <IconSymbol name="circle.grid.3x3.fill" size={16} color={COLORS.primary[500]} />
          <Text style={styles.tireCount}>{vehicle.expected_tire_count} Tires</Text>
        </View>
        {vehicle.template && (
          <Text style={styles.templateText}>{vehicle.template.template_name}</Text>
        )}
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
          <View style={[styles.statBadge, { backgroundColor: COLORS.warning.light }]}>
            <Text style={styles.statLabel}>Alerts:</Text>
            <Text style={[styles.statValue, { color: COLORS.warning.main }]}>
              {allVehicles.filter(v => v.exceptions > 0).length}
            </Text>
          </View>
        </View>
      </View>

      {/* Search Bar */}
      <View style={styles.searchContainer}>
        <View style={styles.searchBar}>
          <IconSymbol name="magnifyingglass" size={20} color={COLORS.text.tertiary} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search by license, type, or depot"
            placeholderTextColor={COLORS.text.tertiary}
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
          {searchQuery.length > 0 && (
            <TouchableOpacity onPress={() => setSearchQuery('')}>
              <IconSymbol name="xmark.circle.fill" size={20} color={COLORS.text.tertiary} />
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
    <EmptyState
      icon="car.fill"
      title="No Vehicles Found"
      description={searchQuery ? 'Try adjusting your search' : 'No vehicles available'}
    />
  ), [searchQuery]);

  if (isLoading) {
    return (
      <SafeAreaView style={styles.container} edges={['top']}>
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Vehicles</Text>
        </View>
        <ListSkeleton count={6} />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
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
            tintColor={COLORS.primary[500]}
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
    backgroundColor: COLORS.background,
  },
  listContentContainer: {
    paddingBottom: SPACING.xl,
  },
  header: {
    padding: SPACING.xl,
    paddingTop: SPACING.sm,
  },
  headerTitle: {
    fontSize: TYPOGRAPHY.fontSize.xxxl,
    fontWeight: TYPOGRAPHY.fontWeight.bold,
    color: COLORS.text.primary,
    marginBottom: SPACING.md,
  },
  statsRow: {
    flexDirection: 'row',
    gap: SPACING.md,
  },
  statBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.success.light,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.xs,
    borderRadius: BORDER_RADIUS.md,
    gap: SPACING.xs,
  },
  statLabel: {
    fontSize: TYPOGRAPHY.fontSize.md,
    color: COLORS.text.secondary,
    fontWeight: TYPOGRAPHY.fontWeight.medium,
  },
  statValue: {
    fontSize: TYPOGRAPHY.fontSize.md,
    color: COLORS.success.main,
    fontWeight: TYPOGRAPHY.fontWeight.bold,
  },
  searchContainer: {
    paddingHorizontal: SPACING.xl,
    marginBottom: SPACING.md,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surface,
    borderRadius: BORDER_RADIUS.lg,
    paddingHorizontal: SPACING.lg,
    height: 48,
    gap: SPACING.md,
    ...SHADOWS.sm,
  },
  searchInput: {
    flex: 1,
    fontSize: TYPOGRAPHY.fontSize.md,
    color: COLORS.text.primary,
  },
  filterContainer: {
    maxHeight: 44,
    marginBottom: SPACING.md,
  },
  filterContent: {
    paddingHorizontal: SPACING.xl,
    gap: SPACING.sm,
  },
  filterChip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.xs,
    borderRadius: BORDER_RADIUS.lg,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: SPACING.sm,
  },
  filterChipActive: {
    backgroundColor: COLORS.primary[500],
    borderColor: COLORS.primary[500],
  },
  filterChipText: {
    fontSize: TYPOGRAPHY.fontSize.md,
    fontWeight: TYPOGRAPHY.fontWeight.semibold,
    color: COLORS.text.secondary,
  },
  filterChipTextActive: {
    color: COLORS.surface,
  },
  filterBadge: {
    backgroundColor: COLORS.gray[100],
    paddingHorizontal: SPACING.sm,
    paddingVertical: 2,
    borderRadius: BORDER_RADIUS.sm,
    minWidth: 24,
    alignItems: 'center',
  },
  filterBadgeActive: {
    backgroundColor: 'rgba(255, 255, 255, 0.3)',
  },
  filterBadgeText: {
    fontSize: TYPOGRAPHY.fontSize.sm,
    fontWeight: TYPOGRAPHY.fontWeight.bold,
    color: COLORS.text.secondary,
  },
  filterBadgeTextActive: {
    color: COLORS.surface,
  },
  vehicleCard: {
    backgroundColor: COLORS.surface,
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.lg,
    marginBottom: SPACING.md,
    marginHorizontal: SPACING.xl,
    ...SHADOWS.md,
  },
  vehicleHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.md,
  },
  vehicleHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    flex: 1,
  },
  badgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
  },
  licensePlate: {
    fontSize: TYPOGRAPHY.fontSize.xl,
    fontWeight: TYPOGRAPHY.fontWeight.bold,
    color: COLORS.text.primary,
  },
  exceptionBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.error.main,
    paddingHorizontal: SPACING.sm,
    paddingVertical: SPACING.xs,
    borderRadius: BORDER_RADIUS.lg,
    gap: SPACING.xs,
  },
  exceptionBadgeText: {
    color: COLORS.surface,
    fontSize: TYPOGRAPHY.fontSize.sm,
    fontWeight: TYPOGRAPHY.fontWeight.bold,
  },
  vehicleInfo: {
    marginBottom: SPACING.md,
    gap: SPACING.sm,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
  },
  infoText: {
    fontSize: TYPOGRAPHY.fontSize.md,
    color: COLORS.text.secondary,
    flex: 1,
  },
  vehicleFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: SPACING.md,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  tireInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.xs,
  },
  tireCount: {
    fontSize: TYPOGRAPHY.fontSize.md,
    fontWeight: TYPOGRAPHY.fontWeight.semibold,
    color: COLORS.primary[500],
  },
  templateText: {
    fontSize: TYPOGRAPHY.fontSize.sm,
    color: COLORS.text.tertiary,
  },
});
