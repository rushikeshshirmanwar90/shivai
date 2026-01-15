import { Ionicons, MaterialIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import React, { useState } from 'react';
import {
    ActivityIndicator,
    Alert,
    FlatList,
    Modal,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View
} from 'react-native';
import RNPickerSelect from 'react-native-picker-select';
import { SafeAreaView } from 'react-native-safe-area-context';
import { toast } from 'sonner-native';
import axios from 'axios';
import { domain } from '../lib/domain';
import { generateOTP } from '../lib/functions';

// Sample customer data - in real app, this would come from your database
interface Customer {
  id: number;
  name: string;
  phone: string;
  email: string;
  project: string;
  flat: string;
  projectValue: string;
  addedDate: string;
}

interface OTPResponse {
  success?: boolean;
  message?: string;
  [key: string]: any;
}

const SAMPLE_CUSTOMERS: Customer[] = [
  // Shivai Heights - Nanded customers
  {
    id: 1,
    name: 'Rajesh Kumar Sharma',
    phone: '9876543210',
    email: 'rajesh.sharma@email.com',
    project: 'Shivai Heights - Nanded',
    flat: 'A-101 (1BHK)',
    projectValue: 'shivai-heights-nanded',
    addedDate: '2024-01-15'
  },
  {
    id: 2,
    name: 'Sunita Joshi',
    phone: '9876543213',
    email: 'sunita.joshi@email.com',
    project: 'Shivai Heights - Nanded',
    flat: 'A-202 (2BHK)',
    projectValue: 'shivai-heights-nanded',
    addedDate: '2024-01-12'
  },
  {
    id: 3,
    name: 'Mahesh Patil',
    phone: '9876543220',
    email: 'mahesh.patil@email.com',
    project: 'Shivai Heights - Nanded',
    flat: 'B-301 (3BHK)',
    projectValue: 'shivai-heights-nanded',
    addedDate: '2024-01-08'
  },
  
  // Shivai Gardens - Aurangabad customers
  {
    id: 4,
    name: 'Priya Patel',
    phone: '9876543211',
    email: 'priya.patel@email.com',
    project: 'Shivai Gardens - Aurangabad',
    flat: 'G-201 (2BHK)',
    projectValue: 'shivai-gardens-aurangabad',
    addedDate: '2024-01-14'
  },
  {
    id: 5,
    name: 'Deepak Chavan',
    phone: '9876543221',
    email: 'deepak.chavan@email.com',
    project: 'Shivai Gardens - Aurangabad',
    flat: 'G-302 (4BHK)',
    projectValue: 'shivai-gardens-aurangabad',
    addedDate: '2024-01-07'
  },
  
  // Shivai Towers - Pune customers
  {
    id: 6,
    name: 'Amit Deshmukh',
    phone: '9876543212',
    email: 'amit.deshmukh@email.com',
    project: 'Shivai Towers - Pune',
    flat: 'T-301 (4BHK)',
    projectValue: 'shivai-towers-pune',
    addedDate: '2024-01-13'
  },
  {
    id: 7,
    name: 'Rohit Kulkarni',
    phone: '9876543216',
    email: 'rohit.kulkarni@email.com',
    project: 'Shivai Towers - Pune',
    flat: 'T-501 (Penthouse)',
    projectValue: 'shivai-towers-pune',
    addedDate: '2024-01-09'
  },
  {
    id: 8,
    name: 'Neha Bhosale',
    phone: '9876543222',
    email: 'neha.bhosale@email.com',
    project: 'Shivai Towers - Pune',
    flat: 'T-201 (3BHK)',
    projectValue: 'shivai-towers-pune',
    addedDate: '2024-01-06'
  },
  
  // Shivai Villa - Nashik customers
  {
    id: 9,
    name: 'Vikram Singh',
    phone: '9876543214',
    email: 'vikram.singh@email.com',
    project: 'Shivai Villa - Nashik',
    flat: 'V-03 (4BHK Villa)',
    projectValue: 'shivai-villa-nashik',
    addedDate: '2024-01-11'
  },
  {
    id: 10,
    name: 'Anita Sharma',
    phone: '9876543223',
    email: 'anita.sharma@email.com',
    project: 'Shivai Villa - Nashik',
    flat: 'V-05 (5BHK Villa)',
    projectValue: 'shivai-villa-nashik',
    addedDate: '2024-01-05'
  },
  
  // Shivai Residency - Phase 1 customers
  {
    id: 11,
    name: 'Meera Agarwal',
    phone: '9876543215',
    email: 'meera.agarwal@email.com',
    project: 'Shivai Residency - Phase 1',
    flat: 'R-203 (3BHK)',
    projectValue: 'shivai-residency-1',
    addedDate: '2024-01-10'
  },
  {
    id: 12,
    name: 'Suresh Jadhav',
    phone: '9876543224',
    email: 'suresh.jadhav@email.com',
    project: 'Shivai Residency - Phase 1',
    flat: 'R-101 (2BHK)',
    projectValue: 'shivai-residency-1',
    addedDate: '2024-01-04'
  },
  
  // Shivai Enclave - Mumbai customers
  {
    id: 13,
    name: 'Kavita Bhosale',
    phone: '9876543217',
    email: 'kavita.bhosale@email.com',
    project: 'Shivai Enclave - Mumbai',
    flat: 'E-501 (4BHK)',
    projectValue: 'shivai-enclave-mumbai',
    addedDate: '2024-01-08'
  },
  {
    id: 14,
    name: 'Ravi Desai',
    phone: '9876543225',
    email: 'ravi.desai@email.com',
    project: 'Shivai Enclave - Mumbai',
    flat: 'E-201 (2BHK)',
    projectValue: 'shivai-enclave-mumbai',
    addedDate: '2024-01-03'
  },
  {
    id: 15,
    name: 'Pooja Gupta',
    phone: '9876543226',
    email: 'pooja.gupta@email.com',
    project: 'Shivai Enclave - Mumbai',
    flat: 'E-301 (3BHK)',
    projectValue: 'shivai-enclave-mumbai',
    addedDate: '2024-01-02'
  },
  
  // Shivai Paradise - Latur customers
  {
    id: 16,
    name: 'Sachin Kale',
    phone: '9876543227',
    email: 'sachin.kale@email.com',
    project: 'Shivai Paradise - Latur',
    flat: 'P-301 (3BHK)',
    projectValue: 'shivai-paradise-latur',
    addedDate: '2024-01-01'
  },
  {
    id: 17,
    name: 'Manisha Patil',
    phone: '9876543228',
    email: 'manisha.patil@email.com',
    project: 'Shivai Paradise - Latur',
    flat: 'P-102 (1BHK)',
    projectValue: 'shivai-paradise-latur',
    addedDate: '2023-12-30'
  },
  
  // Shivai Apartments - Nagpur customers
  {
    id: 18,
    name: 'Anil Joshi',
    phone: '9876543229',
    email: 'anil.joshi@email.com',
    project: 'Shivai Apartments - Nagpur',
    flat: 'N-302 (4BHK)',
    projectValue: 'shivai-apartments-nagpur',
    addedDate: '2023-12-29'
  },
  {
    id: 19,
    name: 'Rekha Wagh',
    phone: '9876543230',
    email: 'rekha.wagh@email.com',
    project: 'Shivai Apartments - Nagpur',
    flat: 'N-201 (3BHK)',
    projectValue: 'shivai-apartments-nagpur',
    addedDate: '2023-12-28'
  }
];

const PROJECTS = [
  { label: 'All Projects', value: '' },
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
    { label: 'A-101 (1BHK)', value: 'A-101 (1BHK)' },
    { label: 'A-102 (1BHK)', value: 'A-102 (1BHK)' },
    { label: 'A-201 (2BHK)', value: 'A-201 (2BHK)' },
    { label: 'A-202 (2BHK)', value: 'A-202 (2BHK)' },
    { label: 'A-301 (3BHK)', value: 'A-301 (3BHK)' },
    { label: 'B-101 (1BHK)', value: 'B-101 (1BHK)' },
    { label: 'B-102 (1BHK)', value: 'B-102 (1BHK)' },
    { label: 'B-201 (2BHK)', value: 'B-201 (2BHK)' },
    { label: 'B-202 (2BHK)', value: 'B-202 (2BHK)' },
    { label: 'B-301 (3BHK)', value: 'B-301 (3BHK)' },
  ],
  'shivai-residency-1': [
    { label: 'R-101 (2BHK)', value: 'R-101 (2BHK)' },
    { label: 'R-102 (2BHK)', value: 'R-102 (2BHK)' },
    { label: 'R-103 (3BHK)', value: 'R-103 (3BHK)' },
    { label: 'R-201 (2BHK)', value: 'R-201 (2BHK)' },
    { label: 'R-202 (2BHK)', value: 'R-202 (2BHK)' },
    { label: 'R-203 (3BHK)', value: 'R-203 (3BHK)' },
    { label: 'R-301 (3BHK)', value: 'R-301 (3BHK)' },
    { label: 'R-302 (3BHK)', value: 'R-302 (3BHK)' },
  ],
  'shivai-gardens-aurangabad': [
    { label: 'G-101 (1BHK)', value: 'G-101 (1BHK)' },
    { label: 'G-102 (2BHK)', value: 'G-102 (2BHK)' },
    { label: 'G-103 (2BHK)', value: 'G-103 (2BHK)' },
    { label: 'G-201 (2BHK)', value: 'G-201 (2BHK)' },
    { label: 'G-202 (3BHK)', value: 'G-202 (3BHK)' },
    { label: 'G-203 (3BHK)', value: 'G-203 (3BHK)' },
    { label: 'G-301 (3BHK)', value: 'G-301 (3BHK)' },
    { label: 'G-302 (4BHK)', value: 'G-302 (4BHK)' },
  ],
  'shivai-paradise-latur': [
    { label: 'P-101 (1BHK)', value: 'P-101 (1BHK)' },
    { label: 'P-102 (1BHK)', value: 'P-102 (1BHK)' },
    { label: 'P-201 (2BHK)', value: 'P-201 (2BHK)' },
    { label: 'P-202 (2BHK)', value: 'P-202 (2BHK)' },
    { label: 'P-301 (3BHK)', value: 'P-301 (3BHK)' },
    { label: 'P-302 (3BHK)', value: 'P-302 (3BHK)' },
  ],
  'shivai-towers-pune': [
    { label: 'T-101 (2BHK)', value: 'T-101 (2BHK)' },
    { label: 'T-102 (2BHK)', value: 'T-102 (2BHK)' },
    { label: 'T-201 (3BHK)', value: 'T-201 (3BHK)' },
    { label: 'T-202 (3BHK)', value: 'T-202 (3BHK)' },
    { label: 'T-301 (4BHK)', value: 'T-301 (4BHK)' },
    { label: 'T-401 (4BHK)', value: 'T-401 (4BHK)' },
    { label: 'T-501 (Penthouse)', value: 'T-501 (Penthouse)' },
  ],
  'shivai-enclave-mumbai': [
    { label: 'E-101 (1BHK)', value: 'E-101 (1BHK)' },
    { label: 'E-102 (1BHK)', value: 'E-102 (1BHK)' },
    { label: 'E-201 (2BHK)', value: 'E-201 (2BHK)' },
    { label: 'E-202 (2BHK)', value: 'E-202 (2BHK)' },
    { label: 'E-301 (3BHK)', value: 'E-301 (3BHK)' },
    { label: 'E-401 (3BHK)', value: 'E-401 (3BHK)' },
    { label: 'E-501 (4BHK)', value: 'E-501 (4BHK)' },
  ],
  'shivai-villa-nashik': [
    { label: 'V-01 (3BHK Villa)', value: 'V-01 (3BHK Villa)' },
    { label: 'V-02 (3BHK Villa)', value: 'V-02 (3BHK Villa)' },
    { label: 'V-03 (4BHK Villa)', value: 'V-03 (4BHK Villa)' },
    { label: 'V-04 (4BHK Villa)', value: 'V-04 (4BHK Villa)' },
    { label: 'V-05 (5BHK Villa)', value: 'V-05 (5BHK Villa)' },
    { label: 'V-06 (5BHK Villa)', value: 'V-06 (5BHK Villa)' },
  ],
  'shivai-apartments-nagpur': [
    { label: 'N-101 (2BHK)', value: 'N-101 (2BHK)' },
    { label: 'N-102 (2BHK)', value: 'N-102 (2BHK)' },
    { label: 'N-201 (3BHK)', value: 'N-201 (3BHK)' },
    { label: 'N-202 (3BHK)', value: 'N-202 (3BHK)' },
    { label: 'N-301 (3BHK)', value: 'N-301 (3BHK)' },
    { label: 'N-302 (4BHK)', value: 'N-302 (4BHK)' },
  ],
};

export default function AdminDashboard() {
  const [selectedProject, setSelectedProject] = useState('');
  const [showAddModal, setShowAddModal] = useState(false);
  const [customers, setCustomers] = useState<Customer[]>(SAMPLE_CUSTOMERS);
  
  // Form state for new customer
  const [newCustomer, setNewCustomer] = useState({
    name: '',
    phone: '',
    email: '',
    project: '',
    flat: '',
  });
  
  // Email verification states
  const [emailVerified, setEmailVerified] = useState(false);
  const [otp, setOtp] = useState('');
  const [generatedOTP, setGeneratedOTP] = useState(0);
  const [showOtpInput, setShowOtpInput] = useState(false);
  const [sendingOtp, setSendingOtp] = useState(false);
  
  const handleAddCustomer = () => {
    setShowAddModal(true);
  };

  const handleLogout = () => {
    router.back();
  };

  // Filter customers based on selected project
  const filteredCustomers = selectedProject 
    ? customers.filter(customer => customer.projectValue === selectedProject)
    : customers;

  const handleSaveCustomer = () => {
    // Validation
    if (!newCustomer.name.trim()) {
      toast.error('Please enter customer name');
      return;
    }
    if (!newCustomer.phone.trim() || newCustomer.phone.length !== 10) {
      toast.error('Please enter a valid 10-digit phone number');
      return;
    }
    if (!newCustomer.email.trim() || !newCustomer.email.includes('@')) {
      toast.error('Please enter a valid email address');
      return;
    }
    // Check if email is verified
    if (!emailVerified) {
      toast.error('Please verify email first');
      return;
    }
    if (!newCustomer.project) {
      toast.error('Please select a project');
      return;
    }
    if (!newCustomer.flat) {
      toast.error('Please select a flat');
      return;
    }

    // Create new customer object
    const customer: Customer = {
      id: customers.length + 1,
      name: newCustomer.name,
      phone: newCustomer.phone,
      email: newCustomer.email,
      project: PROJECTS.find(p => p.value === newCustomer.project)?.label || '',
      flat: newCustomer.flat,
      projectValue: newCustomer.project,
      addedDate: new Date().toISOString().split('T')[0]
    };

    // Add to customers list
    setCustomers([customer, ...customers]);
    
    // Reset form and close modal
    setNewCustomer({ name: '', phone: '', email: '', project: '', flat: '' });
    setEmailVerified(false);
    setOtp('');
    setShowOtpInput(false);
    setGeneratedOTP(0);
    setShowAddModal(false);
    
    toast.success('Customer added successfully!');
  };

  const handleCloseModal = () => {
    setNewCustomer({ name: '', phone: '', email: '', project: '', flat: '' });
    setEmailVerified(false);
    setOtp('');
    setShowOtpInput(false);
    setGeneratedOTP(0);
    setShowAddModal(false);
  };

  const handleSendOtp = async () => {
    // Validate email first
    if (!newCustomer.email.trim() || !newCustomer.email.includes('@')) {
      toast.error('Please enter a valid email address');
      return;
    }

    setSendingOtp(true);

    try {
      console.log('📧 Sending OTP to:', newCustomer.email);
      
      // Generate OTP
      const OTP = generateOTP();
      setGeneratedOTP(OTP);
      
      // Send OTP via API
      const response = await axios.post<OTPResponse>(`${domain}/api/otp`, {
        email: newCustomer.email.trim().toLowerCase(),
        OTP: OTP,
      });

      if (response.status === 200) {
        toast.success('OTP sent to your email');
        setShowOtpInput(true);
      } else {
        toast.error('Failed to send OTP');
      }
    } catch (error: any) {
      console.error('❌ Error sending OTP:', error);
      if (error?.response || error?.request) {
        toast.error('Failed to send OTP. Please try again.');
      } else {
        toast.error('An unexpected error occurred');
      }
    } finally {
      setSendingOtp(false);
    }
  };

  const handleVerifyOtp = async () => {
    if (!otp.trim() || otp.length !== 6) {
      toast.error('Please enter a valid 6-digit OTP');
      return;
    }

    if (Number(otp) === generatedOTP) {
      toast.success('Email verified successfully!');
      setEmailVerified(true);
      setShowOtpInput(false);
    } else {
      toast.error('Invalid OTP. Please try again.');
    }
  };

  const getAvailableFlats = () => {
    if (!newCustomer.project) return [];
    const flats = FLATS[newCustomer.project as keyof typeof FLATS] || [];
    return flats;
  };

  const renderCustomerItem = ({ item }: { item: Customer }) => (
    <View style={styles.customerCard}>
      <View style={styles.customerHeader}>
        <View style={styles.customerInfo}>
          <Text style={styles.customerName}>{item.name}</Text>
          <Text style={styles.customerPhone}>📞 {item.phone}</Text>
        </View>
      </View>
      <View style={styles.customerDetails}>
        <View style={styles.detailRow}>
          <Ionicons name="business-outline" size={16} color="#6B7280" />
          <Text style={styles.detailText}>{item.project}</Text>
        </View>
        <View style={styles.detailRow}>
          <Ionicons name="home-outline" size={16} color="#6B7280" />
          <Text style={styles.detailText}>{item.flat}</Text>
        </View>
        <View style={styles.detailRow}>
          <Ionicons name="mail-outline" size={16} color="#6B7280" />
          <Text style={styles.detailText}>{item.email}</Text>
        </View>
        <View style={styles.detailRow}>
          <Ionicons name="calendar-outline" size={16} color="#6B7280" />
          <Text style={styles.detailText}>Added: {item.addedDate}</Text>
        </View>
      </View>
    </View>
  );

  return (
    <LinearGradient
      colors={['#F0F4FF', '#FAFBFF', '#FFFFFF']} // Light blue to white gradient
      style={styles.container}
    >
      <SafeAreaView style={styles.safeArea}>
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity style={styles.logoutButton} onPress={handleLogout}>
            <Ionicons name="log-out-outline" size={24} color="#3B82F6" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Admin Dashboard</Text>
          <View style={styles.placeholder} />
        </View>

        {/* Add Customer Button */}
        <View style={styles.addButtonContainer}>
          <TouchableOpacity style={styles.addCustomerButton} onPress={handleAddCustomer}>
            <LinearGradient
              colors={['#3B82F6', '#60A5FA']}
              style={styles.addButtonGradient}
            >
              <Ionicons name="person-add-outline" size={20} color="white" />
              <Text style={styles.addButtonText}>Add New Customer</Text>
            </LinearGradient>
          </TouchableOpacity>
        </View>

        {/* Project Filter */}
        <View style={styles.filterContainer}>
          <Text style={styles.filterLabel}>Filter by Project:</Text>
          <View style={styles.pickerWrapper}>
            <Ionicons name="filter-outline" size={20} color="#6B7280" style={styles.filterIcon} />
            <RNPickerSelect
              onValueChange={setSelectedProject}
              items={PROJECTS}
              value={selectedProject}
              placeholder={{
                label: 'All Projects',
                value: '',
              }}
              style={{
                inputIOS: {
                  fontSize: 16,
                  paddingVertical: 12,
                  paddingHorizontal: 10,
                  paddingRight: 30,
                  color: '#1F2937',
                  backgroundColor: 'transparent',
                },
                inputAndroid: {
                  fontSize: 16,
                  paddingHorizontal: 10,
                  paddingVertical: 8,
                  paddingRight: 30,
                  color: '#1F2937',
                  backgroundColor: 'transparent',
                },
                placeholder: {
                  color: '#9CA3AF',
                  fontSize: 16,
                },
                iconContainer: {
                  top: 15,
                  right: 15,
                },
              }}
              useNativeAndroidPickerStyle={false}
              touchableWrapperProps={{
                style: {
                  flex: 1,
                },
              }}
            />
            <Ionicons name="chevron-down" size={20} color="#6B7280" style={styles.chevronIcon} />
          </View>
        </View>

        {/* Customer Count */}
        <View style={styles.countContainer}>
          <Text style={styles.countText}>
            {filteredCustomers.length} Customer{filteredCustomers.length !== 1 ? 's' : ''}
            {selectedProject ? (
              <Text style={styles.countFilter}> in {PROJECTS.find(p => p.value === selectedProject)?.label}</Text>
            ) : (
              <Text style={styles.countFilter}> (All Projects)</Text>
            )}
          </Text>
        </View>

        {/* Customer List */}
        <FlatList
          data={filteredCustomers}
          renderItem={renderCustomerItem}
          keyExtractor={(item) => item.id.toString()}
          style={styles.customerList}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.listContent}
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <Ionicons name="people-outline" size={64} color="#D1D5DB" />
              <Text style={styles.emptyText}>No customers found</Text>
              <Text style={styles.emptySubtext}>
                {selectedProject ? 'Try selecting a different project' : 'Add your first customer'}
              </Text>
            </View>
          }
        />
      </SafeAreaView>

      {/* Add Customer Modal */}
      <Modal
        visible={showAddModal}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={handleCloseModal}
      >
        <SafeAreaView style={styles.modalContainer}>
          <View style={styles.modalHeader}>
            <TouchableOpacity onPress={handleCloseModal} style={styles.closeButton}>
              <Ionicons name="close" size={24} color="#6B7280" />
            </TouchableOpacity>
            <Text style={styles.modalTitle}>Add New Customer</Text>
            <View style={styles.placeholder} />
          </View>

          <ScrollView style={styles.modalContent} showsVerticalScrollIndicator={false}>
            {/* Customer Name */}
            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Customer Name *</Text>
              <TextInput
                style={styles.textInput}
                value={newCustomer.name}
                onChangeText={(text) => setNewCustomer({...newCustomer, name: text})}
                placeholder="Enter customer full name"
                placeholderTextColor="#9CA3AF"
              />
            </View>

            {/* Phone Number */}
            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Phone Number *</Text>
              <TextInput
                style={styles.textInput}
                value={newCustomer.phone}
                onChangeText={(text) => setNewCustomer({...newCustomer, phone: text})}
                placeholder="Enter 10-digit phone number"
                placeholderTextColor="#9CA3AF"
                keyboardType="phone-pad"
                maxLength={10}
              />
            </View>

            {/* Email Address */}
            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Email Address *</Text>
              <TextInput
                style={[
                  styles.textInput,
                  emailVerified && styles.textInputVerified
                ]}
                value={newCustomer.email}
                onChangeText={(text) => {
                  setNewCustomer({...newCustomer, email: text});
                  // Reset verification if email changes
                  if (emailVerified) {
                    setEmailVerified(false);
                    setShowOtpInput(false);
                    setOtp('');
                  }
                }}
                placeholder="Enter email address"
                placeholderTextColor="#9CA3AF"
                keyboardType="email-address"
                autoCapitalize="none"
                editable={!emailVerified}
              />
              
              {/* Verified Email Display */}
              {emailVerified && (
                <View style={styles.verifiedEmailContainer}>
                  <View style={styles.verifiedEmailContent}>
                    <Ionicons name="checkmark-circle" size={20} color="#10B981" />
                    <Text style={styles.verifiedEmailText}>
                      Email verified: {newCustomer.email}
                    </Text>
                  </View>
                </View>
              )}

              {/* Email Verification Button */}
              {!emailVerified && !showOtpInput && (
                <TouchableOpacity
                  style={styles.verifyButton}
                  onPress={handleSendOtp}
                  disabled={sendingOtp || !newCustomer.email.trim()}
                >
                  {sendingOtp ? (
                    <ActivityIndicator size="small" color="#3B82F6" />
                  ) : (
                    <>
                      <Ionicons name="mail-outline" size={18} color="#3B82F6" />
                      <Text style={styles.verifyButtonText}>Verify Email</Text>
                    </>
                  )}
                </TouchableOpacity>
              )}

              {/* OTP Input */}
              {showOtpInput && !emailVerified && (
                <View style={styles.otpContainer}>
                  <View style={styles.emailDisplayContainer}>
                    <MaterialIcons name="email" size={16} color="#3B82F6" />
                    <Text style={styles.emailDisplayText}>
                      Verifying: {newCustomer.email}
                    </Text>
                  </View>
                  
                  <TextInput
                    style={styles.textInput}
                    value={otp}
                    onChangeText={setOtp}
                    placeholder="Enter 6-digit OTP"
                    placeholderTextColor="#9CA3AF"
                    keyboardType="number-pad"
                    maxLength={6}
                  />
                  
                  <View style={styles.otpActions}>
                    <TouchableOpacity
                      style={styles.verifyOtpButton}
                      onPress={handleVerifyOtp}
                    >
                      <Text style={styles.verifyOtpButtonText}>Verify OTP</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={styles.resendButton}
                      onPress={handleSendOtp}
                      disabled={sendingOtp}
                    >
                      <Text style={styles.resendButtonText}>Resend OTP</Text>
                    </TouchableOpacity>
                  </View>
                  
                  <TouchableOpacity
                    style={styles.changeEmailButton}
                    onPress={() => {
                      setShowOtpInput(false);
                      setOtp('');
                      setGeneratedOTP(0);
                      setNewCustomer({...newCustomer, email: ''});
                      toast.info('You can now enter a different email address');
                    }}
                  >
                    <Ionicons name="mail" size={16} color="#6B7280" />
                    <Text style={styles.changeEmailText}>Change Email</Text>
                  </TouchableOpacity>
                </View>
              )}

              {/* Change Email Button - After verification */}
              {emailVerified && (
                <TouchableOpacity
                  style={styles.changeEmailButtonVerified}
                  onPress={() => {
                    setEmailVerified(false);
                    setShowOtpInput(false);
                    setOtp('');
                    setGeneratedOTP(0);
                    setNewCustomer({...newCustomer, email: ''});
                    toast.info('Email verification reset. You can now enter a different email address');
                  }}
                >
                  <Ionicons name="mail" size={16} color="#3B82F6" />
                  <Text style={styles.changeEmailButtonVerifiedText}>Change Email</Text>
                </TouchableOpacity>
              )}
            </View>

            {/* Project Selection */}
            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Select Project *</Text>
              <View style={styles.modalPickerWrapper}>
                <RNPickerSelect
                  onValueChange={(value) => setNewCustomer({...newCustomer, project: value, flat: ''})}
                  items={PROJECTS.filter(p => p.value !== '')}
                  value={newCustomer.project}
                  placeholder={{
                    label: 'Choose a project...',
                    value: '',
                    color: '#9CA3AF',
                  }}
                  style={{
                    inputIOS: styles.modalPickerInput,
                    inputAndroid: styles.modalPickerInput,
                    placeholder: { color: '#9CA3AF' },
                  }}
                  useNativeAndroidPickerStyle={false}
                />
                <Ionicons name="chevron-down" size={20} color="#6B7280" style={styles.modalChevron} />
              </View>
            </View>

            {/* Flat Selection */}
            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Select Flat *</Text>
              <View style={styles.modalPickerWrapper}>
                <RNPickerSelect
                  onValueChange={(value) => setNewCustomer({...newCustomer, flat: value})}
                  items={getAvailableFlats()}
                  value={newCustomer.flat}
                  disabled={!newCustomer.project}
                  placeholder={{
                    label: newCustomer.project ? 'Choose a flat...' : 'Select project first',
                    value: '',
                    color: '#9CA3AF',
                  }}
                  style={{
                    inputIOS: styles.modalPickerInput,
                    inputAndroid: styles.modalPickerInput,
                    placeholder: { color: '#9CA3AF' },
                  }}
                  useNativeAndroidPickerStyle={false}
                />
                <Ionicons name="chevron-down" size={20} color="#6B7280" style={styles.modalChevron} />
              </View>
              {!newCustomer.project && (
                <Text style={styles.helperText}>Please select a project first</Text>
              )}
            </View>

            {/* Action Buttons */}
            <View style={styles.modalActions}>
              <TouchableOpacity style={styles.cancelButton} onPress={handleCloseModal}>
                <Text style={styles.cancelButtonText}>Cancel</Text>
              </TouchableOpacity>
              
              <TouchableOpacity style={styles.saveButton} onPress={handleSaveCustomer}>
                <LinearGradient
                  colors={['#3B82F6', '#60A5FA']}
                  style={styles.saveButtonGradient}
                >
                  <Ionicons name="checkmark" size={20} color="white" />
                  <Text style={styles.saveButtonText}>Add Customer</Text>
                </LinearGradient>
              </TouchableOpacity>
            </View>
          </ScrollView>
        </SafeAreaView>
      </Modal>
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
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 24,
    paddingVertical: 20,
  },
  logoutButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(59, 130, 246, 0.1)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#1F2937',
  },
  placeholder: {
    width: 44,
  },
  addButtonContainer: {
    paddingHorizontal: 24,
    paddingBottom: 20,
  },
  addCustomerButton: {
    borderRadius: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  addButtonGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    paddingHorizontal: 24,
    borderRadius: 12,
    gap: 8,
  },
  addButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: 'bold',
  },
  filterContainer: {
    paddingHorizontal: 24,
    paddingBottom: 16,
  },
  filterLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: '#374151',
    marginBottom: 12,
  },
  pickerWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'white',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    paddingHorizontal: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
    minHeight: 50,
  },
  filterIcon: {
    marginRight: 12,
  },
  chevronIcon: {
    position: 'absolute',
    right: 16,
    top: 15,
  },
  countContainer: {
    paddingHorizontal: 24,
    paddingBottom: 16,
  },
  countText: {
    fontSize: 14,
    color: '#4B5563',
    fontWeight: '500',
  },
  countFilter: {
    color: '#3B82F6',
  },
  customerList: {
    flex: 1,
    paddingHorizontal: 24,
  },
  listContent: {
    paddingBottom: 20,
  },
  customerCard: {
    backgroundColor: 'white',
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
    borderWidth: 1,
    borderColor: '#F3F4F6',
  },
  customerHeader: {
    marginBottom: 12,
  },
  customerInfo: {
    flex: 1,
  },
  customerName: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1F2937',
    marginBottom: 4,
  },
  customerPhone: {
    fontSize: 14,
    color: '#6B7280',
  },
  customerDetails: {
    gap: 8,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  detailText: {
    fontSize: 14,
    color: '#4B5563',
    flex: 1,
  },
  emptyContainer: {
    alignItems: 'center',
    paddingVertical: 60,
  },
  emptyText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#9CA3AF',
    marginTop: 16,
    marginBottom: 8,
  },
  emptySubtext: {
    fontSize: 14,
    color: '#6B7280',
    textAlign: 'center',
  },
  // Modal Styles
  modalContainer: {
    flex: 1,
    backgroundColor: '#F9FAFB',
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 16,
    backgroundColor: 'white',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  closeButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#F3F4F6',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1F2937',
  },
  modalContent: {
    flex: 1,
    padding: 20,
  },
  inputGroup: {
    marginBottom: 20,
  },
  inputLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: '#374151',
    marginBottom: 8,
  },
  textInput: {
    backgroundColor: 'white',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 16,
    color: '#1F2937',
  },
  modalPickerWrapper: {
    backgroundColor: 'white',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 12,
    paddingHorizontal: 16,
    position: 'relative',
  },
  modalPickerInput: {
    fontSize: 16,
    paddingVertical: 14,
    paddingRight: 30,
    color: '#1F2937',
  },
  modalChevron: {
    position: 'absolute',
    right: 16,
    top: 17,
  },
  helperText: {
    fontSize: 12,
    color: '#6B7280',
    marginTop: 4,
    fontStyle: 'italic',
  },
  modalActions: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 32,
    marginBottom: 20,
  },
  cancelButton: {
    flex: 1,
    backgroundColor: '#F3F4F6',
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
  },
  cancelButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#6B7280',
  },
  saveButton: {
    flex: 1,
    borderRadius: 12,
  },
  saveButtonGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    borderRadius: 12,
    gap: 8,
  },
  saveButtonText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: 'white',
  },
  // Email Verification Styles
  textInputVerified: {
    backgroundColor: '#F0FDF4',
    borderColor: '#BBF7D0',
    color: '#9CA3AF',
  },
  verifyButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#EFF6FF',
    borderWidth: 1,
    borderColor: '#3B82F6',
    borderRadius: 12,
    paddingVertical: 12,
    marginTop: 8,
    gap: 8,
  },
  verifyButtonText: {
    color: '#3B82F6',
    fontSize: 14,
    fontWeight: '600',
  },
  otpContainer: {
    marginTop: 12,
  },
  emailDisplayContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#EFF6FF',
    borderRadius: 8,
    padding: 12,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#BFDBFE',
  },
  emailDisplayText: {
    marginLeft: 8,
    fontSize: 14,
    color: '#1E40AF',
    fontWeight: '500',
    flex: 1,
  },
  otpActions: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 12,
  },
  verifyOtpButton: {
    flex: 1,
    backgroundColor: '#10B981',
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: 'center',
  },
  verifyOtpButtonText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '600',
  },
  resendButton: {
    flex: 1,
    backgroundColor: 'transparent',
    borderWidth: 1,
    borderColor: '#3B82F6',
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: 'center',
  },
  resendButtonText: {
    color: '#3B82F6',
    fontSize: 14,
    fontWeight: '600',
  },
  changeEmailButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'transparent',
    borderWidth: 1,
    borderColor: '#D1D5DB',
    borderRadius: 12,
    paddingVertical: 10,
    marginTop: 12,
    gap: 6,
  },
  changeEmailText: {
    color: '#6B7280',
    fontSize: 13,
    fontWeight: '500',
  },
  changeEmailButtonVerified: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#EFF6FF',
    borderWidth: 1,
    borderColor: '#3B82F6',
    borderRadius: 12,
    paddingVertical: 10,
    marginTop: 8,
    gap: 6,
  },
  changeEmailButtonVerifiedText: {
    color: '#3B82F6',
    fontSize: 13,
    fontWeight: '600',
  },
  verifiedEmailContainer: {
    backgroundColor: '#F0FDF4',
    borderWidth: 1,
    borderColor: '#BBF7D0',
    borderRadius: 12,
    padding: 12,
    marginTop: 8,
  },
  verifiedEmailContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  verifiedEmailText: {
    flex: 1,
    fontSize: 14,
    color: '#166534',
    fontWeight: '500',
  },
});