import { IconSymbol } from "@/components/ui/icon-symbol";
import { useAuth } from "@/contexts/AuthContext";
import { useScanResults } from "@/contexts/ScanResultsContext";
import { hopelandRFID, type TagReadEvent } from "@/native/HopelandRFID";
import { CompleteScanResponse, scanService, ScanSession, TagRead } from "@/services/scan.service";
import { Vehicle, vehicleService } from "@/services/vehicle.service";
import { applyRFIDSettings } from "@/utils/rfid-settings";
import { router } from "expo-router";
import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Animated,
  Keyboard,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";

interface TirePosition {
  id: number;
  position: string;
  name: string;
  x: number;
  y: number;
}

interface ScannedTag {
  position_code: string;
  epc: string;
  tid?: string;
  rssi: number;
  timestamp: number;
}

export default function ScanScreen() {
  const { isAuthenticated, user } = useAuth();
  const { setResults } = useScanResults();
  const insets = useSafeAreaInsets();
  const [scanning, setScanning] = useState(false);
  const [isStarting, setIsStarting] = useState(false);
  const [isStopping, setIsStopping] = useState(false);
  const [scannedTires, setScannedTires] = useState<string[]>([]);
  const [scannedTags, setScannedTags] = useState<Map<string, ScannedTag>>(new Map());
  const [currentTire, setCurrentTire] = useState<string | null>(null);
  const [scanProgress, setScanProgress] = useState(0);
  const [pulseAnim] = useState(new Animated.Value(1));
  const [readerConnected, setReaderConnected] = useState(false);
  const [connectingReader, setConnectingReader] = useState(true);
  const [sessionId, setSessionId] = useState<string | null>(null);

  // Vehicle selection
  const [selectedVehicle, setSelectedVehicle] = useState<Vehicle | null>(null);
  const [vehicleSearch, setVehicleSearch] = useState("");
  const [searchResults, setSearchResults] = useState<Vehicle[]>([]);
  const [searching, setSearching] = useState(false);
  const [showResults, setShowResults] = useState(false);

  // Dynamic tire positions from API
  const [tirePositions, setTirePositions] = useState<TirePosition[]>([]);
  const [sessionData, setSessionData] = useState<ScanSession | null>(null);
  const sessionDataRef = useRef<ScanSession | null>(null);

  // Session results
  const [scanComplete, setScanComplete] = useState(false);

  // Use ref to track the latest scannedTags for the callback
  const scannedTagsRef = useRef<Map<string, ScannedTag>>(new Map());
  const scannedTiresRef = useRef<string[]>([]);
  const pendingTagReadsRef = useRef<TagRead[]>([]);
  const scannedEPCsRef = useRef<Set<string>>(new Set());

  // Update refs when state changes
  useEffect(() => {
    scannedTagsRef.current = scannedTags;
    scannedTiresRef.current = scannedTires;
    sessionDataRef.current = sessionData;
  }, [scannedTags, scannedTires, sessionData]);

  // Search for vehicles
  useEffect(() => {
    if (!isAuthenticated) return;
    if (!vehicleSearch.trim()) {
      setSearchResults([]);
      return;
    }

    const timer = setTimeout(async () => {
      setSearching(true);
      try {
        const response = await vehicleService.getVehicles({
          search: vehicleSearch.trim(),
          per_page: 10,
        });
        setSearchResults(response.data);
        setShowResults(true);
      } catch (error) {
        console.error("Error searching vehicles:", error);
      } finally {
        setSearching(false);
      }
    }, 300);

    return () => clearTimeout(timer);
  }, [vehicleSearch, isAuthenticated]);

  // Submit pending tag reads every 5 seconds
  useEffect(() => {
    if (!scanning || !sessionId) return;

    const interval = setInterval(async () => {
      if (pendingTagReadsRef.current.length > 0) {
        const tagsToSubmit = [...pendingTagReadsRef.current];
        pendingTagReadsRef.current = [];

        try {
          await scanService.submitTagReads(sessionId, tagsToSubmit);
          console.log(`Submitted ${tagsToSubmit.length} tag reads to API`);
        } catch (error) {
          console.error("Error submitting tag reads:", error);
          // Re-add failed tags to pending
          pendingTagReadsRef.current.push(...tagsToSubmit);
        }
      }
    }, 5000);

    return () => clearInterval(interval);
  }, [scanning, sessionId]);

  // Generate tire layout positions for visualization
  const generateTireLayout = (expectedPositions: any[]): TirePosition[] => {
    const positions: TirePosition[] = [];
    let id = 1;

    // Group by axle for positioning
    const axles = expectedPositions.reduce((acc, pos) => {
      const key = `${pos.axle_type}_${pos.axle_number}`;
      if (!acc[key]) acc[key] = [];
      acc[key].push(pos);
      return acc;
    }, {} as Record<string, any[]>);

    const axleKeys = Object.keys(axles).sort((a, b) => {
      const [typeA, numA] = a.split("_");
      const [typeB, numB] = b.split("_");
      const order = { "steer": 0, "drive": 1, "trailer": 2, "spare": 3 };
      return (order[typeA as keyof typeof order] || 0) - (order[typeB as keyof typeof order] || 0)
        || parseInt(numA) - parseInt(numB);
    });

    // Calculate positions
    let yOffset = 50;
    axleKeys.forEach((axleKey) => {
      const axleTires = axles[axleKey].sort((a, b) => a.display_order - b.display_order);
      const isSpare = axleKey.includes("spare");

      axleTires.forEach((tire, index) => {
        const totalTires = axleTires.length;
        let xPos: number;

        if (totalTires === 1) {
          xPos = 50; // Center
        } else if (totalTires === 2) {
          xPos = tire.side === "L" ? 28 : 72;
        } else if (totalTires === 4) {
          if (tire.side === "L") {
            xPos = tire.dual_position === "outer" ? 20 : 32;
          } else {
            xPos = tire.dual_position === "inner" ? 68 : 80;
          }
        } else {
          xPos = 20 + (index * (60 / (totalTires - 1)));
        }

        positions.push({
          id: id++,
          position: tire.position_code,
          name: `${tire.axle_type} ${tire.side} ${tire.dual_position || ""}`.trim(),
          x: xPos,
          y: isSpare ? 380 : yOffset,
        });
      });

      if (!isSpare) {
        yOffset += 70;
      }
    });

    return positions;
  };

  const selectVehicle = (vehicle: Vehicle) => {
    setSelectedVehicle(vehicle);
    setVehicleSearch("");
    setSearchResults([]);
    setShowResults(false);
    Keyboard.dismiss();
  };

  const startScan = useCallback(async () => {
    if (!readerConnected) {
      Alert.alert("Not Connected", "RFID reader is not connected. Please restart the app.");
      return;
    }

    if (!selectedVehicle) {
      Alert.alert("No Vehicle Selected", "Please select a vehicle before starting scan.");
      return;
    }

    setIsStarting(true);
    try {
      // Validate depot_id
      const depotId = selectedVehicle.depot?.depot_id || user?.depot_id;
      if (!depotId) {
        Alert.alert("Error", "Vehicle depot information is missing. Please select a different vehicle.");
        return;
      }

      // Start scan session with API
      const session = await scanService.startScanSession({
        vehicle_id: selectedVehicle.vehicle_id,
        depot_id: depotId,
        scan_type: "routine",
      });

      setSessionId(session.session_id);
      setSessionData(session);

      // Generate dynamic tire positions from API data
      if (session.expected_positions && session.expected_positions.length > 0) {
        const layout = generateTireLayout(session.expected_positions);
        setTirePositions(layout);
      } else {
        console.warn("No expected_positions returned from API");
      }

      setScannedTires([]);
      setScannedTags(new Map());
      setScanProgress(0);
      setCurrentTire(null);
      setScanComplete(false);
      pendingTagReadsRef.current = [];
      scannedEPCsRef.current = new Set();

      // Start RFID scan
      await hopelandRFID.startScan(session.session_id);
      setScanning(true);
    } catch (error: any) {
      console.error("Failed to start scan:", error);
      Alert.alert("Scan Error", error.message || "Failed to start scanning");
    } finally {
      setIsStarting(false);
    }
  }, [readerConnected, selectedVehicle, user]);

  const stopScan = useCallback(async () => {
    if (!sessionId) return;

    setIsStopping(true);
    try {
      const tagCount = await hopelandRFID.stopScan();
      setScanning(false);

      // Submit any remaining pending tag reads
      if (pendingTagReadsRef.current.length > 0) {
        await scanService.submitTagReads(sessionId, pendingTagReadsRef.current);
        pendingTagReadsRef.current = [];
      }

      // Complete scan session
      const results = await scanService.completeScanSession(sessionId);

      // Store results in context
      setResults(results, selectedVehicle?.vehicle_id || "");

      // Navigate to results screen
      router.push("/scan-results");

      // Reset state for next scan
      setScanComplete(false);
      setSelectedVehicle(null);
      setSessionId(null);
      setScannedTires([]);
      setScannedTags(new Map());
      setScanProgress(0);
    } catch (error: any) {
      console.error("Failed to stop scan:", error);
      Alert.alert("Error", error.message || "Failed to complete scan session");
      setScanning(false);
    } finally {
      setIsStopping(false);
    }
  }, [sessionId, selectedVehicle, router]);

  // Connect to RFID reader on mount
  useEffect(() => {
    let tagSubscription: any = null;
    let errorSubscription: any = null;

    const connectReader = async () => {
      setConnectingReader(true);
      try {
        const connected = await hopelandRFID.connect();
        setReaderConnected(connected);

        if (connected) {
          // Apply saved RFID settings after successful connection
          console.log("Applying saved RFID settings...");
          const applied = await applyRFIDSettings();
          if (applied) {
            console.log("✓ RFID settings applied successfully");
          } else {
            console.warn("⚠ Failed to apply some RFID settings, using defaults");
          }
        } else {
          console.warn("Could not connect to RFID reader");
        }
      } catch (error) {
        console.error("Failed to connect to RFID reader:", error);
        setReaderConnected(false);
      } finally {
        setConnectingReader(false);
      }
    };

    // Setup event listeners
    tagSubscription = hopelandRFID.onTagRead((event: TagReadEvent) => {
      console.log("Tag read event:", {
        epc: event.epc,
        tid: event.tid,
        rssi: event.rssi,
        timestamp: event.timestamp,
      });

      // Check if we've already scanned this EPC (prevent duplicates)
      if (scannedEPCsRef.current.has(event.epc)) {
        console.log(`Duplicate EPC detected: ${event.epc}, skipping...`);
        return;
      }

      // Check if EPC is already in pending submission queue
      const alreadyPending = pendingTagReadsRef.current.some(tag => tag.epc === event.epc);
      if (alreadyPending) {
        console.log(`EPC ${event.epc} already in pending queue, skipping...`);
        return;
      }

      // Mark EPC as scanned
      scannedEPCsRef.current.add(event.epc);

      // Try to find matching tire position by EPC from session data (for UI display)
      // Check if this EPC matches any installed tire
      // Use ref to get current session data (avoid stale closure)
      const currentSessionData = sessionDataRef.current;

      const expectedPosition = currentSessionData?.expected_positions?.find(pos => {
        return pos.installed_epc === event.epc;
      });

      const positionCode = expectedPosition?.position_code || `UNKNOWN-${scannedEPCsRef.current.size}`;
      const isKnownPosition = !!expectedPosition;

      // Add to pending tag reads for API submission with TID
      // Send position_code only if we found a match, otherwise undefined (backend will also look it up)
      pendingTagReadsRef.current.push({
        epc: event.epc,
        tid: event.tid,
        rssi: event.rssi,
        timestamp: event.timestamp,
        position_code: isKnownPosition ? positionCode : undefined,
      });

      setCurrentTire(positionCode);
      setTimeout(() => {
        setScannedTags((prev) => {
          const newMap = new Map(prev);
          newMap.set(positionCode, {
            position_code: positionCode,
            epc: event.epc,
            tid: event.tid,
            rssi: event.rssi,
            timestamp: event.timestamp,
          });
          return newMap;
        });
        setScannedTires((prev) => {
          // Double-check to prevent duplicates
          if (prev.includes(positionCode)) return prev;
          return [...prev, positionCode];
        });
        // Update progress based on unique tags scanned (not just expected positions)
        const totalExpected = currentSessionData?.vehicle.expected_tire_count || tirePositions.length || 22;
        const scannedCount = scannedEPCsRef.current.size;
        setScanProgress(Math.min((scannedCount / totalExpected) * 100, 100));
        setCurrentTire(null);
      }, 300);
    });

    errorSubscription = hopelandRFID.onError((error: Error) => {
      console.error("RFID reader error:", error);
      Alert.alert("Reader Error", error.message);
    });

    connectReader();

    return () => {
      tagSubscription?.remove();
      errorSubscription?.remove();
      hopelandRFID.disconnect().catch(console.error);
    };
  }, []);

  // Pulse animation when scanning
  useEffect(() => {
    if (scanning) {
      Animated.loop(
        Animated.sequence([
          Animated.timing(pulseAnim, {
            toValue: 1.2,
            duration: 500,
            useNativeDriver: true,
          }),
          Animated.timing(pulseAnim, {
            toValue: 1,
            duration: 500,
            useNativeDriver: true,
          }),
        ]),
      ).start();
    } else {
      pulseAnim.stopAnimation();
      pulseAnim.setValue(1);
    }
  }, [scanning]);

  const getTireStatus = (position: string) => {
    if (currentTire === position) return "scanning";
    if (scannedTires.includes(position)) return "scanned";
    return "pending";
  };

  const getTireColor = (status: string) => {
    switch (status) {
      case "scanning":
        return "#FF9500";
      case "scanned":
        return "#34C759";
      default:
        return "#ddd";
    }
  };

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
          <IconSymbol name="chevron.left" size={24} color="#007AFF" />
        </TouchableOpacity>
        <View style={styles.headerContent}>
          <Text style={styles.headerTitle}>RFID Scanner</Text>
          <View style={styles.headerSubtitleRow}>
            {connectingReader
              ? (
                <>
                  <ActivityIndicator size="small" color="#6366F1" style={{ marginRight: 6 }} />
                  <Text style={styles.headerSubtitle}>Connecting...</Text>
                </>
              )
              : (
                <>
                  <View
                    style={[
                      styles.connectionDot,
                      { backgroundColor: readerConnected ? "#34C759" : "#EF4444" },
                    ]}
                  />
                  <Text style={styles.headerSubtitle}>
                    {readerConnected ? "Reader Connected" : "Reader Disconnected"}
                  </Text>
                </>
              )}
          </View>
        </View>
        <View style={{ width: 44 }} />
      </View>

      <ScrollView showsVerticalScrollIndicator={false}>
        {/* Vehicle Selection */}
        {!scanning && !scanComplete && (
          <View style={styles.vehicleSelectSection}>
            <Text style={styles.sectionTitle}>Select Vehicle</Text>
            {selectedVehicle
              ? (
                <View style={styles.selectedVehicleCard}>
                  <View style={styles.selectedVehicleInfo}>
                    <IconSymbol name="car.fill" size={24} color="#6366F1" />
                    <View style={{ flex: 1, marginLeft: 12 }}>
                      <Text style={styles.selectedVehicleId}>{selectedVehicle.vehicle_id}</Text>
                      <Text style={styles.selectedVehiclePlate}>{selectedVehicle.license_plate}</Text>
                      <Text style={styles.selectedVehicleType}>
                        {selectedVehicle.vehicle_type} - {selectedVehicle.expected_tire_count} tires
                      </Text>
                    </View>
                  </View>
                  <TouchableOpacity onPress={() => setSelectedVehicle(null)} style={styles.changeButton}>
                    <Text style={styles.changeButtonText}>Change</Text>
                  </TouchableOpacity>
                </View>
              )
              : (
                <View>
                  <View style={styles.searchBar}>
                    <IconSymbol name="magnifyingglass" size={20} color="#999" />
                    <TextInput
                      style={styles.searchInput}
                      placeholder="Search by license plate..."
                      placeholderTextColor="#999"
                      value={vehicleSearch}
                      onChangeText={setVehicleSearch}
                      onFocus={() => setShowResults(true)}
                    />
                    {searching && <ActivityIndicator size="small" color="#6366F1" />}
                  </View>
                  {showResults && searchResults.length > 0 && (
                    <View style={styles.searchResults}>
                      {searchResults.map((vehicle) => (
                        <TouchableOpacity
                          key={vehicle.vehicle_id}
                          style={styles.searchResultItem}
                          onPress={() => selectVehicle(vehicle)}
                        >
                          <IconSymbol name="car.fill" size={20} color="#666" />
                          <View style={{ flex: 1, marginLeft: 12 }}>
                            <Text style={styles.resultId}>{vehicle.vehicle_id}</Text>
                            <Text style={styles.resultPlate}>{vehicle.license_plate}</Text>
                            <Text style={styles.resultType}>
                              {vehicle.vehicle_type} - {vehicle.expected_tire_count} tires
                            </Text>
                          </View>
                          <IconSymbol name="chevron.right" size={20} color="#999" />
                        </TouchableOpacity>
                      ))}
                    </View>
                  )}
                </View>
              )}
          </View>
        )}

        {/* Scan Progress */}
        {(scanning || scanComplete) && (
          <View style={styles.progressSection}>
            <View style={styles.progressHeader}>
              <Text style={styles.progressTitle}>Scan Progress</Text>
              <Text style={styles.progressText}>
                {scannedTires.length}/{selectedVehicle?.expected_tire_count || tirePositions.length}
              </Text>
            </View>
            <View style={styles.progressBarContainer}>
              <View style={[styles.progressBar, { width: `${scanProgress}%` }]} />
            </View>
            <Text style={styles.progressPercentage}>{scanProgress.toFixed(0)}%</Text>
          </View>
        )}

        {/* Scan Status */}
        {selectedVehicle && (
          <View style={styles.statusSection}>
            {scanning
              ? (
                <Animated.View
                  style={[
                    styles.scanningIndicator,
                    { transform: [{ scale: pulseAnim }] },
                  ]}
                >
                  <IconSymbol name="antenna.radiowaves.left.and.right" size={48} color="#007AFF" />
                </Animated.View>
              )
              : (
                <View style={styles.readyIndicator}>
                  <IconSymbol name="qrcode.viewfinder" size={48} color="#999" />
                </View>
              )}
            <Text style={styles.statusText}>
              {scanning
                ? currentTire
                  ? `Scanning ${currentTire}...`
                  : "Scanning active..."
                : scanComplete
                ? "Scan completed!"
                : "Ready to scan"}
            </Text>
          </View>
        )}

        {/* Vehicle Tire Layout - Only show when scanning or complete */}
        {(scanning || scanComplete) && tirePositions.length > 0 && (
          <View style={styles.vehicleSection}>
            <Text style={styles.sectionTitle}>Tire Layout</Text>
            <View style={styles.vehicleContainer}>
              {/* Truck outline */}
              <View style={styles.truckOutline}>
                <View style={styles.truckCab} />
                <View style={styles.truckBody} />
              </View>

              {/* Tire positions */}
              {tirePositions.map((tire) => {
                const status = getTireStatus(tire.position);
                return (
                  <View
                    key={tire.id}
                    style={[
                      styles.tirePosition,
                      {
                        left: `${tire.x}%`,
                        top: tire.y,
                      },
                    ]}
                  >
                    <View
                      style={[
                        styles.tireCircle,
                        {
                          backgroundColor: getTireColor(status),
                          borderColor: getTireColor(status),
                        },
                        status === "scanning" && styles.tireScanning,
                      ]}
                    >
                      {status === "scanned" && <IconSymbol name="checkmark" size={12} color="#fff" />}
                      {status === "scanning" && (
                        <IconSymbol name="antenna.radiowaves.left.and.right" size={12} color="#fff" />
                      )}
                    </View>
                    <Text style={styles.tireLabel}>{tire.position}</Text>
                  </View>
                );
              })}
            </View>
          </View>
        )}

        {/* Scan Results */}
        {scanComplete && scanResults && (
          <View style={styles.resultsSection}>
            <Text style={styles.sectionTitle}>Scan Results</Text>
            <View style={styles.metricsCard}>
              <View style={styles.metricRow}>
                <Text style={styles.metricLabel}>Success Rate:</Text>
                <Text
                  style={[styles.metricValue, {
                    color: scanResults.metrics.read_success_rate >= 95 ? "#34C759" : "#FF9500",
                  }]}
                >
                  {scanResults.metrics.read_success_rate}%
                </Text>
              </View>
              <View style={styles.metricRow}>
                <Text style={styles.metricLabel}>Scan Duration:</Text>
                <Text style={styles.metricValue}>{scanResults.metrics.scan_duration_seconds}s</Text>
              </View>
              <View style={styles.metricRow}>
                <Text style={styles.metricLabel}>Exceptions:</Text>
                <Text style={[styles.metricValue, { color: scanResults.exceptions?.length ? "#FF3B30" : "#34C759" }]}>
                  {scanResults.exceptions?.length || 0}
                </Text>
              </View>
            </View>
          </View>
        )}

        {/* Scanned Tires List */}
        {scannedTires.length > 0 && (
          <View style={styles.scannedSection}>
            <Text style={styles.sectionTitle}>Scanned Tires ({scannedTires.length})</Text>
            <View style={styles.scannedList}>
              {scannedTires.slice().reverse().slice(0, 5).map((positionCode) => {
                const tire = tirePositions.find((t) => t.position === positionCode);
                const tagData = scannedTags.get(positionCode);
                return (
                  <View key={positionCode} style={styles.scannedItem}>
                    <View style={styles.scannedIcon}>
                      <IconSymbol name="checkmark.circle.fill" size={24} color="#34C759" />
                    </View>
                    <View style={styles.scannedInfo}>
                      <Text style={styles.scannedPosition}>{positionCode}</Text>
                      <Text style={styles.scannedName}>{tire?.name || "Position"}</Text>
                      <Text style={styles.scannedTag}>
                        EPC: {tagData?.epc?.substring(0, 16)}...
                      </Text>
                      {tagData?.tid && (
                        <Text style={styles.scannedTag}>
                          TID: {tagData.tid.substring(0, 16)}...
                        </Text>
                      )}
                    </View>
                    <View style={styles.scannedSignal}>
                      <IconSymbol name="antenna.radiowaves.left.and.right" size={16} color="#007AFF" />
                      <Text style={styles.scannedRSSI}>
                        {tagData?.rssi ? `${tagData.rssi} dBm` : "-"}
                      </Text>
                    </View>
                  </View>
                );
              })}
            </View>
          </View>
        )}
      </ScrollView>

      {/* Scan Control Button */}
      <View style={[styles.controlSection, { paddingBottom: 14 }]}>
        <TouchableOpacity
          style={[
            styles.scanButton,
            scanning ? styles.scanButtonStop : styles.scanButtonStart,
            (!readerConnected || (!selectedVehicle && !scanning) || isStarting || isStopping)
            && styles.scanButtonDisabled,
          ]}
          onPress={scanning ? stopScan : startScan}
          activeOpacity={0.8}
          disabled={!readerConnected || (!selectedVehicle && !scanning) || isStarting || isStopping}
        >
          {(isStarting || isStopping) ? <ActivityIndicator size="small" color="#fff" /> : (
            <IconSymbol
              name={scanning ? "stop.circle.fill" : "play.circle.fill"}
              size={32}
              color="#fff"
            />
          )}
          <Text style={styles.scanButtonText}>
            {isStarting
              ? "Starting..."
              : isStopping
              ? "Ending Session..."
              : scanning
              ? "End Session"
              : !readerConnected
              ? "Reader Not Connected"
              : !selectedVehicle
              ? "Select Vehicle First"
              : "Start Session"}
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
  backButton: {
    width: 44,
    height: 44,
    justifyContent: "center",
    alignItems: "center",
  },
  headerContent: {
    alignItems: "center",
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: "#1a1a1a",
  },
  headerSubtitleRow: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 4,
  },
  connectionDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: 6,
  },
  headerSubtitle: {
    fontSize: 14,
    color: "#666",
  },
  vehicleSelectSection: {
    backgroundColor: "#fff",
    margin: 16,
    padding: 20,
    borderRadius: 16,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
  },
  selectedVehicleCard: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: "#F3F4F6",
    padding: 16,
    borderRadius: 12,
  },
  selectedVehicleInfo: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
  },
  selectedVehicleId: {
    fontSize: 18,
    fontWeight: "700",
    color: "#1a1a1a",
  },
  selectedVehiclePlate: {
    fontSize: 14,
    fontWeight: "600",
    color: "#6366F1",
    marginTop: 2,
  },
  selectedVehicleType: {
    fontSize: 14,
    color: "#666",
    marginTop: 2,
  },
  changeButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    backgroundColor: "#007AFF",
    borderRadius: 8,
  },
  changeButtonText: {
    color: "#fff",
    fontSize: 14,
    fontWeight: "600",
  },
  searchBar: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#F3F4F6",
    borderRadius: 12,
    paddingHorizontal: 16,
    height: 48,
    gap: 12,
  },
  searchInput: {
    flex: 1,
    fontSize: 16,
    color: "#1a1a1a",
  },
  searchResults: {
    marginTop: 12,
    backgroundColor: "#fff",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#E5E7EB",
    maxHeight: 300,
  },
  searchResultItem: {
    flexDirection: "row",
    alignItems: "center",
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: "#F3F4F6",
  },
  resultId: {
    fontSize: 16,
    fontWeight: "600",
    color: "#1a1a1a",
  },
  resultPlate: {
    fontSize: 14,
    fontWeight: "500",
    color: "#6366F1",
    marginTop: 2,
  },
  resultType: {
    fontSize: 13,
    color: "#666",
    marginTop: 2,
  },
  progressSection: {
    backgroundColor: "#fff",
    margin: 16,
    marginTop: 0,
    padding: 20,
    borderRadius: 16,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
  },
  progressHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
  },
  progressTitle: {
    fontSize: 16,
    fontWeight: "600",
    color: "#1a1a1a",
  },
  progressText: {
    fontSize: 20,
    fontWeight: "700",
    color: "#6366F1",
  },
  progressBarContainer: {
    height: 12,
    backgroundColor: "#f0f0f0",
    borderRadius: 6,
    overflow: "hidden",
  },
  progressBar: {
    height: "100%",
    backgroundColor: "#6366F1",
    borderRadius: 6,
  },
  progressPercentage: {
    fontSize: 14,
    color: "#666",
    marginTop: 8,
    textAlign: "center",
  },
  statusSection: {
    alignItems: "center",
    padding: 32,
  },
  scanningIndicator: {
    width: 96,
    height: 96,
    borderRadius: 48,
    backgroundColor: "#E0E7FF",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 16,
  },
  readyIndicator: {
    width: 96,
    height: 96,
    borderRadius: 48,
    backgroundColor: "#F3F4F6",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 16,
  },
  statusText: {
    fontSize: 16,
    fontWeight: "600",
    color: "#666",
  },
  vehicleSection: {
    paddingHorizontal: 16,
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: "#1a1a1a",
    marginBottom: 16,
  },
  vehicleContainer: {
    backgroundColor: "#fff",
    borderRadius: 16,
    padding: 20,
    height: 450,
    position: "relative",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
  },
  truckOutline: {
    position: "absolute",
    top: 20,
    left: "40%",
    width: "20%",
  },
  truckCab: {
    height: 30,
    backgroundColor: "#E5E7EB",
    borderTopLeftRadius: 8,
    borderTopRightRadius: 8,
  },
  truckBody: {
    height: 360,
    backgroundColor: "#E5E7EB",
    borderBottomLeftRadius: 8,
    borderBottomRightRadius: 8,
  },
  tirePosition: {
    position: "absolute",
    alignItems: "center",
  },
  tireCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    borderWidth: 2,
    justifyContent: "center",
    alignItems: "center",
  },
  tireScanning: {
    shadowColor: "#FF9500",
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.8,
    shadowRadius: 8,
    elevation: 8,
  },
  tireLabel: {
    fontSize: 9,
    fontWeight: "600",
    color: "#666",
    marginTop: 4,
  },
  resultsSection: {
    paddingHorizontal: 16,
    marginBottom: 24,
  },
  metricsCard: {
    backgroundColor: "#fff",
    borderRadius: 12,
    padding: 16,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
  },
  metricRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#F3F4F6",
  },
  metricLabel: {
    fontSize: 16,
    color: "#666",
  },
  metricValue: {
    fontSize: 18,
    fontWeight: "700",
  },
  scannedSection: {
    paddingHorizontal: 16,
    marginBottom: 24,
  },
  scannedList: {
    backgroundColor: "#fff",
    borderRadius: 12,
    overflow: "hidden",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
  },
  scannedItem: {
    flexDirection: "row",
    alignItems: "center",
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: "#f0f0f0",
  },
  scannedIcon: {
    marginRight: 12,
  },
  scannedInfo: {
    flex: 1,
  },
  scannedPosition: {
    fontSize: 16,
    fontWeight: "700",
    color: "#1a1a1a",
  },
  scannedName: {
    fontSize: 14,
    color: "#666",
    marginTop: 2,
  },
  scannedTag: {
    fontSize: 12,
    color: "#999",
    marginTop: 2,
    fontFamily: Platform.OS === "ios" ? "Courier" : "monospace",
  },
  scannedSignal: {
    alignItems: "flex-end",
  },
  scannedRSSI: {
    fontSize: 12,
    color: "#007AFF",
    marginTop: 4,
    fontFamily: Platform.OS === "ios" ? "Courier" : "monospace",
  },
  controlSection: {
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 0,
    backgroundColor: "#fff",
    borderTopWidth: 1,
    borderTopColor: "#f0f0f0",
  },
  scanButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 16,
    borderRadius: 12,
    gap: 12,
  },
  scanButtonStart: {
    backgroundColor: "#34C759",
  },
  scanButtonStop: {
    backgroundColor: "#FF3B30",
  },
  scanButtonDisabled: {
    backgroundColor: "#9CA3AF",
    opacity: 0.6,
  },
  scanButtonText: {
    fontSize: 18,
    fontWeight: "700",
    color: "#fff",
  },
  // Modal styles
  modalContainer: {
    flex: 1,
    backgroundColor: "#f8f9fa",
  },
  modalHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingVertical: 16,
    backgroundColor: "#fff",
    borderBottomWidth: 1,
    borderBottomColor: "#f0f0f0",
  },
  modalTitle: {
    fontSize: 24,
    fontWeight: "700",
    color: "#1a1a1a",
  },
  modalCloseButton: {
    padding: 4,
  },
  modalContent: {
    flex: 1,
    padding: 20,
  },
  successBanner: {
    alignItems: "center",
    padding: 32,
    borderRadius: 16,
    marginBottom: 24,
  },
  successTitle: {
    fontSize: 24,
    fontWeight: "700",
    marginTop: 16,
  },
  successSubtitle: {
    fontSize: 16,
    color: "#666",
    marginTop: 8,
  },
  modalSection: {
    marginBottom: 24,
  },
  modalSectionTitle: {
    fontSize: 18,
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
    padding: 16,
    borderRadius: 12,
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
  },
  metricCardLabel: {
    fontSize: 12,
    color: "#666",
    marginBottom: 8,
  },
  metricCardValue: {
    fontSize: 24,
    fontWeight: "700",
    color: "#1a1a1a",
  },
  exceptionCard: {
    backgroundColor: "#fff",
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
  },
  exceptionHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 12,
    gap: 8,
  },
  exceptionType: {
    flex: 1,
    fontSize: 16,
    fontWeight: "600",
    color: "#1a1a1a",
  },
  exceptionBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  exceptionBadgeText: {
    fontSize: 12,
    fontWeight: "600",
  },
  exceptionPosition: {
    fontSize: 14,
    color: "#666",
    marginBottom: 4,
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
    fontSize: 14,
    color: "#666",
  },
  confidenceValue: {
    fontSize: 14,
    fontWeight: "600",
  },
  alertCard: {
    backgroundColor: "#fff",
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
  },
  alertHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 12,
    gap: 8,
  },
  alertTitle: {
    flex: 1,
    fontSize: 16,
    fontWeight: "600",
    color: "#1a1a1a",
  },
  alertMessage: {
    fontSize: 14,
    color: "#666",
    marginBottom: 12,
    lineHeight: 20,
  },
  alertFooter: {
    flexDirection: "row",
    justifyContent: "flex-start",
  },
  severityBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  severityText: {
    fontSize: 12,
    fontWeight: "600",
  },
  workOrderCard: {
    backgroundColor: "#fff",
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
  },
  workOrderHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 12,
    gap: 8,
  },
  workOrderType: {
    flex: 1,
    fontSize: 16,
    fontWeight: "600",
    color: "#1a1a1a",
  },
  priorityBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  priorityText: {
    fontSize: 12,
    fontWeight: "600",
  },
  workOrderDescription: {
    fontSize: 14,
    color: "#666",
    marginBottom: 8,
  },
  workOrderId: {
    fontSize: 12,
    color: "#999",
    fontFamily: Platform.OS === "ios" ? "Courier" : "monospace",
  },
  modalActions: {
    flexDirection: "row",
    padding: 20,
    paddingBottom: Platform.OS === "ios" ? 32 : 20,
    backgroundColor: "#fff",
    borderTopWidth: 1,
    borderTopColor: "#f0f0f0",
    gap: 12,
  },
  modalActionButton: {
    flex: 1,
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: "center",
    backgroundColor: "#F3F4F6",
  },
  modalActionButtonPrimary: {
    backgroundColor: "#6366F1",
  },
  modalActionButtonText: {
    fontSize: 16,
    fontWeight: "600",
    color: "#1a1a1a",
  },
  modalActionButtonTextPrimary: {
    color: "#fff",
  },
});
