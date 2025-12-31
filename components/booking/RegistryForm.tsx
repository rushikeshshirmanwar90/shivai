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

interface Props {
  initialData: RegistryFormData;
  onSubmit: (data: RegistryFormData) => void;
  onBack: () => void;
}

// Mock data - In a real app, this would come from your API
const PROJECTS = [
  { label: 'Shivai Heights - Phase 1', value: 'shivai-heights-1' },
  { label: 'Shivai Heights - Phase 2', value: 'shivai-heights-2' },
  { label: 'Shivai Residency', value: 'shivai-residency' },
  { label: 'Shivai Paradise', value: 'shivai-paradise' },
  { label: 'Shivai Gardens', value: 'shivai-gardens' },
];

const FLATS = [
  { label: 'A-101 (1BHK)', value: 'A-101' },
  { label: 'A-102 (1BHK)', value: 'A-102' },
  { label: 'B-201 (2BHK)', value: 'B-201' },
  { label: 'B-202 (2BHK)', value: 'B-202' },
  { label: 'C-301 (3BHK)', value: 'C-301' },
  { label: 'C-302 (3BHK)', value: 'C-302' },
  { label: 'D-401 (3BHK Premium)', value: 'D-401' },
  { label: 'D-402 (3BHK Premium)', value: 'D-402' },
];

export default function RegistryForm({ initialData, onSubmit, onBack }: Props) {
  const [formData, setFormData] = useState<RegistryFormData>(initialData);
  const [directions, setDirections] = useState({
    north: '',
    south: '',
    east: '',
    west: '',
  });

  const handleInputChange = (field: keyof RegistryFormData, value: string) => {
    setFormData(prev => ({
      ...prev,
      [field]: value,
    }));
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
    const { name, mobileNumber, address, adharNumber, panNumber, selectedProject, selectedFlat } = formData;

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

    if (!panNumber.trim() || panNumber.length !== 10) {
      Alert.alert('Error', 'Please enter a valid 10-character PAN number');
      return false;
    }

    if (!selectedProject) {
      Alert.alert('Error', 'Please select a project');
      return false;
    }

    if (!selectedFlat) {
      Alert.alert('Error', 'Please select a flat');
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
        <Text style={styles.label}>Select Project *</Text>
        <View style={styles.pickerContainer}>
          <RNPickerSelect
            onValueChange={(value) => handleInputChange('selectedProject', value)}
            items={PROJECTS}
            value={formData.selectedProject}
            placeholder={{
              label: 'Choose a project...',
              value: null,
            }}
            style={pickerSelectStyles}
          />
        </View>
      </View>

      <View style={styles.formGroup}>
        <Text style={styles.label}>Select Flat *</Text>
        <View style={styles.pickerContainer}>
          <RNPickerSelect
            onValueChange={(value) => handleInputChange('selectedFlat', value)}
            items={FLATS}
            value={formData.selectedFlat}
            placeholder={{
              label: 'Choose a flat...',
              value: null,
            }}
            style={pickerSelectStyles}
          />
        </View>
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
    backgroundColor: '#fff',
    padding: 16,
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
    height: 80,
    textAlignVertical: 'top',
  },
  pickerContainer: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    backgroundColor: '#fff',
  },
  submitButton: {
    backgroundColor: '#007AFF',
    paddingVertical: 14,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 16,
  },
  submitButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
});

const pickerSelectStyles = StyleSheet.create({
  inputIOS: {
    fontSize: 16,
    paddingVertical: 10,
    paddingHorizontal: 12,
    color: '#333',
  },
  inputAndroid: {
    fontSize: 16,
    paddingHorizontal: 12,
    paddingVertical: 8,
    color: '#333',
  },
  placeholder: {
    color: '#999',
  },
});