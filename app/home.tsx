import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import React from 'react';
import {
    Dimensions,
    ScrollView,
    StyleSheet,
    Text,
    TouchableOpacity,
    View
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

const { width, height } = Dimensions.get('window');

export default function HomeScreen() {
  // Sample customer data - in real app, this would come from API after login
  const customerData = {
    name: 'John Doe',
    email: 'john.doe@example.com',
    phone: '9876543210',
    registrationComplete: false, // This would be fetched from API
    paymentScheduleComplete: false, // This would be fetched from API
    assignedProject: 'Padmalaxmi', // Project assigned by admin
    assignedFlat: 'Tower 1 - Floor 1 - 101', // Flat assigned by admin
    flatPrice: '2500000', // Price set by admin
    discountPrice: '2300000', // Discount price set by admin (optional)
  };

  // Sample flat data - replace with actual data from API
  const myFlats = [
    {
      id: 1,
      name: 'A-101',
      bhk: '2 BHK',
      carpetArea: '850 sq.ft',
      project: 'Shivai Heights - Phase 1'
    },
    {
      id: 2,
      name: 'B-205',
      bhk: '3 BHK',
      carpetArea: '1200 sq.ft',
      project: 'Shivai Residency'
    }
  ];

  const handleFlatPress = (flat: any) => {
    // Navigate to flat details with flat data
    router.push({
      pathname: '/flat-details',
      params: {
        flatName: flat.name,
        bhk: flat.bhk,
        carpetArea: flat.carpetArea,
        project: flat.project,
      }
    });
  };

  const handleCompleteRegistration = () => {
    // Navigate to booking forms
    router.push('/book-flat');
  };

  const getRegistrationStatus = () => {
    if (!customerData.registrationComplete && !customerData.paymentScheduleComplete) {
      return {
        status: 'pending',
        title: 'Complete Your Registration',
        subtitle: 'Fill out your personal details and payment schedule',
        buttonText: 'Start Registration',
        color: '#F59E0B',
        bgColor: '#FEF3C7',
        borderColor: '#F59E0B',
      };
    } else if (customerData.registrationComplete && !customerData.paymentScheduleComplete) {
      return {
        status: 'partial',
        title: 'Complete Payment Schedule',
        subtitle: 'Set up your payment plan and schedule',
        buttonText: 'Complete Payment Setup',
        color: '#3B82F6',
        bgColor: '#DBEAFE',
        borderColor: '#3B82F6',
      };
    } else {
      return {
        status: 'complete',
        title: 'Registration Complete',
        subtitle: 'All forms submitted successfully',
        buttonText: 'View Details',
        color: '#10B981',
        bgColor: '#D1FAE5',
        borderColor: '#10B981',
      };
    }
  };

  const registrationStatus = getRegistrationStatus();

  return (
    <LinearGradient
      colors={['#F0F4FF', '#FAFBFF']}
      style={styles.container}
    >
      <SafeAreaView style={styles.safeArea}>
        <ScrollView 
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          bounces={false}
        >
          {/* Welcome Text at Top */}
          <View style={styles.welcomeContainer}>
            <Text style={styles.welcomeTitle}>Welcome Back, {customerData.name}!</Text>
            <Text style={styles.welcomeSubtitle}>
              Your trusted construction partner since 1999
            </Text>
          </View>

          {/* Registration Status Card */}
          <View style={styles.statusContainer}>
            <View style={[styles.statusCard, { 
              backgroundColor: registrationStatus.bgColor,
              borderColor: registrationStatus.borderColor 
            }]}>
              <View style={styles.statusHeader}>
                <View style={[styles.statusIcon, { backgroundColor: registrationStatus.color }]}>
                  <Ionicons 
                    name={registrationStatus.status === 'complete' ? 'checkmark' : 'document-text-outline'} 
                    size={24} 
                    color="white" 
                  />
                </View>
                <View style={styles.statusInfo}>
                  <Text style={[styles.statusTitle, { color: registrationStatus.color }]}>
                    {registrationStatus.title}
                  </Text>
                  <Text style={styles.statusSubtitle}>
                    {registrationStatus.subtitle}
                  </Text>
                </View>
              </View>
              
              {registrationStatus.status !== 'complete' && (
                <TouchableOpacity 
                  style={[styles.statusButton, { backgroundColor: registrationStatus.color }]}
                  onPress={handleCompleteRegistration}
                >
                  <Text style={styles.statusButtonText}>
                    {registrationStatus.buttonText}
                  </Text>
                  <Ionicons name="arrow-forward" size={18} color="white" />
                </TouchableOpacity>
              )}
            </View>
          </View>

          {/* Assigned Property Info */}
          <View style={styles.assignedPropertyContainer}>
            <Text style={styles.sectionTitle}>Your Assigned Property</Text>
            <View style={styles.propertyCard}>
              <View style={styles.propertyHeader}>
                <View style={styles.propertyIconContainer}>
                  <Ionicons name="home" size={28} color="#14B8A6" />
                </View>
                <View style={styles.propertyInfo}>
                  <Text style={styles.propertyProject}>{customerData.assignedProject}</Text>
                  <Text style={styles.propertyFlat}>{customerData.assignedFlat}</Text>
                </View>
                <View style={styles.assignedBadge}>
                  <Text style={styles.assignedBadgeText}>Assigned</Text>
                </View>
              </View>
              
              <View style={styles.propertyDetails}>
                <View style={styles.detailItem}>
                  <Ionicons name="person-outline" size={18} color="#6B7280" />
                  <Text style={styles.detailText}>Customer: {customerData.name}</Text>
                </View>
                <View style={styles.detailItem}>
                  <Ionicons name="call-outline" size={18} color="#6B7280" />
                  <Text style={styles.detailText}>{customerData.phone}</Text>
                </View>
                <View style={styles.detailItem}>
                  <Ionicons name="mail-outline" size={18} color="#6B7280" />
                  <Text style={styles.detailText}>{customerData.email}</Text>
                </View>
                
                {/* Pricing Information */}
                <View style={styles.pricingSection}>
                  <View style={styles.pricingHeader}>
                    <Ionicons name="calculator" size={18} color="#10B981" />
                    <Text style={styles.pricingSectionTitle}>Final Price Breakdown</Text>
                  </View>
                  
                  <View style={styles.pricingRow}>
                    <Text style={styles.priceLabel}>Original Price:</Text>
                    <Text style={styles.originalPrice}>₹{Number(customerData.flatPrice).toLocaleString('en-IN')}</Text>
                  </View>
                  
                  {customerData.discountPrice && (
                    <>
                      <View style={styles.pricingRow}>
                        <Text style={styles.priceLabel}>Discount Price:</Text>
                        <Text style={styles.discountPrice}>₹{Number(customerData.discountPrice).toLocaleString('en-IN')}</Text>
                      </View>
                      
                      <View style={styles.pricingRow}>
                        <Text style={styles.priceLabel}>You Save:</Text>
                        <Text style={styles.savingsAmount}>
                          ₹{(Number(customerData.flatPrice) - Number(customerData.discountPrice)).toLocaleString('en-IN')}
                        </Text>
                      </View>
                    </>
                  )}
                  
                  <View style={styles.finalPriceRow}>
                    <Text style={styles.finalPriceLabel}>Amount to Pay:</Text>
                    <Text style={styles.finalPrice}>
                      ₹{Number(customerData.discountPrice || customerData.flatPrice).toLocaleString('en-IN')}
                    </Text>
                  </View>
                  
                  {customerData.discountPrice && (
                    <View style={styles.savingsHighlight}>
                      <Ionicons name="checkmark-circle" size={16} color="#10B981" />
                      <Text style={styles.savingsHighlightText}>
                        Congratulations! You're saving ₹{(Number(customerData.flatPrice) - Number(customerData.discountPrice)).toLocaleString('en-IN')} on this property
                      </Text>
                    </View>
                  )}
                </View>
              </View>
            </View>
          </View>

          {/* My Flats Section (if any additional flats) */}
          {myFlats.length > 0 && (
            <View style={styles.flatsContainer}>
              <Text style={styles.sectionTitle}>Additional Properties</Text>
              
              {myFlats.map((flat) => (
                <TouchableOpacity 
                  key={flat.id} 
                  style={styles.flatCard}
                  onPress={() => handleFlatPress(flat)}
                >
                  <View style={styles.flatCardHeader}>
                    <View style={styles.flatIconContainer}>
                      <Ionicons name="home" size={28} color="#14B8A6" />
                    </View>
                    <View style={styles.flatInfo}>
                      <Text style={styles.flatName}>{flat.name}</Text>
                      <Text style={styles.flatProject}>{flat.project}</Text>
                    </View>
                    <Ionicons name="chevron-forward" size={24} color="#9CA3AF" />
                  </View>
                  
                  <View style={styles.flatDetails}>
                    <View style={styles.detailItem}>
                      <Ionicons name="bed-outline" size={18} color="#6B7280" />
                      <Text style={styles.detailText}>{flat.bhk}</Text>
                    </View>
                    <View style={styles.detailDivider} />
                    <View style={styles.detailItem}>
                      <Ionicons name="resize-outline" size={18} color="#6B7280" />
                      <Text style={styles.detailText}>{flat.carpetArea}</Text>
                    </View>
                  </View>
                </TouchableOpacity>
              ))}
            </View>
          )}

          {/* Footer */}
          <View style={styles.footer}>
            <Text style={styles.footerText}>Quality • Trust • Commitment</Text>
            <Text style={styles.footerSubtext}>Building Dreams, Creating Homes</Text>
          </View>
        </ScrollView>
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
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: 24,
    paddingBottom: 40,
  },
  welcomeContainer: {
    alignItems: 'center',
    paddingVertical: 40,
    paddingTop: 60,
  },
  welcomeTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#1F2937',
    textAlign: 'center',
    marginBottom: 8,
  },
  welcomeSubtitle: {
    fontSize: 16,
    color: '#6B7280',
    textAlign: 'center',
  },
  // Registration Status Styles
  statusContainer: {
    paddingVertical: 20,
  },
  statusCard: {
    borderRadius: 16,
    padding: 20,
    borderWidth: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  statusHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  statusIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  statusInfo: {
    flex: 1,
  },
  statusTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  statusSubtitle: {
    fontSize: 14,
    color: '#6B7280',
  },
  statusButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 12,
    gap: 8,
  },
  statusButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: 'bold',
  },
  // Assigned Property Styles
  assignedPropertyContainer: {
    paddingVertical: 20,
  },
  sectionTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#1F2937',
    marginBottom: 20,
    paddingHorizontal: 4,
  },
  propertyCard: {
    backgroundColor: 'white',
    borderRadius: 16,
    padding: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
    borderWidth: 2,
    borderColor: '#10B981',
  },
  propertyHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  propertyIconContainer: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#F0FDFA',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  propertyInfo: {
    flex: 1,
  },
  propertyProject: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#1F2937',
    marginBottom: 4,
  },
  propertyFlat: {
    fontSize: 14,
    color: '#6B7280',
  },
  assignedBadge: {
    backgroundColor: '#10B981',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
  },
  assignedBadgeText: {
    color: 'white',
    fontSize: 12,
    fontWeight: 'bold',
  },
  propertyDetails: {
    backgroundColor: '#F9FAFB',
    borderRadius: 12,
    padding: 16,
    gap: 12,
  },
  pricingSection: {
    marginTop: 8,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
  },
  pricingHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 12,
  },
  pricingSectionTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#10B981',
  },
  pricingRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  priceLabel: {
    fontSize: 14,
    color: '#6B7280',
    fontWeight: '500',
  },
  originalPrice: {
    fontSize: 14,
    color: '#6B7280',
    textDecorationLine: 'line-through',
  },
  discountPrice: {
    fontSize: 14,
    color: '#10B981',
    fontWeight: '600',
  },
  savingsAmount: {
    fontSize: 14,
    color: '#EF4444',
    fontWeight: '600',
  },
  finalPriceRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 8,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
  },
  finalPriceLabel: {
    fontSize: 16,
    color: '#1F2937',
    fontWeight: 'bold',
  },
  finalPrice: {
    fontSize: 18,
    color: '#10B981',
    fontWeight: 'bold',
  },
  savingsHighlight: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#ECFDF5',
    borderRadius: 8,
    padding: 12,
    marginTop: 12,
    gap: 8,
  },
  savingsHighlightText: {
    flex: 1,
    fontSize: 13,
    color: '#166534',
    fontWeight: '600',
    lineHeight: 18,
  },
  // Existing styles
  flatsContainer: {
    paddingVertical: 32,
  },
  flatCard: {
    backgroundColor: 'white',
    borderRadius: 16,
    padding: 20,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  flatCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  flatIconContainer: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#F0FDFA',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  flatInfo: {
    flex: 1,
  },
  flatName: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#1F2937',
    marginBottom: 4,
  },
  flatProject: {
    fontSize: 14,
    color: '#6B7280',
  },
  flatDetails: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F9FAFB',
    borderRadius: 12,
    padding: 16,
  },
  detailItem: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  detailDivider: {
    width: 1,
    height: 24,
    backgroundColor: '#E5E7EB',
    marginHorizontal: 12,
  },
  detailText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#374151',
  },
  footer: {
    alignItems: 'center',
    paddingTop: 32,
  },
  footerText: {
    fontSize: 16,
    color: '#4B5563',
    fontWeight: '500',
    textAlign: 'center',
    marginBottom: 8,
  },
  footerSubtext: {
    fontSize: 14,
    color: '#6B7280',
    textAlign: 'center',
  },
});