import { IconSymbol } from "@/components/ui/icon-symbol";
import { router } from "expo-router";
import React, { useEffect, useState } from "react";
import {
  Alert,
  Animated,
  Platform,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

const TIRE_POSITIONS = [
  // Front axle
  { id: 1, position: "FL", name: "Front Left Steer", x: 28, y: 50 },
  { id: 2, position: "FR", name: "Front Right Steer", x: 72, y: 50 },
  // Middle axle 1
  { id: 3, position: "ML1-O", name: "Mid Left 1 Outer", x: 20, y: 150 },
  { id: 4, position: "ML1-I", name: "Mid Left 1 Inner", x: 32, y: 150 },
  { id: 5, position: "MR1-I", name: "Mid Right 1 Inner", x: 68, y: 150 },
  { id: 6, position: "MR1-O", name: "Mid Right 1 Outer", x: 80, y: 150 },
  // Middle axle 2
  { id: 7, position: "ML2-O", name: "Mid Left 2 Outer", x: 20, y: 200 },
  { id: 8, position: "ML2-I", name: "Mid Left 2 Inner", x: 32, y: 200 },
  { id: 9, position: "MR2-I", name: "Mid Right 2 Inner", x: 68, y: 200 },
  { id: 10, position: "MR2-O", name: "Mid Right 2 Outer", x: 80, y: 200 },
  // Rear axle 1
  { id: 11, position: "RL1-O", name: "Rear Left 1 Outer", x: 20, y: 270 },
  { id: 12, position: "RL1-I", name: "Rear Left 1 Inner", x: 32, y: 270 },
  { id: 13, position: "RR1-I", name: "Rear Right 1 Inner", x: 68, y: 270 },
  { id: 14, position: "RR1-O", name: "Rear Right 1 Outer", x: 80, y: 270 },
  // Rear axle 2
  { id: 15, position: "RL2-O", name: "Rear Left 2 Outer", x: 20, y: 320 },
  { id: 16, position: "RL2-I", name: "Rear Left 2 Inner", x: 32, y: 320 },
  { id: 17, position: "RR2-I", name: "Rear Right 2 Inner", x: 68, y: 320 },
  { id: 18, position: "RR2-O", name: "Rear Right 2 Outer", x: 80, y: 320 },
  // Spares
  { id: 19, position: "SP1", name: "Spare 1", x: 17, y: 380 },
  { id: 20, position: "SP2", name: "Spare 2", x: 37, y: 380 },
  { id: 21, position: "SP3", name: "Spare 3", x: 63, y: 380 },
  { id: 22, position: "SP4", name: "Spare 4", x: 83, y: 380 },
];

export default function ScanScreen() {
  const [scanning, setScanning] = useState(false);
  const [scannedTires, setScannedTires] = useState<number[]>([]);
  const [currentTire, setCurrentTire] = useState<number | null>(null);
  const [scanProgress, setScanProgress] = useState(0);
  const [pulseAnim] = useState(new Animated.Value(1));

  useEffect(() => {
    if (scanning) {
      // Pulse animation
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

      // Simulate scanning
      const interval = setInterval(() => {
        if (scannedTires.length < TIRE_POSITIONS.length) {
          const nextTire = TIRE_POSITIONS[scannedTires.length].id;
          setCurrentTire(nextTire);
          setTimeout(() => {
            setScannedTires((prev) => [...prev, nextTire]);
            setScanProgress(((scannedTires.length + 1) / TIRE_POSITIONS.length) * 100);
            setCurrentTire(null);
          }, 800);
        } else {
          setScanning(false);
          pulseAnim.stopAnimation();
          Alert.alert(
            "Scan Complete",
            "All 22 tires scanned successfully!\n\n✓ No exceptions detected",
            [{ text: "OK", onPress: () => router.back() }],
          );
        }
      }, 1500);

      return () => clearInterval(interval);
    }
  }, [scanning, scannedTires]);

  const startScan = () => {
    setScannedTires([]);
    setScanProgress(0);
    setCurrentTire(null);
    setScanning(true);
  };

  const stopScan = () => {
    setScanning(false);
    pulseAnim.stopAnimation();
    pulseAnim.setValue(1);
  };

  const getTireStatus = (tireId: number) => {
    if (currentTire === tireId) return "scanning";
    if (scannedTires.includes(tireId)) return "scanned";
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
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => router.back()}
        >
          <IconSymbol name="chevron.left" size={24} color="#007AFF" />
        </TouchableOpacity>
        <View style={styles.headerContent}>
          <Text style={styles.headerTitle}>RFID Scanner</Text>
          <Text style={styles.headerSubtitle}>Vehicle: RUH-7845</Text>
        </View>
        <View style={{ width: 44 }} />
      </View>

      <ScrollView showsVerticalScrollIndicator={false}>
        {/* Scan Progress */}
        <View style={styles.progressSection}>
          <View style={styles.progressHeader}>
            <Text style={styles.progressTitle}>Scan Progress</Text>
            <Text style={styles.progressText}>
              {scannedTires.length}/{TIRE_POSITIONS.length}
            </Text>
          </View>
          <View style={styles.progressBarContainer}>
            <View style={[styles.progressBar, { width: `${scanProgress}%` }]} />
          </View>
          <Text style={styles.progressPercentage}>{scanProgress.toFixed(0)}%</Text>
        </View>

        {/* Scan Status */}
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
                ? `Scanning ${TIRE_POSITIONS.find((t) => t.id === currentTire)?.position}...`
                : "Reading RFID tags..."
              : "Ready to scan"}
          </Text>
        </View>

        {/* Vehicle Tire Layout */}
        <View style={styles.vehicleSection}>
          <Text style={styles.sectionTitle}>Tire Layout</Text>
          <View style={styles.vehicleContainer}>
            {/* Truck outline */}
            <View style={styles.truckOutline}>
              <View style={styles.truckCab} />
              <View style={styles.truckBody} />
            </View>

            {/* Tire positions */}
            {TIRE_POSITIONS.map((tire) => {
              const status = getTireStatus(tire.id);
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

        {/* Scanned Tires List */}
        {scannedTires.length > 0 && (
          <View style={styles.scannedSection}>
            <Text style={styles.sectionTitle}>Scanned Tires</Text>
            <View style={styles.scannedList}>
              {scannedTires.slice().reverse().slice(0, 5).map((tireId) => {
                const tire = TIRE_POSITIONS.find((t) => t.id === tireId);
                return (
                  <View key={tireId} style={styles.scannedItem}>
                    <View style={styles.scannedIcon}>
                      <IconSymbol name="checkmark.circle.fill" size={24} color="#34C759" />
                    </View>
                    <View style={styles.scannedInfo}>
                      <Text style={styles.scannedPosition}>{tire?.position}</Text>
                      <Text style={styles.scannedName}>{tire?.name}</Text>
                      <Text style={styles.scannedTag}>EPC: E2801170{tireId.toString().padStart(4, "0")}</Text>
                    </View>
                    <View style={styles.scannedSignal}>
                      <IconSymbol name="antenna.radiowaves.left.and.right" size={16} color="#007AFF" />
                      <Text style={styles.scannedRSSI}>-{25 + Math.floor(Math.random() * 20)} dBm</Text>
                    </View>
                  </View>
                );
              })}
            </View>
          </View>
        )}
      </ScrollView>

      {/* Scan Control Button */}
      <View style={styles.controlSection}>
        <TouchableOpacity
          style={[
            styles.scanButton,
            scanning ? styles.scanButtonStop : styles.scanButtonStart,
          ]}
          onPress={scanning ? stopScan : startScan}
          activeOpacity={0.8}
        >
          <IconSymbol
            name={scanning ? "stop.circle.fill" : "play.circle.fill"}
            size={32}
            color="#fff"
          />
          <Text style={styles.scanButtonText}>
            {scanning ? "Stop Scan" : "Start Scan"}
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
  headerSubtitle: {
    fontSize: 14,
    color: "#666",
    marginTop: 2,
  },
  progressSection: {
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
    marginBottom: 8,
  },
  progressBar: {
    height: "100%",
    backgroundColor: "#6366F1",
    borderRadius: 6,
  },
  progressPercentage: {
    fontSize: 14,
    color: "#666",
    textAlign: "center",
  },
  statusSection: {
    alignItems: "center",
    padding: 32,
  },
  scanningIndicator: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: "#EDE9FE",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 16,
  },
  readyIndicator: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: "#f5f5f5",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 16,
  },
  statusText: {
    fontSize: 18,
    fontWeight: "600",
    color: "#1a1a1a",
    textAlign: "center",
  },
  vehicleSection: {
    padding: 16,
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
    left: "45%",
    top: 20,
    width: "20%",
  },
  truckCab: {
    height: 40,
    backgroundColor: "#EDE9FE",
    borderTopLeftRadius: 8,
    borderTopRightRadius: 8,
    borderWidth: 2,
    borderColor: "#6366F1",
  },
  truckBody: {
    height: 320,
    backgroundColor: "#F5F5F5",
    borderWidth: 2,
    borderColor: "#999",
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
    marginBottom: 4,
  },
  tireScanning: {
    shadowColor: "#FF9500",
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.8,
    shadowRadius: 8,
    elevation: 8,
  },
  tireLabel: {
    fontSize: 10,
    fontWeight: "600",
    color: "#666",
    textAlign: "center",
  },
  scannedSection: {
    padding: 16,
    paddingTop: 0,
  },
  scannedList: {
    backgroundColor: "#fff",
    borderRadius: 12,
    overflow: "hidden",
  },
  scannedItem: {
    flexDirection: "row",
    alignItems: "center",
    padding: 12,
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
    fontSize: 12,
    color: "#666",
    marginTop: 2,
  },
  scannedTag: {
    fontSize: 11,
    color: "#999",
    marginTop: 2,
    fontFamily: Platform.OS === "ios" ? "Courier" : "monospace",
  },
  scannedSignal: {
    alignItems: "flex-end",
  },
  scannedRSSI: {
    fontSize: 12,
    color: "#6366F1",
    marginTop: 4,
  },
  controlSection: {
    padding: 16,
    backgroundColor: "#fff",
    borderTopWidth: 1,
    borderTopColor: "#f0f0f0",
  },
  scanButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    height: 60,
    borderRadius: 30,
    gap: 12,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  scanButtonStart: {
    backgroundColor: "#6366F1",
  },
  scanButtonStop: {
    backgroundColor: "#EF4444",
  },
  scanButtonText: {
    fontSize: 20,
    fontWeight: "700",
    color: "#fff",
  },
});
