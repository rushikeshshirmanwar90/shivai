import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { router, useLocalSearchParams } from 'expo-router';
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

const { width } = Dimensions.get('window');

// Hide the default header
export const unstable_settings = {
  headerShown: false,
};

export default function FlatDetailsScreen() {
  const params = useLocalSearchParams();
  
  // Sample registry data - replace with actual data from API
  const registryDetails = {
    flatName: params.flatName || 'A-101',
    bhk: params.bhk || '2 BHK',
    carpetArea: params.carpetArea || '850 sq.ft',
    project: params.project || 'Shivai Heights - Phase 1',
    
    // Customer Details
    customerName: 'Rajesh Kumar',
    mobileNumber: '+91 9876543210',
    address: '123, MG Road, Pune, Maharashtra - 411001',
    adharNumber: '1234 5678 9012',
    panNumber: 'ABCDE1234F',
    
    // Property Details
    direction: 'East Facing',
    floorNumber: '1st Floor',
    
    // Financial Details
    totalAmount: '₹45,00,000',
    bookingAmount: '₹4,50,000',
    paidAmount: '₹4,50,000',
    pendingAmount: '₹40,50,000',
    
    // Payment Plan
    paymentPlan: 'Construction Linked Plan',
    
    // Status
    status: 'Active',
    bookingDate: '15 Jan 2025',
  };

  const handleBack = () => {
    router.back();
  };

  return (
    <LinearGradient
      colors={['#F0F4FF', '#FAFBFF']}
      style={styles.container}
    >
      <SafeAreaView style={styles.safeArea}>
        <ScrollView 
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          {/* Header */}
          <View style={styles.header}>
            <TouchableOpacity style={styles.backButton} onPress={handleBack}>
              <Ionicons name="arrow-back" size={24} color="#1F2937" />
            </TouchableOpacity>
            <Text style={styles.headerTitle}>Flat Details</Text>
            <View style={styles.placeholder} />
          </View>

          {/* Flat Info Card */}
          <View style={styles.flatInfoCard}>
            <View style={styles.flatHeader}>
              <View style={styles.flatIconContainer}>
                <Ionicons name="home" size={32} color="#14B8A6" />
              </View>
              <View style={styles.flatHeaderInfo}>
                <Text style={styles.flatName}>{registryDetails.flatName}</Text>
                <Text style={styles.projectName}>{registryDetails.project}</Text>
              </View>
              <View style={styles.statusBadge}>
                <Text style={styles.statusText}>{registryDetails.status}</Text>
              </View>
            </View>
            
            <View style={styles.flatSpecs}>
              <View style={styles.specItem}>
                <Ionicons name="bed-outline" size={20} color="#6B7280" />
                <Text style={styles.specText}>{registryDetails.bhk}</Text>
              </View>
              <View style={styles.specDivider} />
              <View style={styles.specItem}>
                <Ionicons name="resize-outline" size={20} color="#6B7280" />
                <Text style={styles.specText}>{registryDetails.carpetArea}</Text>
              </View>
              <View style={styles.specDivider} />
              <View style={styles.specItem}>
                <Ionicons name="compass-outline" size={20} color="#6B7280" />
                <Text style={styles.specText}>{registryDetails.direction}</Text>
              </View>
            </View>
          </View>

          {/* Registry Details Section */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Customer Information</Text>
            
            <View style={styles.detailCard}>
              <DetailRow 
                icon="person-outline" 
                label="Name" 
                value={registryDetails.customerName} 
              />
              <DetailRow 
                icon="call-outline" 
                label="Mobile" 
                value={registryDetails.mobileNumber} 
              />
              <DetailRow 
                icon="location-outline" 
                label="Address" 
                value={registryDetails.address} 
                multiline 
              />
              <DetailRow 
                icon="card-outline" 
                label="Aadhar Number" 
                value={registryDetails.adharNumber} 
              />
              <DetailRow 
                icon="document-text-outline" 
                label="PAN Number" 
                value={registryDetails.panNumber} 
                isLast 
              />
            </View>
          </View>

          {/* Financial Details Section */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Financial Details</Text>
            
            <View style={styles.detailCard}>
              <DetailRow 
                icon="cash-outline" 
                label="Total Amount" 
                value={registryDetails.totalAmount} 
                valueStyle={styles.amountText}
              />
              <DetailRow 
                icon="checkmark-circle-outline" 
                label="Paid Amount" 
                value={registryDetails.paidAmount} 
                valueStyle={styles.paidText}
              />
              <DetailRow 
                icon="time-outline" 
                label="Pending Amount" 
                value={registryDetails.pendingAmount} 
                valueStyle={styles.pendingText}
              />
              <DetailRow 
                icon="calendar-outline" 
                label="Payment Plan" 
                value={registryDetails.paymentPlan} 
              />
              <DetailRow 
                icon="calendar-outline" 
                label="Booking Date" 
                value={registryDetails.bookingDate} 
                isLast 
              />
            </View>
          </View>

          {/* Action Buttons */}
          <View style={styles.actionButtons}>
            <TouchableOpacity style={styles.actionButton}>
              <LinearGradient
                colors={['#14B8A6', '#2DD4BF']}
                style={styles.actionButtonGradient}
              >
                <Ionicons name="document-text-outline" size={20} color="white" />
                <Text style={styles.actionButtonText}>View Documents</Text>
              </LinearGradient>
            </TouchableOpacity>
            
            <TouchableOpacity style={styles.actionButton}>
              <LinearGradient
                colors={['#3B82F6', '#60A5FA']}
                style={styles.actionButtonGradient}
              >
                <Ionicons name="card-outline" size={20} color="white" />
                <Text style={styles.actionButtonText}>Payment History</Text>
              </LinearGradient>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </SafeAreaView>
    </LinearGradient>
  );
}

// Helper component for detail rows
function DetailRow({ 
  icon, 
  label, 
  value, 
  multiline = false, 
  isLast = false,
  valueStyle = {}
}: { 
  icon: string; 
  label: string; 
  value: string; 
  multiline?: boolean;
  isLast?: boolean;
  valueStyle?: any;
}) {
  return (
    <View style={[styles.detailRow, !isLast && styles.detailRowBorder]}>
      <View style={styles.detailLabel}>
        <Ionicons name={icon as any} size={18} color="#6B7280" />
        <Text style={styles.labelText}>{label}</Text>
      </View>
      <Text style={[styles.valueText, multiline && styles.valueTextMultiline, valueStyle]}>
        {value}
      </Text>
    </View>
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
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 20,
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
  flatInfoCard: {
    backgroundColor: 'white',
    borderRadius: 20,
    padding: 20,
    marginBottom: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 5,
  },
  flatHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
  },
  flatIconContainer: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: '#F0FDFA',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  flatHeaderInfo: {
    flex: 1,
  },
  flatName: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#1F2937',
    marginBottom: 4,
  },
  projectName: {
    fontSize: 14,
    color: '#6B7280',
  },
  statusBadge: {
    backgroundColor: '#D1FAE5',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
  },
  statusText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#059669',
  },
  flatSpecs: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F9FAFB',
    borderRadius: 12,
    padding: 16,
  },
  specItem: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  specDivider: {
    width: 1,
    height: 24,
    backgroundColor: '#E5E7EB',
  },
  specText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#374151',
  },
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1F2937',
    marginBottom: 16,
    paddingHorizontal: 4,
  },
  detailCard: {
    backgroundColor: 'white',
    borderRadius: 16,
    padding: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  detailRow: {
    paddingVertical: 12,
  },
  detailRowBorder: {
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  detailLabel: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 6,
  },
  labelText: {
    fontSize: 13,
    color: '#6B7280',
    fontWeight: '500',
  },
  valueText: {
    fontSize: 15,
    color: '#1F2937',
    fontWeight: '600',
    paddingLeft: 26,
  },
  valueTextMultiline: {
    lineHeight: 22,
  },
  amountText: {
    color: '#14B8A6',
    fontSize: 16,
  },
  paidText: {
    color: '#059669',
  },
  pendingText: {
    color: '#DC2626',
  },
  actionButtons: {
    gap: 16,
    marginTop: 8,
  },
  actionButton: {
    borderRadius: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 6,
  },
  actionButtonGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    paddingHorizontal: 24,
    borderRadius: 16,
    gap: 10,
  },
  actionButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: 'bold',
  },
});
