import RegistryForm from '@/components/booking/RegistryForm';
import { router } from 'expo-router';
import React, { useState } from 'react';
import {
    Alert,
    KeyboardAvoidingView,
    Platform,
    ScrollView,
    StyleSheet,
} from 'react-native';
// import PaymentScheduleForm from '@/components/booking/PaymentScheduleForm';
import PaymentScheduleForm from '@/components/booking/PaymentScheduleForm';
import { SafeAreaView } from 'react-native-safe-area-context';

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
  // Other Charges
  electricMeterCharges: string;
  generatorCharges: string;
  gstPercentage: string;
  registrationCharges: string;
  
  // Payment Plan Selection
  selectedPaymentPlan: string;
  homeLoanAmount?: string; // New field for loan amount
  homeLoanPercentage: string;
  selfContributionPercentage: string;
  
  // Payment Stages (calculated based on plan)
  bookingTokenPayment: string;
  foundationWork: string;
  selectedFloorSlab: string;
  brickworkPlumbingElectrical: string;
  finalWorks: string;
  finishingWork: string;
  registry: string;
  
  // Payment Dates for each stage (ISO format for database)
  paymentDates?: { [key: string]: string };
  
  // Customer information for notifications
  customerName?: string;
  customerMobile?: string;
  projectName?: string;
  flatNumber?: string;
  
  // Additional fields
  promoCode: string;
  remarks: string;
  termsAccepted: boolean;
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
    // Other Charges
    electricMeterCharges: '60000',
    generatorCharges: '30000',
    gstPercentage: '1',
    registrationCharges: 'As per government norms',
    
    // Payment Plan Selection
    selectedPaymentPlan: 'construction-linked',
    homeLoanPercentage: '60',
    selfContributionPercentage: '40',
    
    // Payment Stages (will be calculated)
    bookingTokenPayment: '',
    foundationWork: '',
    selectedFloorSlab: '',
    brickworkPlumbingElectrical: '',
    finalWorks: '',
    finishingWork: '',
    registry: '',
    
    // Additional fields
    promoCode: '',
    remarks: '',
    termsAccepted: false,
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
    backgroundColor: '#F0F4FF',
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