import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  SafeAreaView,
  TextInput,
} from 'react-native';
import { IconSymbol } from '@/components/ui/icon-symbol';
import { router } from 'expo-router';

const DUMMY_VEHICLES = [
  {
    id: 1,
    licensePlate: 'RUH-7845',
    type: 'Tractor Trailer',
    depot: 'Riyadh Central',
    tireCount: 22,
    status: 'active',
    lastScan: '2 hours ago',
    exceptions: 0,
  },
  {
    id: 2,
    licensePlate: 'JED-3421',
    type: 'Box Truck',
    depot: 'Jeddah North',
    tireCount: 10,
    status: 'warning',
    lastScan: '23 min ago',
    exceptions: 1,
  },
  {
    id: 3,
    licensePlate: 'DAM-5632',
    type: 'Flatbed Truck',
    depot: 'Dammam Port',
    tireCount: 18,
    status: 'active',
    lastScan: '1 hour ago',
    exceptions: 0,
  },
  {
    id: 4,
    licensePlate: 'RUH-9823',
    type: 'Semi Truck',
    depot: 'Riyadh Central',
    tireCount: 22,
    status: 'locked',
    lastScan: '2 hours ago',
    exceptions: 2,
  },
  {
    id: 5,
    licensePlate: 'JED-1234',
    type: 'Delivery Van',
    depot: 'Jeddah South',
    tireCount: 6,
    status: 'active',
    lastScan: '5 hours ago',
    exceptions: 0,
  },
  {
    id: 6,
    licensePlate: 'RUH-4567',
    type: 'Tractor Trailer',
    depot: 'Riyadh North',
    tireCount: 22,
    status: 'maintenance',
    lastScan: '1 day ago',
    exceptions: 0,
  },
];

export default function VehiclesScreen() {
  const [searchQuery, setSearchQuery] = useState('');
  const [filterStatus, setFilterStatus] = useState<string>('all');

  const filteredVehicles = DUMMY_VEHICLES.filter((vehicle) => {
    const matchesSearch =
      vehicle.licensePlate.toLowerCase().includes(searchQuery.toLowerCase()) ||
      vehicle.type.toLowerCase().includes(searchQuery.toLowerCase()) ||
      vehicle.depot.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesFilter = filterStatus === 'all' || vehicle.status === filterStatus;
    return matchesSearch && matchesFilter;
  });

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active':
        return '#34C759';
      case 'warning':
        return '#FF9500';
      case 'locked':
        return '#FF3B30';
      case 'maintenance':
        return '#5856D6';
      default:
        return '#999';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'active':
        return 'checkmark.circle.fill';
      case 'warning':
        return 'exclamationmark.triangle.fill';
      case 'locked':
        return 'lock.fill';
      case 'maintenance':
        return 'wrench.fill';
      default:
        return 'circle.fill';
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Vehicles</Text>
        <View style={styles.statsRow}>
          <View style={styles.statBadge}>
            <Text style={styles.statLabel}>Total:</Text>
            <Text style={styles.statValue}>{DUMMY_VEHICLES.length}</Text>
          </View>
          <View style={[styles.statBadge, { backgroundColor: '#FFF3CD' }]}>
            <Text style={styles.statLabel}>Alerts:</Text>
            <Text style={[styles.statValue, { color: '#FF9500' }]}>
              {DUMMY_VEHICLES.filter(v => v.exceptions > 0).length}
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
          { key: 'all', label: 'All', count: DUMMY_VEHICLES.length },
          { key: 'active', label: 'Active', count: DUMMY_VEHICLES.filter(v => v.status === 'active').length },
          { key: 'warning', label: 'Warning', count: DUMMY_VEHICLES.filter(v => v.status === 'warning').length },
          { key: 'locked', label: 'Locked', count: DUMMY_VEHICLES.filter(v => v.status === 'locked').length },
          { key: 'maintenance', label: 'Maintenance', count: DUMMY_VEHICLES.filter(v => v.status === 'maintenance').length },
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

      {/* Vehicle List */}
      <ScrollView
        style={styles.listContainer}
        showsVerticalScrollIndicator={false}
      >
        {filteredVehicles.map((vehicle) => (
          <TouchableOpacity
            key={vehicle.id}
            style={styles.vehicleCard}
            activeOpacity={0.7}
            onPress={() => router.push('/vehicle-details')}
          >
            <View style={styles.vehicleHeader}>
              <View style={styles.vehicleHeaderLeft}>
                <View style={[styles.statusDot, { backgroundColor: getStatusColor(vehicle.status) }]} />
                <Text style={styles.licensePlate}>{vehicle.licensePlate}</Text>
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
                <Text style={styles.infoText}>{vehicle.type}</Text>
              </View>
              <View style={styles.infoRow}>
                <IconSymbol name="location.fill" size={16} color="#666" />
                <Text style={styles.infoText}>{vehicle.depot}</Text>
              </View>
            </View>

            <View style={styles.vehicleFooter}>
              <View style={styles.tireInfo}>
                <IconSymbol name="circle.grid.3x3.fill" size={16} color="#007AFF" />
                <Text style={styles.tireCount}>{vehicle.tireCount} Tires</Text>
              </View>
              <View style={styles.lastScan}>
                <IconSymbol name="clock.fill" size={14} color="#999" />
                <Text style={styles.lastScanText}>{vehicle.lastScan}</Text>
              </View>
            </View>

            <View style={[styles.statusBar, { backgroundColor: getStatusColor(vehicle.status) + '20' }]}>
              <IconSymbol name={getStatusIcon(vehicle.status) as any} size={16} color={getStatusColor(vehicle.status)} />
              <Text style={[styles.statusText, { color: getStatusColor(vehicle.status) }]}>
                {vehicle.status.charAt(0).toUpperCase() + vehicle.status.slice(1)}
              </Text>
            </View>
          </TouchableOpacity>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8f9fa',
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
  listContainer: {
    flex: 1,
    paddingHorizontal: 20,
  },
  vehicleCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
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
  lastScan: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  lastScanText: {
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
});
