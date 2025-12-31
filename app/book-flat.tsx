import React, { useState } from 'react';
import {
  StyleSheet,
  ScrollView,
  Alert,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { router } from 'expo-router';
import RegistryForm from '@/components/booking/RegistryForm';
// import PaymentScheduleForm from '@/components/booking/PaymentScheduleForm';
import { SafeAreaView } from 'react-native-safe-area-context';
import PaymentScheduleForm from '@/components/booking/PaymentScheduleForm';

export interface RegistryFormData {
  name: string;
  mobileNumber: string;
  address: string;
  adharNumber: string;
  panNumber: string;
  selectedProject: string;
  selectedFlat: string;
  direction: string;
}

export interface PaymentScheduleData {
  advance: string;
  bookingBasement: string;
  slab: string;
  bricksWork: string;
  plaster: string;
  finishing: string;
  promoCode: string;
  remarks: string;
}

export default function BookFlatScreen() {
  const [currentStep, setCurrentStep] = useState(1);
  const [registryData, setRegistryData] = useState<RegistryFormData>({
    name: '',
    mobileNumber: '',
    address: '',
    adharNumber: '',
    panNumber: '',
    selectedProject: '',
    selectedFlat: '',
    direction: '',
  });
  const [paymentData, setPaymentData] = useState<PaymentScheduleData>({
    advance: '',
    bookingBasement: '',
    slab: '',
    bricksWork: '',
    plaster: '',
    finishing: '',
    promoCode: '',
    remarks: '',
  });

  const handleRegistrySubmit = (data: RegistryFormData) => {
    setRegistryData(data);
    setCurrentStep(2);
  };

  const handlePaymentSubmit = (data: PaymentScheduleData) => {
    setPaymentData(data);
    
    // Here you would typically send the data to your backend
    Alert.alert(
      'Booking Successful!',
      'Your flat booking has been submitted successfully. Our team will contact you soon.',
      [
        {
          text: 'OK',
          onPress: () => router.back(),
        },
      ]
    );
  };

  const handleBack = () => {
    if (currentStep === 1) {
      router.back();
    } else {
      setCurrentStep(1);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView 
        style={styles.keyboardView}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 20}
      >
        <ScrollView 
          style={styles.content} 
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={styles.scrollContent}
        >
          {currentStep === 1 ? (
            <RegistryForm
              initialData={registryData}
              onSubmit={handleRegistrySubmit}
              onBack={handleBack}
            />
          ) : (
            <PaymentScheduleForm
              registryData={registryData}
              initialData={paymentData}
              onSubmit={handlePaymentSubmit}
              onBack={handleBack}
            />
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f0f2f5',
  },
  keyboardView: {
    flex: 1,
  },
  content: {
    flex: 1,
  },
  scrollContent: {
    padding: 20,
    paddingBottom: 40,
  },
});