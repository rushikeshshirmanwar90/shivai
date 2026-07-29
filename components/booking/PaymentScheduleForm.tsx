import { PaymentScheduleData, RegistryFormData } from '@/app/book-flat';
import DatePickerModal from '@/components/common/DatePickerModal';
import { Ionicons } from '@expo/vector-icons';
import React, { useState } from 'react';
import {
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View
} from 'react-native';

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
    id: 'booking-token',
    stage: 'Booking / Token Payment',
    description: 'confirmed after full payment',
    percentage: 25,
    paymentMethod: 'Self'
  },
  {
    id: 'foundation-work',
    stage: 'Foundation Work',
    description: 'Sale Deed',
    percentage: 5,
    paymentMethod: 'Self'
  },
  {
    id: 'floor-slab',
    stage: 'Selected Floor Slab Work',
    description: '',
    percentage: 25,
    paymentMethod: 'Bank'
  },
  {
    id: 'brickwork-plumbing',
    stage: 'Brickwork + Plumbing + Electrical + Plaster Work',
    description: '',
    percentage: 25,
    paymentMethod: 'Bank'
  },
  {
    id: 'final-works',
    stage: 'Final Works',
    description: 'Includes Putty, Granite, Wall Tiles & Flooring',
    percentage: 10,
    paymentMethod: 'Bank'
  },
  {
    id: 'finishing-work',
    stage: 'Finishing Work',
    description: 'Includes Painting & Final Touch-ups',
    percentage: 5,
    paymentMethod: 'Bank'
  },
  {
    id: 'registry',
    stage: 'Registry',
    description: '',
    percentage: 5,
    paymentMethod: 'Self'
  }
];

export default function PaymentScheduleForm({ registryData, initialData, onSubmit, onBack }: Props) {
  const [formData, setFormData] = useState<PaymentScheduleData>({
    ...initialData,
    homeLoanAmount: initialData.homeLoanAmount || '3120000', // Default 60% of 52 lakhs
    homeLoanPercentage: initialData.homeLoanPercentage || '60.0',
    selfContributionPercentage: initialData.selfContributionPercentage || '40.0'
  });
  const [paymentDates, setPaymentDates] = useState<{ [key: string]: Date | null }>({
    'booking-token': null,
    'foundation-work': null,
    'floor-slab': null,
    'brickwork-plumbing': null,
    'final-works': null,
    'finishing-work': null,
    'registry': null
  });
  // Single date-picker modal controlled by which stage is being edited
  const [currentDateField, setCurrentDateField] = useState<string | null>(null);

  // Payment method per stage — defaults to the values defined in PAYMENT_STAGES,
  // but the user can toggle each between "Self" and "Bank".
  const [paymentMethods, setPaymentMethods] = useState<{ [key: string]: string }>(
    PAYMENT_STAGES.reduce(
      (acc, s) => ({ ...acc, [s.id]: s.paymentMethod }),
      {} as { [key: string]: string }
    )
  );

  const toggleMethod = (stageId: string) => {
    setPaymentMethods(prev => ({
      ...prev,
      [stageId]: prev[stageId] === 'Self' ? 'Bank' : 'Self',
    }));
  };

  const handleInputChange = (field: keyof PaymentScheduleData, value: string | boolean) => {
    setFormData(prev => ({
      ...prev,
      [field]: value,
    }));
  };

  const openDatePicker = (stageId: string) => {
    setCurrentDateField(stageId);
  };

  const handleDateConfirm = (selectedDate: Date) => {
    if (currentDateField) {
      setPaymentDates(prev => ({
        ...prev,
        [currentDateField]: selectedDate,
      }));
    }
    setCurrentDateField(null);
  };

  const formatDate = (date: Date | null): string => {
    if (!date) return 'Select Date';
    return date.toLocaleDateString('en-GB'); // DD/MM/YYYY format
  };

  const formatDateForDatabase = (date: Date): string => {
    return date.toISOString(); // ISO format for database storage
  };

  const calculateHomeLoanAmount = () => {
    const percentage = parseFloat(formData.homeLoanPercentage) || 60;
    return (FLAT_AMOUNT * percentage) / 100;
  };

  const calculateSelfContributionAmount = () => {
    const percentage = parseFloat(formData.selfContributionPercentage) || 40;
    return (FLAT_AMOUNT * percentage) / 100;
  };

  const handleLoanAmountChange = (loanAmount: string) => {
    const amount = parseFloat(loanAmount) || 0;
    
    // Ensure loan amount doesn't exceed flat amount
    if (amount > FLAT_AMOUNT) {
      Alert.alert('Error', `Loan amount cannot exceed flat cost of ₹${FLAT_AMOUNT.toLocaleString('en-IN')}`);
      return;
    }

    // Calculate percentages
    const loanPercentage = (amount / FLAT_AMOUNT) * 100;
    const selfContributionPercentage = 100 - loanPercentage;
    
    // Update form data
    handleInputChange('homeLoanAmount', loanAmount);
    handleInputChange('homeLoanPercentage', loanPercentage.toFixed(1));
    handleInputChange('selfContributionPercentage', selfContributionPercentage.toFixed(1));
  };

  const validateForm = () => {
    if (!formData.termsAccepted) {
      Alert.alert('Error', 'Please accept the terms and conditions to proceed');
      return false;
    }
    
    // Check if all payment dates are selected
    const emptyDates = PAYMENT_STAGES.filter(stage => !paymentDates[stage.id]);
    if (emptyDates.length > 0) {
      Alert.alert('Error', 'Please select dates for all payment stages');
      return false;
    }
    
    return true;
  };

  const handleSubmit = () => {
    if (validateForm()) {
      // Convert dates to database format and include in form data
      const formattedDates: { [key: string]: string } = {};
      Object.keys(paymentDates).forEach(stageId => {
        if (paymentDates[stageId]) {
          formattedDates[stageId] = formatDateForDatabase(paymentDates[stageId]!);
        }
      });

      const dataWithDates = {
        ...formData,
        paymentDates: formattedDates,
        paymentMethods, // per-stage Self/Bank selection
        // Add customer info for notification purposes
        customerName: registryData.name,
        customerMobile: registryData.mobileNumber,
        projectName: getSelectedProjectName(),
        flatNumber: registryData.selectedFlat
      };
      onSubmit(dataWithDates);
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
          <Text style={styles.costSummaryText}>- Total Flat Cost: ₹{FLAT_AMOUNT.toLocaleString('en-IN')}</Text>
          <View style={styles.loanBreakdown}>
            <Text style={styles.loanText}>
              Home Loan: {formData.homeLoanPercentage}% = ₹{calculateHomeLoanAmount().toLocaleString('en-IN')}*
            </Text>
            <Text style={styles.loanText}>
              Self Contribution: {formData.selfContributionPercentage}% = ₹{calculateSelfContributionAmount().toLocaleString('en-IN')}*
            </Text>
          </View>
        </View>

        {/* Payment Stages Table */}
        <ScrollView horizontal showsHorizontalScrollIndicator={true} style={styles.tableScrollContainer}>
          <View style={styles.stagesTable}>
            <View style={styles.tableHeader}>
              <Text style={[styles.tableHeaderText, { width: 200 }]}>Stage</Text>
              <Text style={[styles.tableHeaderText, { width: 60 }]}>%</Text>
              <Text style={[styles.tableHeaderText, { width: 140 }]}>Payment Date</Text>
              <Text style={[styles.tableHeaderText, { width: 80 }]}>Method</Text>
            </View>

            {PAYMENT_STAGES.map((stage, index) => (
              <View key={index} style={styles.tableRow}>
                <View style={{ width: 200 }}>
                  <Text style={styles.stageName}>{stage.stage}</Text>
                  {stage.description && (
                    <Text style={styles.stageDescription}>{stage.description}</Text>
                  )}
                </View>
                <Text style={[styles.tableCell, styles.percentageCell, { width: 60 }]}>
                  {stage.percentage}%
                </Text>
                <View style={{ width: 140, paddingHorizontal: 4 }}>
                  <TouchableOpacity
                    style={[
                      styles.datePickerButton,
                      paymentDates[stage.id] && styles.datePickerButtonFilled,
                    ]}
                    onPress={() => openDatePicker(stage.id)}
                  >
                    <Text style={[
                      styles.datePickerText,
                      !paymentDates[stage.id] && styles.datePickerPlaceholder
                    ]}>
                      {formatDate(paymentDates[stage.id])}
                    </Text>
                  </TouchableOpacity>
                </View>
                <View style={{ width: 80, paddingHorizontal: 4, justifyContent: 'center' }}>
                  <TouchableOpacity
                    style={[
                      styles.methodToggle,
                      paymentMethods[stage.id] === 'Bank' ? styles.methodBank : styles.methodSelf,
                    ]}
                    onPress={() => toggleMethod(stage.id)}
                    activeOpacity={0.7}
                  >
                    <Text style={[
                      styles.methodToggleText,
                      paymentMethods[stage.id] === 'Bank' ? styles.methodTextBank : styles.methodTextSelf,
                    ]}>
                      {paymentMethods[stage.id]}
                    </Text>
                    <Ionicons
                      name="swap-vertical"
                      size={11}
                      color={paymentMethods[stage.id] === 'Bank' ? '#1D4ED8' : '#166534'}
                    />
                  </TouchableOpacity>
                </View>
              </View>
            ))}
          </View>
        </ScrollView>
      </View>

      {/* Loan Configuration */}
      <View style={styles.sectionContainer}>
        <Text style={styles.sectionTitle}>Loan Configuration</Text>
        <Text style={styles.sectionNote}>
          Enter your home loan amount. The system will automatically calculate percentages and self contribution.
        </Text>
        <View style={styles.loanConfig}>
          <View style={styles.loanInputGroup}>
            <Text style={styles.loanLabel}>Home Loan Amount:</Text>
            <View style={styles.amountInputContainer}>
              <Text style={styles.currencySymbol}>₹</Text>
              <TextInput
                style={styles.amountInput}
                value={formData.homeLoanAmount || ''}
                onChangeText={handleLoanAmountChange}
                keyboardType="numeric"
                placeholder="3120000"
                placeholderTextColor="#94A3B8"
              />
            </View>
          </View>
          
          <View style={styles.calculatedRow}>
            <View style={styles.calculatedItem}>
              <Text style={styles.calculatedLabel}>Loan Percentage:</Text>
              <Text style={styles.calculatedValue}>{formData.homeLoanPercentage}%</Text>
            </View>
            <View style={styles.calculatedItem}>
              <Text style={styles.calculatedLabel}>Self Contribution:</Text>
              <Text style={styles.calculatedValue}>₹{calculateSelfContributionAmount().toLocaleString('en-IN')}</Text>
            </View>
          </View>
          
          <View style={styles.calculatedRow}>
            <View style={styles.calculatedItem}>
              <Text style={styles.calculatedLabel}>Self Contribution %:</Text>
              <Text style={styles.calculatedValue}>{formData.selfContributionPercentage}%</Text>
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
          placeholderTextColor="#94A3B8"
          multiline
          numberOfLines={4}
          returnKeyType="done"
          blurOnSubmit={true}
        />
      </View>

      {/* Terms & Conditions Acceptance */}
      <View style={styles.termsAcceptanceSection}>
        <TouchableOpacity 
          style={styles.checkboxContainer}
          onPress={() => handleInputChange('termsAccepted', !formData.termsAccepted)}
        >
          <View style={[styles.checkbox, formData.termsAccepted && styles.checkboxChecked]}>
            {formData.termsAccepted && <Text style={styles.checkmark}>✓</Text>}
          </View>
          <Text style={styles.checkboxText}>
            I have read and agree to all the terms and conditions mentioned below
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

      {/* Terms & Conditions Section */}
      <View style={styles.termsSection}>
        <Text style={styles.termsSectionTitle}>Terms & Conditions</Text>
        
        <View style={styles.termsContainer}>
          <View style={styles.termsContent}>
            <View style={styles.termsSubSection}>
              <Text style={styles.termsSubTitle}>Property Transfer & Ownership</Text>
              <Text style={styles.termsText}>
                • No Property/Flat Transfer Allowed During Construction{'\n'}
                • Full Ownership After Registration And Possession{'\n'}
                • Builder Retains Rights Until Then{'\n'}
                • Internal Changes Are Allowed Only In Brickwork Map
              </Text>
            </View>

            <View style={styles.termsSubSection}>
              <Text style={styles.termsSubTitle}>Amenities & Liability</Text>
              <Text style={styles.termsText}>
                • Non-refundable Amenities, As Per Brochure{'\n'}
                • The Company Is Not Liable For Delays Caused By Natural Disasters Or Legal Issues{'\n'}
                • Interior designer work will not be permitted before possession
              </Text>
            </View>

            <View style={styles.termsSubSection}>
              <Text style={styles.termsSubTitle}>Customer Responsibilities</Text>
              <Text style={styles.termsText}>
                • The Customer Is Responsible For Paying Registration Fees, Taxes, And Related Charges{'\n'}
                • Any Extra Costs Arising From Changes Must Be Borne By The Customer{'\n'}
                • All required loan documents must be submitted at the time of booking (if proceeding through home loan){'\n'}
                • If paying full amount through self contribution, all PDC cheques must be submitted at the time of booking
              </Text>
            </View>

            <View style={styles.termsSubSection}>
              <Text style={styles.termsSubTitle}>Cancellation & Refund Policy</Text>
              <Text style={styles.termsText}>
                • No Interest Will Be Paid On Cancellation{'\n'}
                • If Flat Booking Is Cancelled, Refund Will Be Issued Only After The Flat Is Resold{'\n'}
                • 10% Cancellation Deduction Charge + 1% GST will be applied{'\n'}
                • If Payment Is Delayed Beyond The Due Date, the Company Reserves The Right To Cancel Your Booking Without Prior Notice
              </Text>
            </View>

            <View style={styles.termsSubSection}>
              <Text style={styles.termsSubTitle}>Payment Terms</Text>
              <Text style={styles.termsText}>
                • All payments for each stage must be made in advance before commencement of the respective work{'\n'}
                • Payment delay beyond 31 days from due date may result in suspension of offers or discounts{'\n'}
                • 60% of the total cost will be covered through Bank Loan and 40% through Self Contribution{'\n'}
                • Bank Loan Amount May Vary; The Company Is Not Responsible
              </Text>
            </View>

            <View style={styles.termsSubSection}>
              <Text style={styles.termsImportantTitle}>Important Notice</Text>
              <Text style={styles.termsImportantText}>
                Booking Confirms Acceptance Of All Terms And Conditions
              </Text>
            </View>
          </View>
        </View>
      </View>

      {/* Reusable date picker modal (shared across all payment stages) */}
      <DatePickerModal
        visible={!!currentDateField}
        value={currentDateField ? paymentDates[currentDateField] : null}
        minimumDate={new Date()}
        title={
          currentDateField
            ? PAYMENT_STAGES.find(s => s.id === currentDateField)?.stage || 'Select Payment Date'
            : 'Select Payment Date'
        }
        onConfirm={handleDateConfirm}
        onClose={() => setCurrentDateField(null)}
      />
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
    color: '#0F172A',
    marginBottom: 16,
    textAlign: 'center',
  },
  summaryCard: {
    backgroundColor: '#F1F5F9',
    borderRadius: 8,
    padding: 12,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#1E3A5F',
  },
  summaryTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1E3A5F',
    marginBottom: 8,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  summaryLabel: {
    fontSize: 14,
    color: '#0F172A',
    fontWeight: '500',
  },
  summaryValue: {
    fontSize: 14,
    color: '#1E3A5F',
    fontWeight: 'bold',
  },
  sectionContainer: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#0F172A',
    marginBottom: 8,
  },
  sectionNote: {
    fontSize: 14,
    color: '#64748B',
    marginBottom: 16,
    fontStyle: 'italic',
  },
  costSummary: {
    marginBottom: 16,
  },
  costSummaryText: {
    fontSize: 16,
    color: '#0F172A',
    fontWeight: 'bold',
    marginBottom: 8,
  },
  loanBreakdown: {
    marginLeft: 16,
  },
  loanText: {
    fontSize: 14,
    color: '#64748B',
    marginBottom: 4,
  },
  tableScrollContainer: {
    marginTop: 8,
  },
  stagesTable: {
    backgroundColor: '#F8FAFC',
    borderRadius: 8,
    overflow: 'hidden',
    minWidth: 480, // Increased width to accommodate date picker button
  },
  tableHeader: {
    flexDirection: 'row',
    backgroundColor: '#F1F5F9',
    paddingVertical: 12,
    paddingHorizontal: 8,
  },
  tableHeaderText: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#0F172A',
    textAlign: 'center',
  },
  tableRow: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
    paddingVertical: 12,
    paddingHorizontal: 8,
    backgroundColor: '#fff',
  },
  tableCell: {
    fontSize: 14,
    color: '#0F172A',
    textAlign: 'center',
  },
  stageName: {
    fontSize: 14,
    color: '#0F172A',
    fontWeight: '500',
    textAlign: 'left',
  },
  stageDescription: {
    fontSize: 12,
    color: '#64748B',
    textAlign: 'left',
    marginTop: 2,
  },
  percentageCell: {
    fontWeight: 'bold',
  },
  datePickerButton: {
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 4,
    paddingHorizontal: 8,
    paddingVertical: 8,
    minHeight: 36,
    justifyContent: 'center',
    alignItems: 'center',
  },
  datePickerButtonFilled: {
    backgroundColor: '#EFF6FF',
    borderColor: '#2563EB',
  },
  datePickerText: {
    fontSize: 12,
    color: '#0F172A',
    textAlign: 'center',
  },
  datePickerPlaceholder: {
    color: '#94A3B8',
  },
  methodCell: {
    fontWeight: '500',
  },
  methodToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
    borderWidth: 1,
    borderRadius: 6,
    paddingVertical: 6,
    paddingHorizontal: 4,
    minHeight: 36,
  },
  methodSelf: {
    backgroundColor: '#F0FDF4',
    borderColor: '#16A34A',
  },
  methodBank: {
    backgroundColor: '#EFF6FF',
    borderColor: '#2563EB',
  },
  methodToggleText: {
    fontSize: 12,
    fontWeight: '700',
  },
  methodTextSelf: {
    color: '#166534',
  },
  methodTextBank: {
    color: '#1D4ED8',
  },
  loanConfig: {
    backgroundColor: '#F8FAFC',
    borderRadius: 8,
    padding: 16,
    marginTop: 8,
  },
  loanInputGroup: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  loanLabel: {
    fontSize: 16,
    color: '#0F172A',
    flex: 1,
    fontWeight: '500',
  },
  amountInputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  currencySymbol: {
    fontSize: 16,
    color: '#0F172A',
    marginRight: 4,
    fontWeight: '500',
  },
  amountInput: {
    fontSize: 16,
    color: '#0F172A',
    minWidth: 100,
    textAlign: 'right',
  },
  calculatedRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  calculatedItem: {
    flex: 1,
    marginHorizontal: 4,
  },
  calculatedLabel: {
    fontSize: 14,
    color: '#64748B',
    marginBottom: 4,
  },
  calculatedValue: {
    fontSize: 16,
    color: '#1E3A5F',
    fontWeight: 'bold',
    backgroundColor: '#F1F5F9',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
    textAlign: 'center',
  },
  percentageInputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  percentageInput: {
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    fontSize: 16,
    color: '#0F172A',
    width: 50,
    textAlign: 'center',
  },
  percentageSymbol: {
    fontSize: 16,
    color: '#0F172A',
    marginLeft: 4,
  },
  formGroup: {
    marginBottom: 20,
  },
  label: {
    fontSize: 16,
    fontWeight: '600',
    color: '#0F172A',
    marginBottom: 6,
  },
  input: {
    borderWidth: 1,
    borderColor: '#E2E8F0',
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
    backgroundColor: '#F8FAFC',
    borderRadius: 8,
    padding: 16,
    marginBottom: 24,
  },
  totalTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#0F172A',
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
    color: '#0F172A',
  },
  totalAmount: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#0F172A',
  },
  finalTotalRow: {
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
    paddingTop: 8,
    marginTop: 8,
  },
  finalTotalLabel: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#0F172A',
  },
  finalTotalAmount: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1E3A5F',
  },
  termsAcceptanceSection: {
    marginBottom: 20,
    marginTop: 16,
  },
  termsSection: {
    marginBottom: 24,
    marginTop: 24,
  },
  termsSectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#0F172A',
    marginBottom: 16,
  },
  termsContainer: {
    backgroundColor: '#F8FAFC',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    marginBottom: 16,
  },
  termsContent: {
    padding: 16,
  },
  termsSubSection: {
    marginBottom: 16,
  },
  termsSubTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#1E3A5F',
    marginBottom: 8,
  },
  termsText: {
    fontSize: 13,
    color: '#0F172A',
    lineHeight: 18,
    textAlign: 'justify',
  },
  termsImportantTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#DC2626',
    marginBottom: 8,
    textAlign: 'center',
  },
  termsImportantText: {
    fontSize: 14,
    color: '#DC2626',
    fontWeight: 'bold',
    textAlign: 'center',
    backgroundColor: '#FFFBEB',
    padding: 12,
    borderRadius: 6,
  },
  viewTermsButton: {
    backgroundColor: '#1E3A5F',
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
    borderColor: '#E2E8F0',
    borderRadius: 4,
    marginRight: 12,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#fff',
  },
  checkboxChecked: {
    backgroundColor: '#1E3A5F',
    borderColor: '#1E3A5F',
  },
  checkmark: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
  checkboxText: {
    fontSize: 16,
    color: '#0F172A',
    flex: 1,
    lineHeight: 22,
  },
  submitButton: {
    backgroundColor: '#1E3A5F',
    paddingVertical: 16,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 16,
  },
  submitButtonDisabled: {
    backgroundColor: '#CBD5E1',
  },
  submitButtonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
  },
  submitButtonTextDisabled: {
    color: '#94A3B8',
  },
});
