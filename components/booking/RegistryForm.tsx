import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  TouchableOpacity,
  Alert,
} from 'react-native';
import RNPickerSelect from 'react-native-picker-select';
import { RegistryFormData } from '@/app/book-flat';
import { colors, radius, spacing, typography } from '@/constants/design';

interface Props {
  initialData: RegistryFormData;
  assignment?: any; // The assigned flat (real projectId / unitId / names)
  onSubmit: (data: RegistryFormData) => void;
  onBack: () => void;
}

// Mock data - In a real app, this would come from your API
const PROJECTS = [
  { label: 'Shivai Heights - Nanded', value: 'shivai-heights-nanded' },
  { label: 'Shivai Residency - Phase 1', value: 'shivai-residency-1' },
  { label: 'Shivai Gardens - Aurangabad', value: 'shivai-gardens-aurangabad' },
  { label: 'Shivai Paradise - Latur', value: 'shivai-paradise-latur' },
  { label: 'Shivai Towers - Pune', value: 'shivai-towers-pune' },
  { label: 'Shivai Enclave - Mumbai', value: 'shivai-enclave-mumbai' },
  { label: 'Shivai Villa - Nashik', value: 'shivai-villa-nashik' },
  { label: 'Shivai Apartments - Nagpur', value: 'shivai-apartments-nagpur' },
];

const FLATS = {
  'shivai-heights-nanded': [
    { label: 'A-101 (1BHK) - ₹25 Lakh', value: 'A-101' },
    { label: 'A-102 (1BHK) - ₹25 Lakh', value: 'A-102' },
    { label: 'A-201 (2BHK) - ₹35 Lakh', value: 'A-201' },
    { label: 'A-202 (2BHK) - ₹35 Lakh', value: 'A-202' },
    { label: 'A-301 (3BHK) - ₹45 Lakh', value: 'A-301' },
    { label: 'B-101 (1BHK) - ₹26 Lakh', value: 'B-101' },
    { label: 'B-102 (1BHK) - ₹26 Lakh', value: 'B-102' },
    { label: 'B-201 (2BHK) - ₹36 Lakh', value: 'B-201' },
    { label: 'B-202 (2BHK) - ₹36 Lakh', value: 'B-202' },
    { label: 'B-301 (3BHK) - ₹46 Lakh', value: 'B-301' },
  ],
  'shivai-residency-1': [
    { label: 'R-101 (2BHK) - ₹32 Lakh', value: 'R-101' },
    { label: 'R-102 (2BHK) - ₹32 Lakh', value: 'R-102' },
    { label: 'R-103 (3BHK) - ₹42 Lakh', value: 'R-103' },
    { label: 'R-201 (2BHK) - ₹33 Lakh', value: 'R-201' },
    { label: 'R-202 (2BHK) - ₹33 Lakh', value: 'R-202' },
    { label: 'R-203 (3BHK) - ₹43 Lakh', value: 'R-203' },
    { label: 'R-301 (3BHK) - ₹44 Lakh', value: 'R-301' },
    { label: 'R-302 (3BHK) - ₹44 Lakh', value: 'R-302' },
  ],
  'shivai-gardens-aurangabad': [
    { label: 'G-101 (1BHK) - ₹28 Lakh', value: 'G-101' },
    { label: 'G-102 (2BHK) - ₹38 Lakh', value: 'G-102' },
    { label: 'G-103 (2BHK) - ₹38 Lakh', value: 'G-103' },
    { label: 'G-201 (2BHK) - ₹39 Lakh', value: 'G-201' },
    { label: 'G-202 (3BHK) - ₹49 Lakh', value: 'G-202' },
    { label: 'G-203 (3BHK) - ₹49 Lakh', value: 'G-203' },
    { label: 'G-301 (3BHK) - ₹50 Lakh', value: 'G-301' },
    { label: 'G-302 (4BHK) - ₹65 Lakh', value: 'G-302' },
  ],
  'shivai-paradise-latur': [
    { label: 'P-101 (1BHK) - ₹22 Lakh', value: 'P-101' },
    { label: 'P-102 (1BHK) - ₹22 Lakh', value: 'P-102' },
    { label: 'P-201 (2BHK) - ₹30 Lakh', value: 'P-201' },
    { label: 'P-202 (2BHK) - ₹30 Lakh', value: 'P-202' },
    { label: 'P-301 (3BHK) - ₹40 Lakh', value: 'P-301' },
    { label: 'P-302 (3BHK) - ₹40 Lakh', value: 'P-302' },
  ],
  'shivai-towers-pune': [
    { label: 'T-101 (2BHK) - ₹55 Lakh', value: 'T-101' },
    { label: 'T-102 (2BHK) - ₹55 Lakh', value: 'T-102' },
    { label: 'T-201 (3BHK) - ₹75 Lakh', value: 'T-201' },
    { label: 'T-202 (3BHK) - ₹75 Lakh', value: 'T-202' },
    { label: 'T-301 (4BHK) - ₹95 Lakh', value: 'T-301' },
    { label: 'T-401 (4BHK) - ₹98 Lakh', value: 'T-401' },
    { label: 'T-501 (Penthouse) - ₹1.2 Crore', value: 'T-501' },
  ],
  'shivai-enclave-mumbai': [
    { label: 'E-101 (1BHK) - ₹85 Lakh', value: 'E-101' },
    { label: 'E-102 (1BHK) - ₹85 Lakh', value: 'E-102' },
    { label: 'E-201 (2BHK) - ₹1.2 Crore', value: 'E-201' },
    { label: 'E-202 (2BHK) - ₹1.2 Crore', value: 'E-202' },
    { label: 'E-301 (3BHK) - ₹1.8 Crore', value: 'E-301' },
    { label: 'E-401 (3BHK) - ₹1.9 Crore', value: 'E-401' },
    { label: 'E-501 (4BHK) - ₹2.5 Crore', value: 'E-501' },
  ],
  'shivai-villa-nashik': [
    { label: 'V-01 (3BHK Villa) - ₹65 Lakh', value: 'V-01' },
    { label: 'V-02 (3BHK Villa) - ₹65 Lakh', value: 'V-02' },
    { label: 'V-03 (4BHK Villa) - ₹85 Lakh', value: 'V-03' },
    { label: 'V-04 (4BHK Villa) - ₹85 Lakh', value: 'V-04' },
    { label: 'V-05 (5BHK Villa) - ₹1.1 Crore', value: 'V-05' },
    { label: 'V-06 (5BHK Villa) - ₹1.1 Crore', value: 'V-06' },
  ],
  'shivai-apartments-nagpur': [
    { label: 'N-101 (2BHK) - ₹42 Lakh', value: 'N-101' },
    { label: 'N-102 (2BHK) - ₹42 Lakh', value: 'N-102' },
    { label: 'N-201 (3BHK) - ₹58 Lakh', value: 'N-201' },
    { label: 'N-202 (3BHK) - ₹58 Lakh', value: 'N-202' },
    { label: 'N-301 (3BHK) - ₹60 Lakh', value: 'N-301' },
    { label: 'N-302 (4BHK) - ₹78 Lakh', value: 'N-302' },
  ],
};

export default function RegistryForm({ initialData, assignment, onSubmit, onBack }: Props) {
  const [formData, setFormData] = useState<RegistryFormData>(initialData);
  const [directions, setDirections] = useState({
    north: '',
    south: '',
    east: '',
    west: '',
  });

  // Real assigned flat data (passed from the customer's property)
  const assignedData = {
    project: assignment?.projectName || 'Not assigned',
    flat: assignment?.sectionName
      ? `${assignment.sectionName} - ${assignment.unitNumber}`
      : (assignment?.unitNumber || 'Not assigned'),
    projectId: assignment?.projectId || '',
    flatId: assignment?.unitId || '',
  };

  // Pre-populate the real assigned project and flat ObjectIds
  React.useEffect(() => {
    if (assignedData.projectId && assignedData.flatId) {
      setFormData(prev => ({
        ...prev,
        selectedProject: assignedData.projectId,
        selectedFlat: assignedData.flatId,
      }));
    }
  }, [assignment]);

  const handleInputChange = (field: keyof RegistryFormData, value: string) => {
    setFormData(prev => ({
      ...prev,
      [field]: value,
    }));
  };

  const handleProjectChange = (value: string) => {
    setFormData(prev => ({
      ...prev,
      selectedProject: value,
      selectedFlat: '', // Reset flat selection when project changes
    }));
  };

  const getAvailableFlats = () => {
    if (!formData.selectedProject) return [];
    return FLATS[formData.selectedProject as keyof typeof FLATS] || [];
  };

  const handleDirectionChange = (direction: keyof typeof directions, value: string) => {
    setDirections(prev => ({
      ...prev,
      [direction]: value,
    }));
    
    // Update the main form data with all directions combined
    const updatedDirections = { ...directions, [direction]: value };
    const directionString = Object.entries(updatedDirections)
      .filter(([_, val]) => val.trim() !== '')
      .map(([key, val]) => `${key}: ${val}`)
      .join(', ');
    
    handleInputChange('direction', directionString);
  };

  const validateForm = () => {
    const { name, mobileNumber, address, adharNumber, panNumber } = formData;

    if (!name.trim()) {
      Alert.alert('Error', 'Please enter your name');
      return false;
    }

    if (!mobileNumber.trim() || mobileNumber.length !== 10) {
      Alert.alert('Error', 'Please enter a valid 10-digit mobile number');
      return false;
    }

    if (!address.trim()) {
      Alert.alert('Error', 'Please enter your address');
      return false;
    }

    if (!adharNumber.trim() || adharNumber.length !== 12) {
      Alert.alert('Error', 'Please enter a valid 12-digit Aadhar number');
      return false;
    }

    // PAN format: ABCDE1234F (5 letters, 4 digits, 1 letter)
    if (!/^[A-Z]{5}[0-9]{4}[A-Z]{1}$/.test(panNumber.trim().toUpperCase())) {
      Alert.alert('Error', 'Please enter a valid PAN number (e.g., ABCDE1234F)');
      return false;
    }

    // Check if at least one direction field is filled
    const hasDirection = Object.values(directions).some(val => val.trim() !== '');
    if (!hasDirection) {
      Alert.alert('Error', 'Please fill at least one direction field');
      return false;
    }

    return true;
  };

  const handleSubmit = () => {
    if (validateForm()) {
      onSubmit(formData);
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Registry Information</Text>
      
      <View style={styles.formGroup}>
        <Text style={styles.label}>Full Name *</Text>
        <TextInput
          style={styles.input}
          value={formData.name}
          onChangeText={(value) => handleInputChange('name', value)}
          placeholder="Enter your full name"
          placeholderTextColor="#999"
          returnKeyType="next"
          blurOnSubmit={false}
        />
      </View>

      <View style={styles.formGroup}>
        <Text style={styles.label}>Mobile Number *</Text>
        <TextInput
          style={styles.input}
          value={formData.mobileNumber}
          onChangeText={(value) => handleInputChange('mobileNumber', value)}
          placeholder="Enter 10-digit mobile number"
          placeholderTextColor="#999"
          keyboardType="numeric"
          maxLength={10}
          returnKeyType="next"
          blurOnSubmit={false}
        />
      </View>

      <View style={styles.formGroup}>
        <Text style={styles.label}>Address *</Text>
        <TextInput
          style={[styles.input, styles.textArea]}
          value={formData.address}
          onChangeText={(value) => handleInputChange('address', value)}
          placeholder="Enter your complete address"
          placeholderTextColor="#999"
          multiline
          numberOfLines={3}
          returnKeyType="next"
          blurOnSubmit={false}
        />
      </View>

      <View style={styles.formGroup}>
        <Text style={styles.label}>Aadhar Number *</Text>
        <TextInput
          style={styles.input}
          value={formData.adharNumber}
          onChangeText={(value) => handleInputChange('adharNumber', value)}
          placeholder="Enter 12-digit Aadhar number"
          placeholderTextColor="#999"
          keyboardType="numeric"
          maxLength={12}
          returnKeyType="next"
          blurOnSubmit={false}
        />
      </View>

      <View style={styles.formGroup}>
        <Text style={styles.label}>PAN Number *</Text>
        <TextInput
          style={styles.input}
          value={formData.panNumber}
          onChangeText={(value) => handleInputChange('panNumber', value.toUpperCase())}
          placeholder="Enter PAN number (e.g., ABCDE1234F)"
          placeholderTextColor="#999"
          maxLength={10}
          autoCapitalize="characters"
          returnKeyType="done"
          blurOnSubmit={true}
        />
      </View>

      <View style={styles.formGroup}>
        <Text style={styles.label}>Assigned Project *</Text>
        <View style={[styles.input, styles.readOnlyInput]}>
          <Text style={styles.readOnlyText}>{assignedData.project}</Text>
        </View>
        <Text style={styles.helperText}>This project was assigned to you by the admin</Text>
      </View>

      <View style={styles.formGroup}>
        <Text style={styles.label}>Assigned Flat *</Text>
        <View style={[styles.input, styles.readOnlyInput]}>
          <Text style={styles.readOnlyText}>{assignedData.flat}</Text>
        </View>
        <Text style={styles.helperText}>This flat was assigned to you by the admin</Text>
      </View>

      <View style={styles.formGroup}>
        <Text style={styles.label}>Direction Details *</Text>
        
        <View style={styles.formGroup}>
          <Text style={styles.label}>North</Text>
          <TextInput
            style={styles.input}
            value={directions.north}
            onChangeText={(value) => handleDirectionChange('north', value)}
            placeholder="What's to the north (e.g., Road, Garden)"
            placeholderTextColor="#999"
            returnKeyType="next"
            blurOnSubmit={false}
          />
        </View>

        <View style={styles.formGroup}>
          <Text style={styles.label}>South</Text>
          <TextInput
            style={styles.input}
            value={directions.south}
            onChangeText={(value) => handleDirectionChange('south', value)}
            placeholder="What's to the south (e.g., Building, Park)"
            placeholderTextColor="#999"
            returnKeyType="next"
            blurOnSubmit={false}
          />
        </View>

        <View style={styles.formGroup}>
          <Text style={styles.label}>East</Text>
          <TextInput
            style={styles.input}
            value={directions.east}
            onChangeText={(value) => handleDirectionChange('east', value)}
            placeholder="What's to the east (e.g., Main Road)"
            placeholderTextColor="#999"
            returnKeyType="next"
            blurOnSubmit={false}
          />
        </View>

        <View style={styles.formGroup}>
          <Text style={styles.label}>West</Text>
          <TextInput
            style={styles.input}
            value={directions.west}
            onChangeText={(value) => handleDirectionChange('west', value)}
            placeholder="What's to the west (e.g., Society, Mall)"
            placeholderTextColor="#999"
            returnKeyType="done"
            blurOnSubmit={true}
          />
        </View>
      </View>

      <TouchableOpacity style={styles.submitButton} onPress={handleSubmit}>
        <Text style={styles.submitButtonText}>Continue to Payment Schedule</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: colors.surface,
    padding: spacing.lg,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: spacing.xl,
  },
  title: {
    fontSize: typography.h2,
    fontWeight: typography.weightBold,
    color: colors.text,
    marginBottom: spacing.lg,
    textAlign: 'center',
  },
  formGroup: {
    marginBottom: spacing.md,
  },
  label: {
    fontSize: typography.caption,
    fontWeight: typography.weightMedium,
    color: colors.textSecondary,
    marginBottom: spacing.sm,
  },
  input: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    fontSize: typography.bodyLg,
    color: colors.text,
    backgroundColor: colors.surface,
  },
  readOnlyInput: {
    backgroundColor: colors.surfaceAlt,
    borderColor: colors.border,
  },
  readOnlyText: {
    fontSize: typography.bodyLg,
    color: colors.textSecondary,
    fontWeight: typography.weightMedium,
  },
  textArea: {
    height: 80,
    textAlignVertical: 'top',
  },
  pickerContainer: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    backgroundColor: colors.surface,
  },
  helperText: {
    fontSize: typography.small,
    color: colors.textMuted,
    marginTop: spacing.xs,
    fontStyle: 'italic',
  },
  submitButton: {
    backgroundColor: colors.primary,
    paddingVertical: spacing.lg,
    borderRadius: radius.md,
    alignItems: 'center',
    marginTop: spacing.lg,
  },
  submitButtonText: {
    color: colors.textInverse,
    fontSize: typography.bodyLg,
    fontWeight: typography.weightSemibold,
  },
});

const pickerSelectStyles = StyleSheet.create({
  inputIOS: {
    fontSize: typography.bodyLg,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.md,
    borderWidth: 0,
    color: colors.text,
    paddingRight: 30,
  },
  inputAndroid: {
    fontSize: typography.bodyLg,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    borderWidth: 0,
    color: colors.text,
    paddingRight: 30,
  },
  placeholder: {
    color: colors.textMuted,
    fontSize: typography.bodyLg,
  },
  iconContainer: {
    top: 10,
    right: 12,
  },
});