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

interface FAQ {
  question: string;
  answer: string;
  category: string;
}

const faqs: FAQ[] = [
  {
    category: 'Getting Started',
    question: 'How do I start scanning RFID tags?',
    answer: 'Navigate to the Scan tab, ensure your RFID reader is connected (green indicator), then press the "Start Session" button. Point the reader at the tires you want to scan.',
  },
  {
    category: 'Getting Started',
    question: 'What do I do if the scanner won\'t connect?',
    answer: 'First, ensure the RFID scanner is powered on. Go to Profile > RFID Scanner Settings and verify your power and frequency settings. If issues persist, try restarting the app.',
  },
  {
    category: 'Scanning',
    question: 'Why are some tags not being read?',
    answer: 'This could be due to low scanner power, incorrect frequency settings, or the tag being damaged. Try increasing the power in RFID Scanner Settings or moving the reader closer to the tag.',
  },
  {
    category: 'Scanning',
    question: 'What is the difference between EPC and TID?',
    answer: 'EPC (Electronic Product Code) is a user-programmable identifier, while TID (Tag ID) is a unique, factory-programmed identifier that cannot be changed. Both are captured during scanning.',
  },
  {
    category: 'Scanning',
    question: 'How do I handle scan exceptions?',
    answer: 'Exceptions are automatically flagged during scanning. Review them in the scan results screen or notifications. Common exceptions include missing tags, duplicate reads, or position mismatches.',
  },
  {
    category: 'Work Orders',
    question: 'How do I create a work order?',
    answer: 'From the dashboard, tap "New Work Order" or navigate to the Work Orders tab. Fill in the required information and submit. Work orders can be linked to scan results for tracking.',
  },
  {
    category: 'Work Orders',
    question: 'Can I view my work order history?',
    answer: 'Yes, go to the Work Orders tab to see all your completed, pending, and in-progress work orders. You can filter by status and date.',
  },
  {
    category: 'Settings',
    question: 'What RFID settings should I use?',
    answer: 'Default settings work for most scenarios (Power: 25 dBm, Frequency: US 902-928 MHz, Tag Type: 6C). Adjust power if you need longer read range or are experiencing interference.',
  },
  {
    category: 'Settings',
    question: 'Does the app work offline?',
    answer: 'Yes, scan data is cached locally when offline. When you reconnect to the internet, the app will automatically sync your data to the server.',
  },
  {
    category: 'Troubleshooting',
    question: 'The app is running slowly. What can I do?',
    answer: 'Clear the app cache from Profile > Settings. Reduce scanner power if not needed. Ensure you have the latest app version installed.',
  },
  {
    category: 'Troubleshooting',
    question: 'I forgot my password. How do I reset it?',
    answer: 'On the login screen, tap "Forgot Password" and follow the instructions. You\'ll receive a password reset link via email.',
  },
  {
    category: 'Account',
    question: 'How do I update my profile information?',
    answer: 'Go to Profile > Edit Profile. You can update your name, email, and phone number. Changes will be saved to your account.',
  },
];

export default function HelpCenterScreen() {
  const [expandedIndex, setExpandedIndex] = useState<number | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);

  const categories = Array.from(new Set(faqs.map(faq => faq.category)));
  const filteredFaqs = selectedCategory
    ? faqs.filter(faq => faq.category === selectedCategory)
    : faqs;

  const toggleFAQ = (index: number) => {
    setExpandedIndex(expandedIndex === index ? null : index);
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <IconSymbol name="chevron.left" size={24} color="#1a1a1a" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Help Center</Text>
        <View style={styles.headerSpacer} />
      </View>

      <ScrollView showsVerticalScrollIndicator={false}>
        <View style={styles.content}>
          {/* Welcome Banner */}
          <View style={styles.welcomeBanner}>
            <IconSymbol name="questionmark.circle.fill" size={48} color="#5856D6" />
            <Text style={styles.welcomeTitle}>How can we help you?</Text>
            <Text style={styles.welcomeDescription}>
              Find answers to common questions below
            </Text>
          </View>

          {/* Category Filter */}
          <View style={styles.categorySection}>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.categoryScroll}
            >
              <TouchableOpacity
                style={[
                  styles.categoryChip,
                  !selectedCategory && styles.categoryChipActive
                ]}
                onPress={() => setSelectedCategory(null)}
              >
                <Text style={[
                  styles.categoryChipText,
                  !selectedCategory && styles.categoryChipTextActive
                ]}>
                  All
                </Text>
              </TouchableOpacity>
              {categories.map((category) => (
                <TouchableOpacity
                  key={category}
                  style={[
                    styles.categoryChip,
                    selectedCategory === category && styles.categoryChipActive
                  ]}
                  onPress={() => setSelectedCategory(category)}
                >
                  <Text style={[
                    styles.categoryChipText,
                    selectedCategory === category && styles.categoryChipTextActive
                  ]}>
                    {category}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>

          {/* FAQs */}
          <View style={styles.faqSection}>
            <Text style={styles.sectionTitle}>
              Frequently Asked Questions
            </Text>
            <View style={styles.faqList}>
              {filteredFaqs.map((faq, index) => (
                <TouchableOpacity
                  key={index}
                  style={styles.faqItem}
                  onPress={() => toggleFAQ(index)}
                  activeOpacity={0.7}
                >
                  <View style={styles.faqHeader}>
                    <View style={styles.faqQuestion}>
                      <Text style={styles.categoryBadge}>{faq.category}</Text>
                      <Text style={styles.faqQuestionText}>{faq.question}</Text>
                    </View>
                    <IconSymbol
                      name={expandedIndex === index ? "chevron.up" : "chevron.down"}
                      size={20}
                      color="#999"
                    />
                  </View>
                  {expandedIndex === index && (
                    <View style={styles.faqAnswer}>
                      <Text style={styles.faqAnswerText}>{faq.answer}</Text>
                    </View>
                  )}
                </TouchableOpacity>
              ))}
            </View>
          </View>

          {/* Contact Support */}
          <View style={styles.supportSection}>
            <View style={styles.supportCard}>
              <IconSymbol name="envelope.fill" size={32} color="#007AFF" />
              <Text style={styles.supportTitle}>Still need help?</Text>
              <Text style={styles.supportDescription}>
                Contact our support team for assistance
              </Text>
              <TouchableOpacity style={styles.supportButton}>
                <IconSymbol name="paperplane.fill" size={20} color="#fff" />
                <Text style={styles.supportButtonText}>Contact Support</Text>
              </TouchableOpacity>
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
  welcomeBanner: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 32,
    alignItems: 'center',
    marginBottom: 24,
    borderWidth: 1,
    borderColor: '#e0e0e0',
  },
  welcomeTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: '#1a1a1a',
    marginTop: 16,
    marginBottom: 8,
  },
  welcomeDescription: {
    fontSize: 14,
    color: '#666',
    textAlign: 'center',
  },
  categorySection: {
    marginBottom: 24,
  },
  categoryScroll: {
    paddingRight: 20,
    gap: 8,
  },
  categoryChip: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#e0e0e0',
  },
  categoryChipActive: {
    backgroundColor: '#6366F1',
    borderColor: '#6366F1',
  },
  categoryChipText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#666',
  },
  categoryChipTextActive: {
    color: '#fff',
  },
  faqSection: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#1a1a1a',
    marginBottom: 16,
  },
  faqList: {
    gap: 12,
  },
  faqItem: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: '#e0e0e0',
  },
  faqHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
  },
  faqQuestion: {
    flex: 1,
    marginRight: 12,
  },
  categoryBadge: {
    fontSize: 11,
    fontWeight: '600',
    color: '#6366F1',
    backgroundColor: '#EEF2FF',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
    alignSelf: 'flex-start',
    marginBottom: 8,
  },
  faqQuestionText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1a1a1a',
    lineHeight: 22,
  },
  faqAnswer: {
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#f0f0f0',
  },
  faqAnswerText: {
    fontSize: 14,
    color: '#666',
    lineHeight: 22,
  },
  supportSection: {
    marginTop: 8,
  },
  supportCard: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 32,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#e0e0e0',
  },
  supportTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#1a1a1a',
    marginTop: 16,
    marginBottom: 8,
  },
  supportDescription: {
    fontSize: 14,
    color: '#666',
    textAlign: 'center',
    marginBottom: 20,
  },
  supportButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#007AFF',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 12,
    gap: 8,
  },
  supportButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#fff',
  },
});
