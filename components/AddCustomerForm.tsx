import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import React, { useState } from 'react';
import {
    Alert,
    Dimensions,
    Image,
    KeyboardAvoidingView,
    Platform,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View
} from 'react-native';
import RNPickerSelect from 'react-native-picker-select';
import { SafeAreaView } from 'react-native-safe-area-context';

const { width, height } = Dimensions.get('window');

// Sample data - in real app, this would come from your database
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
    { label: 'A-101 (1BHK)', value: 'A-101' },
    { label: 'A-102 (1BHK)', value: 'A-102' },
    { label: 'A-201 (2BHK)', value: 'A-201' },
    { label: 'A-202 (2BHK)', value: 'A-202' },
    { label: 'A-301 (3BHK)', value: 'A-301' },
    { label: 'B-101 (1BHK)', value: 'B-101' },
    { label: 'B-102 (1BHK)', value: 'B-102' },
    { label: 'B-201 (2BHK)', value: 'B-201' },
    { label: 'B-202 (2BHK)', value: 'B-202' },
    { label: 'B-301 (3BHK)', value: 'B-301' },
  ],
  'shivai-residency-1': [
    { label: 'R-101 (2BHK)', value: 'R-101' },
    { label: 'R-102 (2BHK)', value: 'R-102' },
    { label: 'R-103 (3BHK)', value: 'R-103' },
    { label: 'R-201 (2BHK)', value: 'R-201' },
    { label: 'R-202 (2BHK)', value: 'R-202' },
    { label: 'R-203 (3BHK)', value: 'R-203' },
    { label: 'R-301 (3BHK)', value: 'R-301' },
    { label: 'R-302 (3BHK)', value: 'R-302' },
  ],
  'shivai-gardens-aurangabad': [
    { label: 'G-101 (1BHK)', value: 'G-101' },
    { label: 'G-102 (2BHK)', value: 'G-102' },
    { label: 'G-103 (2BHK)', value: 'G-103' },
    { label: 'G-201 (2BHK)', value: 'G-201' },
    { label: 'G-202 (3BHK)', value: 'G-202' },
    { label: 'G-203 (3BHK)', value: 'G-203' },
    { label: 'G-301 (3BHK)', value: 'G-301' },
    { label: 'G-302 (4BHK)', value: 'G-302' },
  ],
  'shivai-paradise-latur': [
    { label: 'P-101 (1BHK)', value: 'P-101' },
    { label: 'P-102 (1BHK)', value: 'P-102' },
    { label: 'P-201 (2BHK)', value: 'P-201' },
    { label: 'P-202 (2BHK)', value: 'P-202' },
    { label: 'P-301 (3BHK)', value: 'P-301' },
    { label: 'P-302 (3BHK)', value: 'P-302' },
  ],
  'shivai-towers-pune': [
    { label: 'T-101 (2BHK)', value: 'T-101' },
    { label: 'T-102 (2BHK)', value: 'T-102' },
    { label: 'T-201 (3BHK)', value: 'T-201' },
    { label: 'T-202 (3BHK)', value: 'T-202' },
    { label: 'T-301 (4BHK)', value: 'T-301' },
    { label: 'T-401 (4BHK)', value: 'T-401' },
    { label: 'T-501 (Penthouse)', value: 'T-501' },
  ],
  'shivai-enclave-mumbai': [
    { label: 'E-101 (1BHK)', value: 'E-101' },
    { label: 'E-102 (1BHK)', value: 'E-102' },
    { label: 'E-201 (2BHK)', value: 'E-201' },
    { label: 'E-202 (2BHK)', value: 'E-202' },
    { label: 'E-301 (3BHK)', value: 'E-301' },
    { label: 'E-401 (3BHK)', value: 'E-401' },
    { label: 'E-501 (4BHK)', value: 'E-501' },
  ],
  'shivai-villa-nashik': [
    { label: 'V-01 (3BHK Villa)', value: 'V-01' },
    { label: 'V-02 (3BHK Villa)', value: 'V-02' },
    { label: 'V-03 (4BHK Villa)', value: 'V-03' },
    { label: 'V-04 (4BHK Villa)', value: 'V-04' },
    { label: 'V-05 (5BHK Villa)', value: 'V-05' },
    { label: 'V-06 (5BHK Villa)', value: 'V-06' },
  ],
  'shivai-apartments-nagpur': [
    { label: 'N-101 (2BHK)', value: 'N-101' },
    { label: 'N-102 (2BHK)', value: 'N-102' },
    { label: 'N-201 (3BHK)', value: 'N-201' },
    { label: 'N-202 (3BHK)', value: 'N-202' },
    { label: 'N-301 (3BHK)', value: 'N-301' },
    { label: 'N-302 (4BHK)', value: 'N-302' },
  ],
};

export default function AddCustomerForm() {
  const [customerName, setCustomerName] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [selectedProject, setSelectedProject] = useState('');
  const [selectedFlat, setSelectedFlat] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleAddCustomer = () => {
    // Validation
    if (!customerName.trim()) {
      Alert.alert('Error', 'Please enter customer full name');
      return;
    }

    if (!phoneNumber.trim()) {
      Alert.alert('Error', 'Please enter phone number');
      return;
    }

    if (phoneNumber.length !== 10) {
      Alert.alert('Error', 'Please enter a valid 10-digit phone number');
      return;
    }

    if (!selectedProject) {
      Alert.alert('Error', 'Please select a project');
      return;
    }

    if (!selectedFlat) {
      Alert.alert('Error', 'Please select a flat');
      return;
    }

    setIsLoading(true);
    
    // Simulate API call
    setTimeout(() => {
      setIsLoading(false);
      
      const projectName = PROJECTS.find(p => p.value === selectedProject)?.label;
      
      Alert.alert(
        'Customer Added Successfully!',
        `Customer: ${customerName}\nPhone: ${phoneNumber}\nProject: ${projectName}\nFlat: ${selectedFlat}`,
        [
          {
            text: 'Add Another',
            onPress: () => {
              // Reset form
              setCustomerName('');
              setPhoneNumber('');
              setSelectedProject('');
              setSelectedFlat('');
            },
          },
          {
            text: 'Back to Dashboard',
            onPress: () => router.back(),
          },
        ]
      );
    }, 1500);
  };

  const handleBack = () => {
    router.back();
  };

  const availableFlats = selectedProject ? FLATS[selectedProject] || [] : [];

  return (
    <LinearGradient
      colors={['#F0F4FF', '#FAFBFF']}
      style={styles.container}
    >
      <SafeAreaView style={styles.safeArea}>
        <KeyboardAvoidingView 
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={styles.keyboardView}
        >
          <ScrollView 
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
          >
            {/* Header */}
            <View style={styles.header}>
              <TouchableOpacity style={styles.backButton} onPress={handleBack}>
                <Ionicons name="arrow-back" size={24} color="#1F2937" />
              </TouchableOpacity>
              <Text style={styles.headerTitle}>Add Customer</Text>
              <View style={styles.placeholder} />
            </View>

            {/* Logo Section */}
            <View style={styles.logoSection}>
              <View style={styles.logoContainer}>
                <Image 
                  source={require('@/assets/logo.png')} 
                  style={styles.logoImage}
                  resizeMode="contain"
                />
              </View>
            </View>

            {/* Form Title */}
            <View style={styles.titleContainer}>
              <View style={styles.formBadge}>
                <Ionicons name="person-add-outline" size={24} color="#3B82F6" />
                <Text style={styles.formText}>NEW CUSTOMER</Text>
              </View>
              <Text style={styles.formTitle}>Customer Registration</Text>
              <Text style={styles.formSubtitle}>Enter customer details and assign flat</Text>
            </View>

            {/* Form Fields */}
            <View style={styles.formContainer}>
              {/* Customer Name */}
              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Customer Full Name</Text>
                <View style={styles.inputWrapper}>
                  <Ionicons name="person-outline" size={20} color="#6B7280" style={styles.inputIcon} />
                  <TextInput
                    style={styles.textInput}
                    value={customerName}
                    onChangeText={setCustomerName}
                    placeholder="Enter full name"
                    placeholderTextColor="#9CA3AF"
                    autoCapitalize="words"
                  />
                </View>
              </View>

              {/* Phone Number */}
              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Phone Number</Text>
                <View style={styles.inputWrapper}>
                  <Ionicons name="call-outline" size={20} color="#6B7280" style={styles.inputIcon} />
                  <TextInput
                    style={styles.textInput}
                    value={phoneNumber}
                    onChangeText={setPhoneNumber}
                    placeholder="Enter 10-digit phone number"
                    placeholderTextColor="#9CA3AF"
                    keyboardType="phone-pad"
                    maxLength={10}
                  />
                </View>
              </View>

              {/* Project Selection */}
              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Select Project</Text>
                <View style={styles.pickerWrapper}>
                  <Ionicons name="business-outline" size={20} color="#6B7280" style={styles.inputIcon} />
                  <RNPickerSelect
                    onValueChange={(value) => {
                      setSelectedProject(value);
                      setSelectedFlat(''); // Reset flat selection when project changes
                    }}
                    items={PROJECTS}
                    value={selectedProject}
                    placeholder={{
                      label: 'Choose a project...',
                      value: '',
                      color: '#9CA3AF',
                    }}
                    style={{
                      inputIOS: styles.pickerInput,
                      inputAndroid: styles.pickerInput,
                      placeholder: styles.pickerPlaceholder,
                    }}
                  />
                  <Ionicons name="chevron-down" size={20} color="#6B7280" style={styles.chevronIcon} />
                </View>
              </View>

              {/* Flat Selection */}
              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Select Flat</Text>
                <View style={styles.pickerWrapper}>
                  <Ionicons name="home-outline" size={20} color="#6B7280" style={styles.inputIcon} />
                  <RNPickerSelect
                    onValueChange={setSelectedFlat}
                    items={availableFlats}
                    value={selectedFlat}
                    disabled={!selectedProject}
                    placeholder={{
                      label: selectedProject ? 'Choose a flat...' : 'Select project first',
                      value: '',
                      color: '#9CA3AF',
                    }}
                    style={{
                      inputIOS: styles.pickerInput,
                      inputAndroid: styles.pickerInput,
                      placeholder: styles.pickerPlaceholder,
                    }}
                  />
                  <Ionicons name="chevron-down" size={20} color="#6B7280" style={styles.chevronIcon} />
                </View>
              </View>

              {/* Add Customer Button */}
              <TouchableOpacity 
                style={[styles.addButton, isLoading && styles.addButtonDisabled]} 
                onPress={handleAddCustomer}
                disabled={isLoading}
              >
                <LinearGradient
                  colors={isLoading ? ['#6B7280', '#4B5563'] : ['#3B82F6', '#60A5FA']}
                  style={styles.addButtonGradient}
                >
                  {isLoading ? (
                    <Text style={styles.addButtonText}>Adding Customer...</Text>
                  ) : (
                    <>
                      <Ionicons name="person-add-outline" size={20} color="white" />
                      <Text style={styles.addButtonText}>ADD CUSTOMER</Text>
                    </>
                  )}
                </LinearGradient>
              </TouchableOpacity>
            </View>

            {/* Footer */}
            <View style={styles.footer}>
              <Text style={styles.footerText}>Shivai Construction</Text>
              <Text style={styles.footerSubtext}>Customer Management System</Text>
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  safeArea: {
    flex: 1,
  },
  keyboardView: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: 24,
    paddingBottom: 40,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 20,
    paddingBottom: 20,
  },
  backButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'white',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#1F2937',
  },
  placeholder: {
    width: 44,
  },
  logoSection: {
    alignItems: 'center',
    paddingVertical: 20,
  },
  logoContainer: {
    backgroundColor: 'white',
    borderRadius: 16,
    paddingVertical: 16,
    paddingHorizontal: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 5,
  },
  logoImage: {
    width: width * 0.5,
    height: 60,
  },
  titleContainer: {
    alignItems: 'center',
    paddingVertical: 30,
  },
  formBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(59, 130, 246, 0.1)',
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 25,
    borderWidth: 1,
    borderColor: 'rgba(59, 130, 246, 0.3)',
    marginBottom: 20,
  },
  formText: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#3B82F6',
    marginLeft: 8,
    letterSpacing: 1,
  },
  formTitle: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#1F2937',
    textAlign: 'center',
    marginBottom: 8,
  },
  formSubtitle: {
    fontSize: 16,
    color: '#6B7280',
    textAlign: 'center',
  },
  formContainer: {
    paddingVertical: 20,
  },
  inputGroup: {
    marginBottom: 24,
  },
  inputLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1F2937',
    marginBottom: 12,
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'white',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    paddingHorizontal: 16,
    paddingVertical: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  inputIcon: {
    marginRight: 12,
  },
  textInput: {
    flex: 1,
    fontSize: 16,
    color: '#1F2937',
    backgroundColor: 'transparent',
  },
  pickerWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'white',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    paddingHorizontal: 16,
    paddingVertical: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  pickerInput: {
    flex: 1,
    fontSize: 16,
    color: '#1F2937',
    paddingVertical: 12,
  },
  pickerPlaceholder: {
    color: '#9CA3AF',
  },
  chevronIcon: {
    marginLeft: 8,
  },
  addButton: {
    marginTop: 32,
    borderRadius: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.3,
    shadowRadius: 12,
    elevation: 12,
  },
  addButtonDisabled: {
    opacity: 0.7,
  },
  addButtonGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 18,
    paddingHorizontal: 30,
    borderRadius: 16,
    gap: 10,
  },
  addButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: 'bold',
    letterSpacing: 1,
  },
  footer: {
    alignItems: 'center',
    paddingTop: 40,
  },
  footerText: {
    fontSize: 14,
    color: '#4B5563',
    fontWeight: '500',
    textAlign: 'center',
    marginBottom: 8,
  },
  footerSubtext: {
    fontSize: 12,
    color: '#6B7280',
    textAlign: 'center',
  },
});