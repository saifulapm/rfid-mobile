import React, { useState } from 'react';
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

type Tab = 'terms' | 'privacy';

export default function TermsPrivacyScreen() {
  const [activeTab, setActiveTab] = useState<Tab>('terms');

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <IconSymbol name="chevron.left" size={24} color="#1a1a1a" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Legal</Text>
        <View style={styles.headerSpacer} />
      </View>

      {/* Tab Switcher */}
      <View style={styles.tabContainer}>
        <TouchableOpacity
          style={[styles.tab, activeTab === 'terms' && styles.tabActive]}
          onPress={() => setActiveTab('terms')}
        >
          <Text style={[styles.tabText, activeTab === 'terms' && styles.tabTextActive]}>
            Terms of Service
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tab, activeTab === 'privacy' && styles.tabActive]}
          onPress={() => setActiveTab('privacy')}
        >
          <Text style={[styles.tabText, activeTab === 'privacy' && styles.tabTextActive]}>
            Privacy Policy
          </Text>
        </TouchableOpacity>
      </View>

      <ScrollView showsVerticalScrollIndicator={false} style={styles.scrollView}>
        <View style={styles.content}>
          {activeTab === 'terms' ? (
            <>
              <View style={styles.headerSection}>
                <IconSymbol name="doc.text.fill" size={48} color="#007AFF" />
                <Text style={styles.title}>Terms of Service</Text>
                <Text style={styles.lastUpdated}>Last updated: December 23, 2024</Text>
              </View>

              <View style={styles.section}>
                <Text style={styles.sectionTitle}>1. Acceptance of Terms</Text>
                <Text style={styles.paragraph}>
                  By accessing and using this RFID Tire Management application, you accept and agree to be bound by the terms and provision of this agreement.
                </Text>
              </View>

              <View style={styles.section}>
                <Text style={styles.sectionTitle}>2. Use License</Text>
                <Text style={styles.paragraph}>
                  Permission is granted to use this application for commercial tire management purposes. This license shall automatically terminate if you violate any of these restrictions.
                </Text>
                <View style={styles.list}>
                  <Text style={styles.listItem}>• Use the app only for authorized tire tracking purposes</Text>
                  <Text style={styles.listItem}>• Maintain the security of your account credentials</Text>
                  <Text style={styles.listItem}>• Not attempt to reverse engineer or modify the application</Text>
                  <Text style={styles.listItem}>• Comply with all applicable data protection regulations</Text>
                </View>
              </View>

              <View style={styles.section}>
                <Text style={styles.sectionTitle}>3. User Responsibilities</Text>
                <Text style={styles.paragraph}>
                  You are responsible for:
                </Text>
                <View style={styles.list}>
                  <Text style={styles.listItem}>• Maintaining the confidentiality of your account</Text>
                  <Text style={styles.listItem}>• Ensuring accurate data entry during scanning operations</Text>
                  <Text style={styles.listItem}>• Proper use and care of RFID scanning equipment</Text>
                  <Text style={styles.listItem}>• Reporting any security vulnerabilities or bugs</Text>
                </View>
              </View>

              <View style={styles.section}>
                <Text style={styles.sectionTitle}>4. Data Accuracy</Text>
                <Text style={styles.paragraph}>
                  While we strive to ensure data accuracy, the application is provided "as is" without warranties. Users should verify critical information before making business decisions.
                </Text>
              </View>

              <View style={styles.section}>
                <Text style={styles.sectionTitle}>5. Limitation of Liability</Text>
                <Text style={styles.paragraph}>
                  In no event shall the application providers be liable for any damages including, without limitation, damages for loss of data or profit, or due to business interruption.
                </Text>
              </View>

              <View style={styles.section}>
                <Text style={styles.sectionTitle}>6. Service Modifications</Text>
                <Text style={styles.paragraph}>
                  We reserve the right to modify or discontinue the service at any time without notice. We shall not be liable to you or any third party for any modification, suspension, or discontinuance of the service.
                </Text>
              </View>

              <View style={styles.section}>
                <Text style={styles.sectionTitle}>7. Governing Law</Text>
                <Text style={styles.paragraph}>
                  These terms shall be governed by and construed in accordance with applicable local laws, without regard to its conflict of law provisions.
                </Text>
              </View>
            </>
          ) : (
            <>
              <View style={styles.headerSection}>
                <IconSymbol name="lock.shield.fill" size={48} color="#34C759" />
                <Text style={styles.title}>Privacy Policy</Text>
                <Text style={styles.lastUpdated}>Last updated: December 23, 2024</Text>
              </View>

              <View style={styles.section}>
                <Text style={styles.sectionTitle}>1. Information We Collect</Text>
                <Text style={styles.paragraph}>
                  We collect information necessary to provide tire management services:
                </Text>
                <View style={styles.list}>
                  <Text style={styles.listItem}>• Account information (name, email, phone number)</Text>
                  <Text style={styles.listItem}>• RFID scan data (EPC, TID, vehicle associations)</Text>
                  <Text style={styles.listItem}>• Work order and exception tracking data</Text>
                  <Text style={styles.listItem}>• Device information and usage statistics</Text>
                  <Text style={styles.listItem}>• Location data (when scanning)</Text>
                </View>
              </View>

              <View style={styles.section}>
                <Text style={styles.sectionTitle}>2. How We Use Your Information</Text>
                <Text style={styles.paragraph}>
                  Your information is used to:
                </Text>
                <View style={styles.list}>
                  <Text style={styles.listItem}>• Provide and maintain tire tracking services</Text>
                  <Text style={styles.listItem}>• Generate reports and analytics</Text>
                  <Text style={styles.listItem}>• Send notifications about scan results and exceptions</Text>
                  <Text style={styles.listItem}>• Improve application performance and features</Text>
                  <Text style={styles.listItem}>• Ensure security and prevent fraud</Text>
                </View>
              </View>

              <View style={styles.section}>
                <Text style={styles.sectionTitle}>3. Data Storage and Security</Text>
                <Text style={styles.paragraph}>
                  We implement industry-standard security measures to protect your data:
                </Text>
                <View style={styles.list}>
                  <Text style={styles.listItem}>• Encrypted data transmission (HTTPS/SSL)</Text>
                  <Text style={styles.listItem}>• Secure authentication with token-based sessions</Text>
                  <Text style={styles.listItem}>• Regular security audits and updates</Text>
                  <Text style={styles.listItem}>• Limited access to personal data</Text>
                  <Text style={styles.listItem}>• Local caching with secure storage</Text>
                </View>
              </View>

              <View style={styles.section}>
                <Text style={styles.sectionTitle}>4. Data Sharing</Text>
                <Text style={styles.paragraph}>
                  We do not sell or share your personal information with third parties except:
                </Text>
                <View style={styles.list}>
                  <Text style={styles.listItem}>• With your explicit consent</Text>
                  <Text style={styles.listItem}>• To comply with legal obligations</Text>
                  <Text style={styles.listItem}>• To protect our rights and prevent fraud</Text>
                  <Text style={styles.listItem}>• With authorized service providers under strict agreements</Text>
                </View>
              </View>

              <View style={styles.section}>
                <Text style={styles.sectionTitle}>5. Data Retention</Text>
                <Text style={styles.paragraph}>
                  We retain your data as long as your account is active or as needed to provide services. Scan history and work orders are retained for operational and compliance purposes.
                </Text>
              </View>

              <View style={styles.section}>
                <Text style={styles.sectionTitle}>6. Your Rights</Text>
                <Text style={styles.paragraph}>
                  You have the right to:
                </Text>
                <View style={styles.list}>
                  <Text style={styles.listItem}>• Access your personal data</Text>
                  <Text style={styles.listItem}>• Request corrections to your information</Text>
                  <Text style={styles.listItem}>• Request deletion of your account and data</Text>
                  <Text style={styles.listItem}>• Export your scan data</Text>
                  <Text style={styles.listItem}>• Opt-out of non-essential notifications</Text>
                </View>
              </View>

              <View style={styles.section}>
                <Text style={styles.sectionTitle}>7. Cookies and Tracking</Text>
                <Text style={styles.paragraph}>
                  We use local storage and session tokens to maintain your login state and cache data for offline use. No third-party tracking cookies are used.
                </Text>
              </View>

              <View style={styles.section}>
                <Text style={styles.sectionTitle}>8. Children's Privacy</Text>
                <Text style={styles.paragraph}>
                  This application is not intended for use by individuals under the age of 18. We do not knowingly collect personal information from children.
                </Text>
              </View>

              <View style={styles.section}>
                <Text style={styles.sectionTitle}>9. Changes to This Policy</Text>
                <Text style={styles.paragraph}>
                  We may update this privacy policy from time to time. Users will be notified of any material changes through the application or via email.
                </Text>
              </View>
            </>
          )}

          {/* Contact Section */}
          <View style={styles.contactSection}>
            <IconSymbol name="envelope.circle.fill" size={32} color="#007AFF" />
            <Text style={styles.contactTitle}>Questions or Concerns?</Text>
            <Text style={styles.contactText}>
              If you have any questions about these terms or our privacy practices, please contact our support team.
            </Text>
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
  tabContainer: {
    flexDirection: 'row',
    backgroundColor: '#fff',
    paddingHorizontal: 20,
    paddingBottom: 12,
    gap: 8,
  },
  tab: {
    flex: 1,
    paddingVertical: 12,
    alignItems: 'center',
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
  },
  tabActive: {
    borderBottomColor: '#6366F1',
  },
  tabText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#999',
  },
  tabTextActive: {
    color: '#6366F1',
  },
  scrollView: {
    flex: 1,
  },
  content: {
    padding: 20,
  },
  headerSection: {
    alignItems: 'center',
    marginBottom: 32,
    paddingTop: 20,
  },
  title: {
    fontSize: 28,
    fontWeight: '700',
    color: '#1a1a1a',
    marginTop: 16,
    marginBottom: 8,
  },
  lastUpdated: {
    fontSize: 13,
    color: '#999',
  },
  section: {
    marginBottom: 28,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1a1a1a',
    marginBottom: 12,
  },
  paragraph: {
    fontSize: 15,
    color: '#333',
    lineHeight: 24,
    marginBottom: 12,
  },
  list: {
    marginTop: 8,
    gap: 8,
  },
  listItem: {
    fontSize: 14,
    color: '#666',
    lineHeight: 22,
    paddingLeft: 8,
  },
  contactSection: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 24,
    alignItems: 'center',
    marginTop: 20,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: '#e0e0e0',
  },
  contactTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1a1a1a',
    marginTop: 12,
    marginBottom: 8,
  },
  contactText: {
    fontSize: 14,
    color: '#666',
    textAlign: 'center',
    lineHeight: 22,
  },
});
