import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  TouchableOpacity,
  Alert,
  ScrollView,
} from 'react-native';
import { RegistryFormData, PaymentScheduleData } from '@/app/book-flat';

interface Props {
  registryData: RegistryFormData;
  initialData: PaymentScheduleData;
  onSubmit: (data: PaymentScheduleData) => void;
  onBack: () => void;
}

// Dummy promo codes with discounts
const PROMO_CODES = {
  'SAVE10': { discount: 10, description: '10% discount' },
  'FLAT5': { discount: 5, description: '5% flat discount' },
  'WELCOME15': { discount: 15, description: '15% welcome discount' },
  'NEWYEAR20': { discount: 20, description: '20% New Year special' },
};

const FLAT_AMOUNT = 5200000; // 52 lakhs

export default function PaymentScheduleForm({ registryData, initialData, onSubmit, onBack }: Props) {
  const [formData, setFormData] = useState<PaymentScheduleData>(initialData);
  const [appliedPromo, setAppliedPromo] = useState<string>('');
  const [promoDiscount, setPromoDiscount] = useState<number>(0);
  const [promoMessage, setPromoMessage] = useState<string>('');

  const handleInputChange = (field: keyof PaymentScheduleData, value: string) => {
    setFormData(prev => ({
      ...prev,
      [field]: value,
    }));
  };

  const calculateTotal = () => {
    const advance = parseFloat(formData.advance) || 0;
    const bookingBasement = parseFloat(formData.bookingBasement) || 0;
    const slab = parseFloat(formData.slab) || 0;
    const bricksWork = parseFloat(formData.bricksWork) || 0;
    const plaster = parseFloat(formData.plaster) || 0;
    const finishing = parseFloat(formData.finishing) || 0;
    
    return advance + bookingBasement + slab + bricksWork + plaster + finishing;
  };

  const applyPromoCode = () => {
    const promoCode = formData.promoCode.toUpperCase();
    if (PROMO_CODES[promoCode as keyof typeof PROMO_CODES]) {
      const promo = PROMO_CODES[promoCode as keyof typeof PROMO_CODES];
      const total = calculateTotal();
      const discountAmount = (total * promo.discount) / 100;
      
      setAppliedPromo(promoCode);
      setPromoDiscount(discountAmount);
      setPromoMessage(`🎉 Congratulations! You saved ₹${discountAmount.toLocaleString('en-IN')} with ${promo.description}!`);
    } else {
      setAppliedPromo('');
      setPromoDiscount(0);
      setPromoMessage('❌ Invalid promo code. Please try again.');
    }
  };

  const getFinalTotal = () => {
    return calculateTotal() - promoDiscount;
  };

  const validateForm = () => {
    const { advance, bookingBasement, slab, bricksWork, plaster, finishing } = formData;

    if (!advance.trim()) {
      Alert.alert('Error', 'Please enter advance amount');
      return false;
    }

    if (!bookingBasement.trim()) {
      Alert.alert('Error', 'Please enter booking basement amount');
      return false;
    }

    if (!slab.trim()) {
      Alert.alert('Error', 'Please enter slab amount');
      return false;
    }

    if (!bricksWork.trim()) {
      Alert.alert('Error', 'Please enter bricks work amount');
      return false;
    }

    if (!plaster.trim()) {
      Alert.alert('Error', 'Please enter plaster amount');
      return false;
    }

    if (!finishing.trim()) {
      Alert.alert('Error', 'Please enter finishing amount');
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
        <View style={styles.summaryRow}>
          <Text style={styles.summaryLabel}>Flat Amount:</Text>
          <Text style={styles.summaryValue}>₹{FLAT_AMOUNT.toLocaleString('en-IN')}</Text>
        </View>
      </View>

      {/* Payment Fields */}
      <View style={styles.formGroup}>
        <Text style={styles.label}>Advance (Flexible) *</Text>
        <TextInput
          style={styles.input}
          value={formData.advance}
          onChangeText={(value) => handleInputChange('advance', value)}
          placeholder="Enter advance amount"
          placeholderTextColor="#999"
          keyboardType="numeric"
          returnKeyType="next"
          blurOnSubmit={false}
        />
      </View>

      <View style={styles.formGroup}>
        <Text style={styles.label}>Booking Basement *</Text>
        <TextInput
          style={styles.input}
          value={formData.bookingBasement}
          onChangeText={(value) => handleInputChange('bookingBasement', value)}
          placeholder="Enter booking basement amount"
          placeholderTextColor="#999"
          keyboardType="numeric"
          returnKeyType="next"
          blurOnSubmit={false}
        />
      </View>

      <View style={styles.formGroup}>
        <Text style={styles.label}>Slab *</Text>
        <TextInput
          style={styles.input}
          value={formData.slab}
          onChangeText={(value) => handleInputChange('slab', value)}
          placeholder="Enter slab amount"
          placeholderTextColor="#999"
          keyboardType="numeric"
          returnKeyType="next"
          blurOnSubmit={false}
        />
      </View>

      <View style={styles.formGroup}>
        <Text style={styles.label}>Bricks Work *</Text>
        <TextInput
          style={styles.input}
          value={formData.bricksWork}
          onChangeText={(value) => handleInputChange('bricksWork', value)}
          placeholder="Enter bricks work amount"
          placeholderTextColor="#999"
          keyboardType="numeric"
          returnKeyType="next"
          blurOnSubmit={false}
        />
      </View>

      <View style={styles.formGroup}>
        <Text style={styles.label}>Plaster *</Text>
        <TextInput
          style={styles.input}
          value={formData.plaster}
          onChangeText={(value) => handleInputChange('plaster', value)}
          placeholder="Enter plaster amount"
          placeholderTextColor="#999"
          keyboardType="numeric"
          returnKeyType="next"
          blurOnSubmit={false}
        />
      </View>

      <View style={styles.formGroup}>
        <Text style={styles.label}>Finishing *</Text>
        <TextInput
          style={styles.input}
          value={formData.finishing}
          onChangeText={(value) => handleInputChange('finishing', value)}
          placeholder="Enter finishing amount"
          placeholderTextColor="#999"
          keyboardType="numeric"
          returnKeyType="next"
          blurOnSubmit={false}
        />
      </View>

      {/* Total Payable Section */}
      <View style={styles.totalSection}>
        <Text style={styles.totalTitle}>Total Payable</Text>
        <View style={styles.totalRow}>
          <Text style={styles.totalLabel}>Subtotal:</Text>
          <Text style={styles.totalAmount}>₹{calculateTotal().toLocaleString('en-IN')}</Text>
        </View>
        {promoDiscount > 0 && (
          <View style={styles.totalRow}>
            <Text style={styles.discountLabel}>Discount ({appliedPromo}):</Text>
            <Text style={styles.discountAmount}>-₹{promoDiscount.toLocaleString('en-IN')}</Text>
          </View>
        )}
        <View style={[styles.totalRow, styles.finalTotalRow]}>
          <Text style={styles.finalTotalLabel}>Final Total:</Text>
          <Text style={styles.finalTotalAmount}>₹{getFinalTotal().toLocaleString('en-IN')}</Text>
        </View>
      </View>

      {/* Promo Code Section */}
      <View style={styles.formGroup}>
        <Text style={styles.label}>Promo Code (Optional)</Text>
        <View style={styles.promoContainer}>
          <TextInput
            style={styles.promoInput}
            value={formData.promoCode}
            onChangeText={(value) => handleInputChange('promoCode', value)}
            placeholder="Enter promo code"
            placeholderTextColor="#999"
            autoCapitalize="characters"
            returnKeyType="done"
          />
          <TouchableOpacity style={styles.applyButton} onPress={applyPromoCode}>
            <Text style={styles.applyButtonText}>Apply</Text>
          </TouchableOpacity>
        </View>
        {promoMessage ? (
          <Text style={[styles.promoMessage, promoDiscount > 0 ? styles.successMessage : styles.errorMessage]}>
            {promoMessage}
          </Text>
        ) : null}
        <Text style={styles.promoHint}>
          Try: SAVE10, FLAT5, WELCOME15, NEWYEAR20
        </Text>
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

      {/* Terms & Conditions */}
      <View style={styles.termsContainer}>
        <Text style={styles.termsTitle}>Terms & Conditions</Text>
        <Text style={styles.termsText}>
          • All payments are subject to applicable taxes{'\n'}
          • Advance amount is non-refundable{'\n'}
          • Payment schedule is as per construction milestones{'\n'}
          • Registration charges and stamp duty are extra{'\n'}
          • Possession timeline as per agreement{'\n'}
          • Promo code discounts are subject to terms{'\n'}
          • All disputes subject to local jurisdiction
        </Text>
      </View>

      <TouchableOpacity style={styles.submitButton} onPress={handleSubmit}>
        <Text style={styles.submitButtonText}>Book My Flat</Text>
      </TouchableOpacity>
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
  formGroup: {
    marginBottom: 12,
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
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#dee2e6',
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
  discountLabel: {
    fontSize: 16,
    color: '#28a745',
  },
  discountAmount: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#28a745',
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
  promoContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  promoInput: {
    flex: 1,
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 16,
    backgroundColor: '#fff',
    marginRight: 8,
  },
  applyButton: {
    backgroundColor: '#007AFF',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 8,
  },
  applyButtonText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 14,
  },
  promoMessage: {
    marginTop: 8,
    fontSize: 14,
    fontWeight: '500',
  },
  successMessage: {
    color: '#28a745',
  },
  errorMessage: {
    color: '#dc3545',
  },
  promoHint: {
    fontSize: 12,
    color: '#666',
    marginTop: 4,
    fontStyle: 'italic',
  },
  termsContainer: {
    backgroundColor: '#fff3cd',
    borderRadius: 8,
    padding: 12,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#ffeaa7',
  },
  termsTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#856404',
    marginBottom: 8,
  },
  termsText: {
    fontSize: 13,
    color: '#856404',
    lineHeight: 18,
  },
  submitButton: {
    backgroundColor: '#28a745',
    paddingVertical: 16,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 16,
  },
  submitButtonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
  },
});
