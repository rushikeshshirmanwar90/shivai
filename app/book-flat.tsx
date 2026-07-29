import RegistryForm from '@/components/booking/RegistryForm';
import { router, useLocalSearchParams } from 'expo-router';
import React, { useState } from 'react';
import {
    Alert,
    KeyboardAvoidingView,
    Platform,
    ScrollView,
    StyleSheet,
} from 'react-native';
import PaymentScheduleForm from '@/components/booking/PaymentScheduleForm';
import { SafeAreaView } from 'react-native-safe-area-context';
import { authenticatedFetch } from '@/lib/api';
import { useAuth } from '@/contexts/AuthContext';
import ScreenHeader from '@/components/ui/ScreenHeader';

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

  // Payment method per stage ("Self" | "Bank")
  paymentMethods?: { [key: string]: string };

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
  const params = useLocalSearchParams();
  const { user } = useAuth();

  // The flat being registered (passed from home / flat-details)
  const assignment: any = params.assignment
    ? JSON.parse(params.assignment as string)
    : null;

  const customerName = (user as any)?.name
    || `${(user as any)?.firstName || ''} ${(user as any)?.lastName || ''}`.trim()
    || '';

  const [currentStep, setCurrentStep] = useState(1);
  const [registryData, setRegistryData] = useState<RegistryFormData>({
    name: customerName,
    mobileNumber: '',
    address: '',
    adharNumber: '',
    panNumber: '',
    // Real ObjectIds from the assigned flat (NOT the static dropdown values)
    selectedProject: assignment?.projectId || '',
    selectedFlat: assignment?.unitId || '',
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

  const handlePaymentSubmit = async (data: PaymentScheduleData) => {
    setPaymentData(data);

    try {
      if (!assignment) {
        throw new Error('No assigned flat found. Please open this from your property on the home screen.');
      }

      // Resolve bookingId — if the flat has no booking yet, create one via
      // assign-property (re-link), which returns the new bookingId.
      let bookingId = assignment.bookingId;
      if (!bookingId) {
        const ensureRes = await authenticatedFetch('api/customer/assign-property', {
          method: 'POST',
          body: JSON.stringify({
            customerId: assignment.customerId,
            clientId: assignment.clientId || (user as any)?.clientId || '',
            clientName: 'Shivai Construction',
            projectId: assignment.projectId,
            projectName: assignment.projectName,
            sectionId: assignment.sectionId,
            sectionName: assignment.sectionName,
            unitId: assignment.unitId,
            unitNumber: assignment.unitNumber,
            originalPrice: assignment.originalPrice || 0,
            discountPrice: assignment.discountPrice ?? null,
            assignedBy: 'Customer',
          }),
        });
        const ensureData = await ensureRes.json();
        if (ensureRes.ok && ensureData.success && ensureData.data?.bookingId) {
          bookingId = ensureData.data.bookingId;
        } else {
          throw new Error(ensureData.message || 'Could not initialise your booking. Please try again.');
        }
      }

      const projectName = assignment?.projectName || data.projectName || '';
      const flatNumber = assignment?.unitNumber || data.flatNumber || '';
      const totalAmount = assignment?.finalPrice || assignment?.originalPrice || 0;

      // ── STEP 1: Save Registry (KYC) ────────────────────────────────────────
      const registryRes = await authenticatedFetch('api/customer/registry', {
        method: 'POST',
        body: JSON.stringify({
          bookingId,
          customerName: registryData.name,
          mobileNumber: registryData.mobileNumber,
          address: registryData.address,
          aadharNumber: registryData.adharNumber,
          panNumber: registryData.panNumber,
          projectName,
          flatNumber,
          directions: { north: registryData.direction || '' },
          remarks: data.remarks || '',
        }),
      });
      const registryResult = await registryRes.json();
      if (!registryRes.ok || !registryResult.success) {
        throw new Error(registryResult.error || registryResult.message || 'Failed to save registry');
      }

      // ── STEP 2: Save Payment Schedule ──────────────────────────────────────
      const paymentRes = await authenticatedFetch('api/customer/payment-schedule', {
        method: 'POST',
        body: JSON.stringify({
          bookingId,
          customerName: registryData.name,
          customerMobile: registryData.mobileNumber,
          projectName,
          flatNumber,
          totalAmount,
          homeLoanPercentage: Number(data.homeLoanPercentage) || 0,
          selfContributionPercentage: Number(data.selfContributionPercentage) || 0,
          homeLoanAmount: data.homeLoanAmount ? Number(data.homeLoanAmount) : undefined,
          paymentDates: data.paymentDates || {},
          installmentPlan: data.selectedPaymentPlan,
          preferredPaymentMode: 'mixed',
          termsAccepted: data.termsAccepted,
          remarks: data.remarks || '',
        }),
      });
      const paymentResult = await paymentRes.json();
      if (!paymentRes.ok || !paymentResult.success) {
        throw new Error(paymentResult.error || paymentResult.message || 'Failed to save payment schedule');
      }

      // Success — stay logged in, go to home (do NOT pop back to landing/login)
      Alert.alert(
        'Registration Complete!',
        'Your registry and payment schedule have been saved successfully.',
        [
          {
            text: 'OK',
            onPress: () => router.replace('/home'),
          },
        ]
      );
    } catch (error) {
      console.error('Booking error:', error);
      Alert.alert(
        'Submission Failed',
        error instanceof Error ? error.message : 'Failed to submit. Please try again.',
        [{ text: 'OK' }]
      );
    }
  };

  const handleBack = () => {
    if (currentStep === 1) {
      router.back();
    } else {
      setCurrentStep(1);
    }
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <ScreenHeader
        title={currentStep === 1 ? 'Registration' : 'Payment Schedule'}
        subtitle={`Step ${currentStep} of 2`}
        onBack={handleBack}
      />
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
              assignment={assignment}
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
    backgroundColor: '#F8FAFC',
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