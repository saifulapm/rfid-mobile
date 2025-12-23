import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
  ScrollView,
  Switch,
  Modal,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { IconSymbol } from '@/components/ui/icon-symbol';
import { router } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';

interface RFIDSettings {
  power: number;
  frequency: number;
  tagType: '6C' | '6B';
}

const POWER_OPTIONS = Array.from({ length: 34 }, (_, i) => i); // 0-33
const FREQUENCY_OPTIONS = [
  { label: 'US (902-928 MHz)', value: 0 },
  { label: 'EU (865-868 MHz)', value: 1 },
  { label: 'China (920-925 MHz)', value: 2 },
  { label: 'Korea (917-923 MHz)', value: 3 },
  { label: 'Japan (916-921 MHz)', value: 4 },
];

export default function RFIDSettingsScreen() {
  const [settings, setSettings] = useState<RFIDSettings>({
    power: 25,
    frequency: 0,
    tagType: '6C',
  });
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [showPowerModal, setShowPowerModal] = useState(false);
  const [showFrequencyModal, setShowFrequencyModal] = useState(false);

  useEffect(() => {
    loadSettings();
  }, []);

  const loadSettings = async () => {
    try {
      const saved = await AsyncStorage.getItem('rfid_settings');
      if (saved) {
        setSettings(JSON.parse(saved));
      }
    } catch (error) {
      console.error('Error loading RFID settings:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const saveSettings = async () => {
    setIsSaving(true);
    try {
      await AsyncStorage.setItem('rfid_settings', JSON.stringify(settings));
      Alert.alert('Success', 'RFID settings saved successfully', [
        { text: 'OK', onPress: () => router.back() }
      ]);
    } catch (error) {
      console.error('Error saving RFID settings:', error);
      Alert.alert('Error', 'Failed to save settings. Please try again.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleRestoreDefaults = () => {
    Alert.alert(
      'Restore Defaults',
      'Are you sure you want to restore default RFID settings?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Restore',
          style: 'destructive',
          onPress: () => {
            setSettings({
              power: 25,
              frequency: 0,
              tagType: '6C',
            });
            Alert.alert('Success', 'Default settings restored');
          }
        }
      ]
    );
  };

  if (isLoading) {
    return (
      <SafeAreaView style={styles.container} edges={['top']}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#6366F1" />
          <Text style={styles.loadingText}>Loading settings...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <IconSymbol name="chevron.left" size={24} color="#1a1a1a" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>RFID Scanner Settings</Text>
        <View style={styles.headerSpacer} />
      </View>

      <ScrollView showsVerticalScrollIndicator={false}>
        <View style={styles.content}>
          {/* Info Banner */}
          <View style={styles.infoBanner}>
            <IconSymbol name="antenna.radiowaves.left.and.right" size={24} color="#34C759" />
            <Text style={styles.infoText}>
              Configure your RFID scanner settings for optimal performance
            </Text>
          </View>

          {/* Power Setting */}
          <View style={styles.settingSection}>
            <Text style={styles.sectionTitle}>Scanner Power</Text>
            <View style={styles.settingCard}>
              <View style={styles.settingHeader}>
                <IconSymbol name="bolt.fill" size={20} color="#F59E0B" />
                <Text style={styles.settingLabel}>Antenna Power</Text>
              </View>
              <Text style={styles.settingDescription}>
                Higher power increases read range but uses more battery
              </Text>
              <TouchableOpacity
                style={styles.selectButton}
                onPress={() => setShowPowerModal(true)}
              >
                <Text style={styles.selectButtonText}>
                  {settings.power} dBm{settings.power === 25 ? ' (Default)' : ''}
                </Text>
                <IconSymbol name="chevron.down" size={20} color="#666" />
              </TouchableOpacity>
              <View style={styles.powerIndicator}>
                <View style={styles.powerBar}>
                  <View
                    style={[
                      styles.powerBarFill,
                      { width: `${(settings.power / 33) * 100}%` }
                    ]}
                  />
                </View>
                <Text style={styles.powerValue}>{settings.power} dBm</Text>
              </View>
            </View>
          </View>

          {/* Frequency Setting */}
          <View style={styles.settingSection}>
            <Text style={styles.sectionTitle}>Frequency Band</Text>
            <View style={styles.settingCard}>
              <View style={styles.settingHeader}>
                <IconSymbol name="waveform" size={20} color="#6366F1" />
                <Text style={styles.settingLabel}>Operating Frequency</Text>
              </View>
              <Text style={styles.settingDescription}>
                Select the frequency band for your region
              </Text>
              <TouchableOpacity
                style={styles.selectButton}
                onPress={() => setShowFrequencyModal(true)}
              >
                <Text style={styles.selectButtonText}>
                  {FREQUENCY_OPTIONS.find(f => f.value === settings.frequency)?.label}
                </Text>
                <IconSymbol name="chevron.down" size={20} color="#666" />
              </TouchableOpacity>
            </View>
          </View>

          {/* Tag Type Setting */}
          <View style={styles.settingSection}>
            <Text style={styles.sectionTitle}>Tag Type</Text>
            <View style={styles.settingCard}>
              <View style={styles.settingHeader}>
                <IconSymbol name="tag.fill" size={20} color="#8B5CF6" />
                <Text style={styles.settingLabel}>RFID Standard</Text>
              </View>
              <Text style={styles.settingDescription}>
                Select the RFID tag protocol to use
              </Text>
              <View style={styles.radioGroup}>
                <TouchableOpacity
                  style={[
                    styles.radioOption,
                    settings.tagType === '6C' && styles.radioOptionActive
                  ]}
                  onPress={() => setSettings({ ...settings, tagType: '6C' })}
                >
                  <View style={styles.radio}>
                    {settings.tagType === '6C' && <View style={styles.radioDot} />}
                  </View>
                  <View style={styles.radioContent}>
                    <Text style={styles.radioLabel}>EPC Gen2 (6C)</Text>
                    <Text style={styles.radioDescription}>Most common standard</Text>
                  </View>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[
                    styles.radioOption,
                    settings.tagType === '6B' && styles.radioOptionActive
                  ]}
                  onPress={() => setSettings({ ...settings, tagType: '6B' })}
                >
                  <View style={styles.radio}>
                    {settings.tagType === '6B' && <View style={styles.radioDot} />}
                  </View>
                  <View style={styles.radioContent}>
                    <Text style={styles.radioLabel}>ISO 18000-6B</Text>
                    <Text style={styles.radioDescription}>Legacy standard</Text>
                  </View>
                </TouchableOpacity>
              </View>
            </View>
          </View>

          {/* Action Buttons */}
          <View style={styles.buttonContainer}>
            <TouchableOpacity
              style={styles.restoreButton}
              onPress={handleRestoreDefaults}
              activeOpacity={0.8}
            >
              <IconSymbol name="arrow.counterclockwise" size={20} color="#FF9500" />
              <Text style={styles.restoreButtonText}>Restore Defaults</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.saveButton, isSaving && styles.saveButtonDisabled]}
              onPress={saveSettings}
              disabled={isSaving}
              activeOpacity={0.8}
            >
              {isSaving ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <>
                  <IconSymbol name="checkmark.circle.fill" size={24} color="#fff" />
                  <Text style={styles.saveButtonText}>Save Settings</Text>
                </>
              )}
            </TouchableOpacity>
          </View>

          {/* Bottom Spacing */}
          <View style={{ height: 40 }} />
        </View>
      </ScrollView>

      {/* Power Modal */}
      <Modal
        visible={showPowerModal}
        transparent={true}
        animationType="slide"
        onRequestClose={() => setShowPowerModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Select Power</Text>
              <TouchableOpacity onPress={() => setShowPowerModal(false)}>
                <IconSymbol name="xmark" size={24} color="#666" />
              </TouchableOpacity>
            </View>
            <ScrollView style={styles.modalList}>
              {POWER_OPTIONS.map((power) => (
                <TouchableOpacity
                  key={power}
                  style={[
                    styles.modalItem,
                    settings.power === power && styles.modalItemActive
                  ]}
                  onPress={() => {
                    setSettings({ ...settings, power });
                    setShowPowerModal(false);
                  }}
                >
                  <Text style={[
                    styles.modalItemText,
                    settings.power === power && styles.modalItemTextActive
                  ]}>
                    {power} dBm{power === 25 ? ' (Default)' : ''}
                  </Text>
                  {settings.power === power && (
                    <IconSymbol name="checkmark" size={20} color="#6366F1" />
                  )}
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* Frequency Modal */}
      <Modal
        visible={showFrequencyModal}
        transparent={true}
        animationType="slide"
        onRequestClose={() => setShowFrequencyModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Select Frequency</Text>
              <TouchableOpacity onPress={() => setShowFrequencyModal(false)}>
                <IconSymbol name="xmark" size={24} color="#666" />
              </TouchableOpacity>
            </View>
            <ScrollView style={styles.modalList}>
              {FREQUENCY_OPTIONS.map((freq) => (
                <TouchableOpacity
                  key={freq.value}
                  style={[
                    styles.modalItem,
                    settings.frequency === freq.value && styles.modalItemActive
                  ]}
                  onPress={() => {
                    setSettings({ ...settings, frequency: freq.value });
                    setShowFrequencyModal(false);
                  }}
                >
                  <Text style={[
                    styles.modalItemText,
                    settings.frequency === freq.value && styles.modalItemTextActive
                  ]}>
                    {freq.label}
                  </Text>
                  {settings.frequency === freq.value && (
                    <IconSymbol name="checkmark" size={20} color="#6366F1" />
                  )}
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        </View>
      </Modal>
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
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 16,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  backButton: {
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1a1a1a',
  },
  headerSpacer: {
    width: 40,
  },
  content: {
    padding: 20,
  },
  infoBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#E8F5E9',
    padding: 16,
    borderRadius: 12,
    marginBottom: 24,
    gap: 12,
  },
  infoText: {
    flex: 1,
    fontSize: 14,
    color: '#2E7D32',
    lineHeight: 20,
  },
  settingSection: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1a1a1a',
    marginBottom: 12,
  },
  settingCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: '#e0e0e0',
  },
  settingHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  settingLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1a1a1a',
  },
  settingDescription: {
    fontSize: 13,
    color: '#666',
    marginTop: 8,
    lineHeight: 18,
  },
  settingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 16,
    paddingRight: 4,
  },
  settingRowLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    gap: 12,
    paddingRight: 8,
  },
  settingContent: {
    flex: 1,
    paddingRight: 8,
  },
  switch: {
    flexShrink: 0,
    marginLeft: 8,
  },
  selectButton: {
    marginTop: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#e0e0e0',
    borderRadius: 8,
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  selectButtonText: {
    fontSize: 16,
    color: '#1a1a1a',
    flex: 1,
  },
  powerIndicator: {
    marginTop: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  powerBar: {
    flex: 1,
    height: 8,
    backgroundColor: '#e0e0e0',
    borderRadius: 4,
    overflow: 'hidden',
  },
  powerBarFill: {
    height: '100%',
    backgroundColor: '#F59E0B',
    borderRadius: 4,
  },
  powerValue: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1a1a1a',
    minWidth: 60,
    textAlign: 'right',
  },
  radioGroup: {
    marginTop: 16,
    gap: 12,
  },
  radioOption: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderWidth: 1,
    borderColor: '#e0e0e0',
    borderRadius: 8,
    backgroundColor: '#f8f9fa',
  },
  radioOptionActive: {
    borderColor: '#6366F1',
    backgroundColor: '#EEF2FF',
  },
  radio: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#999',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  radioDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: '#6366F1',
  },
  radioContent: {
    flex: 1,
  },
  radioLabel: {
    fontSize: 15,
    fontWeight: '600',
    color: '#1a1a1a',
    marginBottom: 2,
  },
  radioDescription: {
    fontSize: 12,
    color: '#666',
  },
  buttonContainer: {
    marginTop: 8,
    gap: 12,
  },
  restoreButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#fff',
    paddingVertical: 14,
    borderRadius: 12,
    gap: 8,
    borderWidth: 2,
    borderColor: '#FF9500',
  },
  restoreButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FF9500',
  },
  saveButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#6366F1',
    paddingVertical: 16,
    borderRadius: 12,
    gap: 8,
  },
  saveButtonDisabled: {
    opacity: 0.6,
  },
  saveButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#fff',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: '#fff',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    maxHeight: '70%',
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1a1a1a',
  },
  modalList: {
    maxHeight: 400,
  },
  modalItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  modalItemActive: {
    backgroundColor: '#EEF2FF',
  },
  modalItemText: {
    fontSize: 16,
    color: '#1a1a1a',
    flex: 1,
  },
  modalItemTextActive: {
    color: '#6366F1',
    fontWeight: '600',
  },
});
