import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { IconSymbol } from '@/components/ui/icon-symbol';
import { router } from 'expo-router';
import { useTheme } from '@/contexts/ThemeContext';

export default function ThemeSettingsScreen() {
  const { theme, setTheme, isDarkMode } = useTheme();

  const themeOptions = [
    {
      value: 'light' as const,
      label: 'Light Mode',
      description: 'Always use light theme',
      icon: 'sun.max.fill' as const,
      color: '#FF9500',
    },
    {
      value: 'dark' as const,
      label: 'Dark Mode',
      description: 'Always use dark theme',
      icon: 'moon.fill' as const,
      color: '#5856D6',
    },
    {
      value: 'auto' as const,
      label: 'System Default',
      description: 'Match device appearance',
      icon: 'gear' as const,
      color: '#007AFF',
    },
  ];

  const handleThemeChange = async (newTheme: 'light' | 'dark' | 'auto') => {
    await setTheme(newTheme);
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <IconSymbol name="chevron.left" size={24} color="#1a1a1a" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Theme</Text>
        <View style={styles.headerSpacer} />
      </View>

      <ScrollView showsVerticalScrollIndicator={false}>
        <View style={styles.content}>
          {/* Info Banner */}
          <View style={styles.infoBanner}>
            <IconSymbol name="paintbrush.fill" size={24} color="#FF2D55" />
            <Text style={styles.infoText}>
              Choose your preferred color scheme for the app
            </Text>
          </View>

          {/* Current Theme Preview */}
          <View style={styles.previewSection}>
            <Text style={styles.sectionTitle}>Current Theme</Text>
            <View style={styles.previewCard}>
              <View style={styles.previewContent}>
                <View style={[
                  styles.previewSwatch,
                  { backgroundColor: isDarkMode ? '#1c1c1e' : '#ffffff' }
                ]}>
                  <View style={[
                    styles.previewDot,
                    { backgroundColor: isDarkMode ? '#818CF8' : '#6366F1' }
                  ]} />
                </View>
                <Text style={styles.previewLabel}>
                  {isDarkMode ? 'Dark Mode Active' : 'Light Mode Active'}
                </Text>
              </View>
              {theme === 'auto' && (
                <Text style={styles.previewDescription}>
                  Following system settings
                </Text>
              )}
            </View>
          </View>

          {/* Theme Options */}
          <View style={styles.optionsSection}>
            <Text style={styles.sectionTitle}>Select Theme</Text>
            <View style={styles.optionsContainer}>
              {themeOptions.map((option) => (
                <TouchableOpacity
                  key={option.value}
                  style={[
                    styles.optionCard,
                    theme === option.value && styles.optionCardActive
                  ]}
                  onPress={() => handleThemeChange(option.value)}
                  activeOpacity={0.7}
                >
                  <View style={[
                    styles.optionIconContainer,
                    { backgroundColor: option.color + '20' }
                  ]}>
                    <IconSymbol name={option.icon} size={32} color={option.color} />
                  </View>
                  <Text style={styles.optionLabel}>{option.label}</Text>
                  <Text style={styles.optionDescription}>{option.description}</Text>
                  {theme === option.value && (
                    <View style={styles.checkmark}>
                      <IconSymbol name="checkmark.circle.fill" size={24} color="#6366F1" />
                    </View>
                  )}
                </TouchableOpacity>
              ))}
            </View>
          </View>

          {/* Info Section */}
          <View style={styles.infoSection}>
            <View style={styles.infoItem}>
              <IconSymbol name="info.circle.fill" size={20} color="#007AFF" />
              <Text style={styles.infoItemText}>
                Dark mode can reduce eye strain in low-light conditions
              </Text>
            </View>
            <View style={styles.infoItem}>
              <IconSymbol name="battery.100" size={20} color="#34C759" />
              <Text style={styles.infoItemText}>
                Dark mode may help save battery on OLED screens
              </Text>
            </View>
            <View style={styles.infoItem}>
              <IconSymbol name="gear" size={20} color="#999" />
              <Text style={styles.infoItemText}>
                System Default follows your device's appearance settings
              </Text>
            </View>
          </View>
        </View>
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
    backgroundColor: '#FFE5EC',
    padding: 16,
    borderRadius: 12,
    marginBottom: 24,
    gap: 12,
  },
  infoText: {
    flex: 1,
    fontSize: 14,
    color: '#C41E3A',
    lineHeight: 20,
  },
  previewSection: {
    marginBottom: 32,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1a1a1a',
    marginBottom: 12,
  },
  previewCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 20,
    borderWidth: 1,
    borderColor: '#e0e0e0',
    alignItems: 'center',
  },
  previewContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
  },
  previewSwatch: {
    width: 60,
    height: 60,
    borderRadius: 30,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#e0e0e0',
  },
  previewDot: {
    width: 24,
    height: 24,
    borderRadius: 12,
  },
  previewLabel: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1a1a1a',
  },
  previewDescription: {
    fontSize: 13,
    color: '#666',
    marginTop: 8,
  },
  optionsSection: {
    marginBottom: 32,
  },
  optionsContainer: {
    gap: 12,
  },
  optionCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 20,
    borderWidth: 2,
    borderColor: '#e0e0e0',
    alignItems: 'center',
    position: 'relative',
  },
  optionCardActive: {
    borderColor: '#6366F1',
    backgroundColor: '#EEF2FF',
  },
  optionIconContainer: {
    width: 80,
    height: 80,
    borderRadius: 40,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
  },
  optionLabel: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1a1a1a',
    marginBottom: 4,
  },
  optionDescription: {
    fontSize: 13,
    color: '#666',
  },
  checkmark: {
    position: 'absolute',
    top: 16,
    right: 16,
  },
  infoSection: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: '#e0e0e0',
    gap: 16,
  },
  infoItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
  },
  infoItemText: {
    flex: 1,
    fontSize: 13,
    color: '#666',
    lineHeight: 20,
  },
});
