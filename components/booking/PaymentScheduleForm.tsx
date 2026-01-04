import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  TouchableOpacity,
  Alert,
  ScrollView,
  Modal,
} from 'react-native';
import { RegistryFormData, PaymentScheduleData } from '@/app/book-flat';
import TermsAndConditions from './TermsAndConditions';

interface Props {
  registryData: RegistryFormData;
  initialData: PaymentScheduleData;
  onSubmit: (data: PaymentScheduleData) => void;
  onBack: () => void;
}

const FLAT_AMOUNT = 5200000; // 52 lakhs

// Payment plan options
const PAYMENT_PLANS = [
  { id: 'construction-linked', name: 'Construction Linked Plan (CLP)', description: 'Pay as construction progresses' },
  { id: 'possession-based', name: 'Possession Based Plan', description: 'Pay in installments till possession' },
  { id: 'flexi-plan', name: 'Flexi Payment Plan', description: 'Flexible payment schedule' },
];

// Payment stages with percentages and payment methods
const PAYMENT_STAGES = [
  {
    stage: 'Booking / Token Payment',
    description: 'confirmed after full payment',
    percentage: 25,
    paymentMethod: 'Self'
  },
  {
    stage: 'Foundation Work',
    description: 'Sale Deed',
    percentage: 5,
    paymentMethod: 'Self'
  },
  {
    stage: 'Selected Floor Slab Work',
    description: '',
    percentage: 25,
    paymentMethod: 'Bank'
  },
  {
    stage: 'Brickwork + Plumbing + Electrical + Plaster Work',
    description: '',
    percentage: 25,
    paymentMethod: 'Bank'
  },
  {
    stage: 'Final Works',
    description: 'Includes Putty, Granite, Wall Tiles & Flooring',
    percentage: 10,
    paymentMethod: 'Bank'
  },
  {
    stage: 'Finishing Work',
    description: 'Includes Painting & Final Touch-ups',
    percentage: 5,
    paymentMethod: 'Bank'
  },
  {
    stage: 'Registry',
    description: '',
    percentage: 5,
    paymentMethod: 'Self'
  }
];

export default function PaymentScheduleForm({ registryData, initialData, onSubmit, onBack }: Props) {
  const [formData, setFormData] = useState<PaymentScheduleData>(initialData);
  const [showTerms, setShowTerms] = useState(false);

  const handleInputChange = (field: keyof PaymentScheduleData, value: string | boolean) => {
    setFormData(prev => ({
      ...prev,
      [field]: value,
    }));
  };

  const calculateHomeLoanAmount = () => {
    const percentage = parseFloat(formData.homeLoanPercentage) || 60;
    return (FLAT_AMOUNT * percentage) / 100;
  };

  const calculateSelfContributionAmount = () => {
    const percentage = parseFloat(formData.selfContributionPercentage) || 40;
    return (FLAT_AMOUNT * percentage) / 100;
  };

  const validateForm = () => {
    if (!formData.termsAccepted) {
      Alert.alert('Error', 'Please accept the terms and conditions to proceed');
      return false;
    }
    return true;
  };

  const handleSubmit = () => {
    if (validateForm()) {
      onSubmit(formData);
    }
  };

  const getSelectedProjectName = () => {
    const projectMap: { [key: string]: string } = {
      'shivai-heights-1': 'Shivai Heights - Phase 1',
      'shivai-heights-2': 'Shivai Heights - Phase 2',
      'shivai-residency': 'Shivai Residency',
      'shivai-paradise': 'Shivai Paradise',
      'shivai-gardens': 'Shivai Gardens',
    };
    return projectMap[registryData.selectedProject] || registryData.selectedProject;
  };

  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
      <Text style={styles.title}>Payment Schedule</Text>
      
      {/* Booking Summary */}
      <View style={styles.summaryCard}>
        <Text style={styles.summaryTitle}>Booking Summary</Text>
        <View style={styles.summaryRow}>
          <Text style={styles.summaryLabel}>Customer:</Text>
          <Text style={styles.summaryValue}>{registryData.name}</Text>
        </View>
        <View style={styles.summaryRow}>
          <Text style={styles.summaryLabel}>Project:</Text>
          <Text style={styles.summaryValue}>{getSelectedProjectName()}</Text>
        </View>
        <View style={styles.summaryRow}>
          <Text style={styles.summaryLabel}>Flat:</Text>
          <Text style={styles.summaryValue}>{registryData.selectedFlat}</Text>
        </View>
      </View>

      {/* Payment Stages Section */}
      <View style={styles.sectionContainer}>
        <Text style={styles.sectionTitle}>• Payment Stages</Text>
        
        <View style={styles.costSummary}>
          <Text style={styles.costSummaryText}>- Total Flat Cost: Rs: {FLAT_AMOUNT.toLocaleString('en-IN')}</Text>
          <View style={styles.loanBreakdown}>
            <Text style={styles.loanText}>
              Home Loan: {formData.homeLoanPercentage}% = Rs: {calculateHomeLoanAmount().toLocaleString('en-IN')}*
            </Text>
            <Text style={styles.loanText}>
              Self Contribution: {formData.selfContributionPercentage}% = Rs: {calculateSelfContributionAmount().toLocaleString('en-IN')}*
            </Text>
          </View>
        </View>

        {/* Payment Stages Table */}
        <View style={styles.stagesTable}>
          <View style={styles.tableHeader}>
            <Text style={[styles.tableHeaderText, { flex: 3 }]}>Stage</Text>
            <Text style={[styles.tableHeaderText, { flex: 1 }]}>%</Text>
            <Text style={[styles.tableHeaderText, { flex: 1 }]}>Method</Text>
          </View>

          {PAYMENT_STAGES.map((stage, index) => (
            <View key={index} style={styles.tableRow}>
              <View style={{ flex: 3 }}>
                <Text style={styles.stageName}>{stage.stage}</Text>
                {stage.description && (
                  <Text style={styles.stageDescription}>{stage.description}</Text>
                )}
              </View>
              <Text style={[styles.tableCell, styles.percentageCell, { flex: 1 }]}>
                {stage.percentage}%
              </Text>
              <Text style={[styles.tableCell, styles.methodCell, { flex: 1 }]}>
                {stage.paymentMethod}
              </Text>
            </View>
          ))}
        </View>
      </View>

      {/* Loan Percentage Adjustment */}
      <View style={styles.sectionContainer}>
        <Text style={styles.sectionTitle}>Loan Configuration</Text>
        <View style={styles.loanConfig}>
          <View style={styles.loanInputGroup}>
            <Text style={styles.loanLabel}>Home Loan Percentage:</Text>
            <View style={styles.percentageInputContainer}>
              <TextInput
                style={styles.percentageInput}
                value={formData.homeLoanPercentage}
                onChangeText={(value) => {
                  handleInputChange('homeLoanPercentage', value);
                  handleInputChange('selfContributionPercentage', (100 - parseFloat(value || '0')).toString());
                }}
                keyboardType="numeric"
                placeholder="60"
              />
              <Text style={styles.percentageSymbol}>%</Text>
            </View>
          </View>
          
          <View style={styles.loanInputGroup}>
            <Text style={styles.loanLabel}>Self Contribution:</Text>
            <View style={styles.percentageInputContainer}>
              <TextInput
                style={styles.percentageInput}
                value={formData.selfContributionPercentage}
                onChangeText={(value) => {
                  handleInputChange('selfContributionPercentage', value);
                  handleInputChange('homeLoanPercentage', (100 - parseFloat(value || '0')).toString());
                }}
                keyboardType="numeric"
                placeholder="40"
              />
              <Text style={styles.percentageSymbol}>%</Text>
            </View>
          </View>
        </View>
      </View>

      {/* Total Cost Summary */}
      <View style={styles.totalSection}>
        <Text style={styles.totalTitle}>Cost Summary</Text>
        <View style={styles.totalRow}>
          <Text style={styles.totalLabel}>Total Flat Cost:</Text>
          <Text style={styles.totalAmount}>₹{FLAT_AMOUNT.toLocaleString('en-IN')}</Text>
        </View>
      </View>

      {/* Remarks Section */}
      <View style={styles.formGroup}>
        <Text style={styles.label}>Remarks (Optional)</Text>
        <TextInput
          style={[styles.input, styles.textArea]}
          value={formData.remarks}
          onChangeText={(value) => handleInputChange('remarks', value)}
          placeholder="Enter any additional requirements or comments"
          placeholderTextColor="#999"
          multiline
          numberOfLines={4}
          returnKeyType="done"
          blurOnSubmit={true}
        />
      </View>

      {/* Terms & Conditions Acceptance */}
      <View style={styles.termsSection}>
        <Text style={styles.termsSectionTitle}>Terms & Conditions</Text>
        
        <TouchableOpacity 
          style={styles.viewTermsButton}
          onPress={() => setShowTerms(true)}
        >
          <Text style={styles.viewTermsButtonText}>View Terms & Conditions</Text>
        </TouchableOpacity>

        <TouchableOpacity 
          style={styles.checkboxContainer}
          onPress={() => handleInputChange('termsAccepted', !formData.termsAccepted)}
        >
          <View style={[styles.checkbox, formData.termsAccepted && styles.checkboxChecked]}>
            {formData.termsAccepted && <Text style={styles.checkmark}>✓</Text>}
          </View>
          <Text style={styles.checkboxText}>
            I have read and agree to all the Terms & Conditions
          </Text>
        </TouchableOpacity>
      </View>

      <TouchableOpacity 
        style={[
          styles.submitButton, 
          !formData.termsAccepted && styles.submitButtonDisabled
        ]} 
        onPress={handleSubmit}
        disabled={!formData.termsAccepted}
      >
        <Text style={[
          styles.submitButtonText,
          !formData.termsAccepted && styles.submitButtonTextDisabled
        ]}>
          Confirm Booking
        </Text>
      </TouchableOpacity>

      {/* Terms and Conditions Modal */}
      <Modal
        visible={showTerms}
        animationType="slide"
        presentationStyle="pageSheet"
      >
        <TermsAndConditions onClose={() => setShowTerms(false)} />
      </Modal>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 16,
    backgroundColor: '#fff',
    borderRadius: 12,
    marginBottom: 20,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 16,
    textAlign: 'center',
  },
  summaryCard: {
    backgroundColor: '#f0f8ff',
    borderRadius: 8,
    padding: 12,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#007AFF',
  },
  summaryTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#007AFF',
    marginBottom: 8,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  summaryLabel: {
    fontSize: 14,
    color: '#333',
    fontWeight: '500',
  },
  summaryValue: {
    fontSize: 14,
    color: '#007AFF',
    fontWeight: 'bold',
  },
  sectionContainer: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 16,
  },
  costSummary: {
    marginBottom: 16,
  },
  costSummaryText: {
    fontSize: 16,
    color: '#333',
    fontWeight: 'bold',
    marginBottom: 8,
  },
  loanBreakdown: {
    marginLeft: 16,
  },
  loanText: {
    fontSize: 14,
    color: '#666',
    marginBottom: 4,
  },
  stagesTable: {
    backgroundColor: '#f8f9fa',
    borderRadius: 8,
    overflow: 'hidden',
    marginTop: 8,
  },
  tableHeader: {
    flexDirection: 'row',
    backgroundColor: '#e9ecef',
    paddingVertical: 12,
    paddingHorizontal: 8,
  },
  tableHeaderText: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#333',
    textAlign: 'center',
  },
  tableRow: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderBottomColor: '#dee2e6',
    paddingVertical: 12,
    paddingHorizontal: 8,
    backgroundColor: '#fff',
  },
  tableCell: {
    fontSize: 14,
    color: '#333',
    textAlign: 'center',
  },
  stageName: {
    fontSize: 14,
    color: '#333',
    fontWeight: '500',
    textAlign: 'left',
  },
  stageDescription: {
    fontSize: 12,
    color: '#666',
    textAlign: 'left',
    marginTop: 2,
  },
  percentageCell: {
    fontWeight: 'bold',
  },
  methodCell: {
    fontWeight: '500',
  },
  loanConfig: {
    backgroundColor: '#f8f9fa',
    borderRadius: 8,
    padding: 16,
    marginTop: 8,
  },
  loanInputGroup: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  loanLabel: {
    fontSize: 16,
    color: '#333',
    flex: 1,
  },
  percentageInputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  percentageInput: {
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    fontSize: 16,
    color: '#333',
    width: 50,
    textAlign: 'center',
  },
  percentageSymbol: {
    fontSize: 16,
    color: '#333',
    marginLeft: 4,
  },
  formGroup: {
    marginBottom: 20,
  },
  label: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginBottom: 6,
  },
  input: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 16,
    backgroundColor: '#fff',
  },
  textArea: {
    height: 100,
    textAlignVertical: 'top',
  },
  totalSection: {
    backgroundColor: '#f8f9fa',
    borderRadius: 8,
    padding: 16,
    marginBottom: 24,
  },
  totalTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 12,
    textAlign: 'center',
  },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  totalLabel: {
    fontSize: 16,
    color: '#333',
  },
  totalAmount: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
  },
  finalTotalRow: {
    borderTopWidth: 1,
    borderTopColor: '#dee2e6',
    paddingTop: 8,
    marginTop: 8,
  },
  finalTotalLabel: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
  },
  finalTotalAmount: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#007AFF',
  },
  termsSection: {
    marginBottom: 24,
  },
  termsSectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 16,
  },
  viewTermsButton: {
    backgroundColor: '#007AFF',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 8,
    marginBottom: 16,
    alignItems: 'center',
  },
  viewTermsButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  checkboxContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
  },
  checkbox: {
    width: 24,
    height: 24,
    borderWidth: 2,
    borderColor: '#ddd',
    borderRadius: 4,
    marginRight: 12,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#fff',
  },
  checkboxChecked: {
    backgroundColor: '#28a745',
    borderColor: '#28a745',
  },
  checkmark: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
  checkboxText: {
    fontSize: 16,
    color: '#333',
    flex: 1,
    lineHeight: 22,
  },
  submitButton: {
    backgroundColor: '#28a745',
    paddingVertical: 16,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 16,
  },
  submitButtonDisabled: {
    backgroundColor: '#ccc',
  },
  submitButtonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
  },
  submitButtonTextDisabled: {
    color: '#999',
  },
});
