import { Ionicons, MaterialIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import React, { useState, useEffect } from 'react';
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

// Types for API responses
interface Project {
  _id: string;
  name: string;
  section?: Section[];
}

interface Section {
  _id: string;
  name: string;
  type: string;
  sectionId?: string; // This is the building ID
}

interface Building {
  _id: string;
  name: string;
  floors: Floor[];
}

interface Floor {
  _id: string;
  floorNumber: number;
  floorName?: string;
  units: Unit[];
}

interface Unit {
  _id: string;
  unitNumber: string;
  type: string;
  area: number;
  status: string;
}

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
  // This will be replaced with API data in the future
  // For now, keeping some sample data for display
];

export default function AdminDashboard() {
  // Client ID - In a real app, this would come from authentication/context
  const CLIENT_ID = "69600d70cd1b223a43790497"; // Using the provided client ID

  // Filter state
  const [selectedProject, setSelectedProject] = useState('');
  const [showAddModal, setShowAddModal] = useState(false);
  const [customers, setCustomers] = useState<Customer[]>(SAMPLE_CUSTOMERS);
  
  // API Data state
  const [projects, setProjects] = useState<Project[]>([]);
  const [sections, setSections] = useState<Section[]>([]);
  const [flats, setFlats] = useState<Unit[]>([]);
  
  // Loading states
  const [loadingProjects, setLoadingProjects] = useState(false);
  const [loadingSections, setLoadingSections] = useState(false);
  const [loadingFlats, setLoadingFlats] = useState(false);
  
  // Form state for new customer
  const [newCustomer, setNewCustomer] = useState({
    name: '',
    phone: '',
    email: '',
    project: '',
    section: '',
    flat: '',
    price: '',
    discountPrice: '',
  });
  
  // Email verification states
  const [emailVerified, setEmailVerified] = useState(false);
  const [otp, setOtp] = useState('');
  const [generatedOTP, setGeneratedOTP] = useState(0);
  const [showOtpInput, setShowOtpInput] = useState(false);
  const [sendingOtp, setSendingOtp] = useState(false);

  // Fetch projects when component mounts
  useEffect(() => {
    fetchProjects();
  }, []);

  // Fetch projects when modal opens (refresh data)
  useEffect(() => {
    if (showAddModal) {
      fetchProjects();
    }
  }, [showAddModal]);

  // Fetch sections when project changes
  useEffect(() => {
    if (newCustomer.project) {
      // Clear dependent data first
      setNewCustomer(prev => ({ ...prev, section: '', flat: '' }));
      setSections([]);
      setFlats([]);
      
      // Then fetch new sections
      fetchSections(newCustomer.project);
    }
  }, [newCustomer.project]);

  // Fetch flats when section changes
  useEffect(() => {
    if (newCustomer.section) {
      // Clear dependent data first
      setNewCustomer(prev => ({ ...prev, flat: '' }));
      setFlats([]);
      
      // Then fetch new flats
      fetchFlats(newCustomer.section);
    }
  }, [newCustomer.section]);

  const fetchProjects = async () => {
    try {
      setLoadingProjects(true);
      const response = await fetch(`${domain}api/project?clientId=${CLIENT_ID}`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json',
        },
      });
      
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      
      const data = await response.json();
      console.log('Projects API Response:', data);
      
      if (data.success && data.data?.projects && Array.isArray(data.data.projects)) {
        console.log('✅ Projects found:', data.data.projects.length);
        
        // Debug: Log each project's section data
        data.data.projects.forEach((project: any, index: number) => {
          console.log(`Project ${index + 1} (${project.name}):`, {
            id: project._id,
            name: project.name,
            section: project.section,
            sectionCount: project.section ? project.section.length : 0
          });
        });
        
        setProjects(data.data.projects);
      } else {
        console.log('⚠️ No projects found or invalid response structure');
        toast.error('No projects found for this client.');
        setProjects([]);
      }
    } catch (error) {
      console.error('Error fetching projects:', error);
      toast.error(`Failed to load projects: ${error instanceof Error ? error.message : 'Unknown error'}`);
      setProjects([]);
    } finally {
      setLoadingProjects(false);
    }
  };

  const fetchSections = async (projectId: string) => {
    try {
      setLoadingSections(true);
      console.log('🔍 Fetching sections for project:', projectId);
      
      // Find the selected project and get its sections
      const project = projects.find(p => p._id === projectId);
      console.log('📋 Found project:', project ? {
        id: project._id,
        name: project.name,
        section: project.section,
        sectionCount: project.section ? project.section.length : 0
      } : 'Not found');
      
      if (project && project.section && Array.isArray(project.section)) {
        console.log('✅ Setting sections:', project.section);
        setSections(project.section);
        console.log('📊 Sections state updated, count:', project.section.length);
      } else {
        console.log('⚠️ No sections found in project');
        setSections([]);
      }
    } catch (error) {
      console.error('Error fetching sections:', error);
      toast.error('Failed to load sections');
    } finally {
      setLoadingSections(false);
    }
  };

  const fetchFlats = async (sectionId: string) => {
    try {
      setLoadingFlats(true);
      console.log('🏢 Fetching flats for section:', sectionId);
      
      // Find the section to get the correct sectionId for the building API
      const selectedSection = sections.find(s => s._id === sectionId);
      console.log('📋 Selected section:', selectedSection);
      
      if (!selectedSection) {
        console.log('❌ Section not found');
        setFlats([]);
        return;
      }
      
      // Use sectionId (which is the building ID) to fetch building data
      const buildingId = selectedSection.sectionId || selectedSection._id;
      console.log('🔍 Using building ID:', buildingId);
      
      const buildingResponse = await fetch(`${domain}api/building?id=${buildingId}`);
      const buildingData = await buildingResponse.json();
      
      console.log('🏢 Building API response:', buildingData);
      
      if (buildingData.success && buildingData.data) {
        const building = buildingData.data;
        const allUnits: Unit[] = [];
        
        // Extract all units from all floors
        if (building.floors && Array.isArray(building.floors)) {
          building.floors.forEach((floor: Floor) => {
            if (floor.units && Array.isArray(floor.units)) {
              floor.units.forEach((unit: Unit) => {
                // Only include available units
                if (unit.status === 'Available') {
                  allUnits.push({
                    ...unit,
                    // Add building and floor info to unit for better display
                    unitNumber: `${building.name} - Floor ${floor.floorNumber} - ${unit.unitNumber}`,
                  });
                }
              });
            }
          });
        }
        
        console.log('✅ Found available units:', allUnits.length);
        setFlats(allUnits);
      } else {
        console.log('⚠️ No building data found');
        setFlats([]);
      }
    } catch (error) {
      console.error('Error fetching flats:', error);
      toast.error('Failed to load flats');
      setFlats([]);
    } finally {
      setLoadingFlats(false);
    }
  };
  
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

  const handleSaveCustomer = async () => {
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
    if (!newCustomer.section) {
      toast.error('Please select a project section');
      return;
    }
    if (!newCustomer.flat) {
      toast.error('Please select a flat');
      return;
    }
    if (!newCustomer.price.trim()) {
      toast.error('Please enter flat price');
      return;
    }
    if (isNaN(Number(newCustomer.price)) || Number(newCustomer.price) <= 0) {
      toast.error('Please enter a valid price');
      return;
    }
    if (newCustomer.discountPrice.trim() && (isNaN(Number(newCustomer.discountPrice)) || Number(newCustomer.discountPrice) < 0)) {
      toast.error('Please enter a valid discount price');
      return;
    }
    if (newCustomer.discountPrice.trim() && Number(newCustomer.discountPrice) >= Number(newCustomer.price)) {
      toast.error('Discount price must be less than the original price');
      return;
    }

    try {
      // Get selected data for display and API calls
      const project = projects.find(p => p._id === newCustomer.project);
      const section = sections.find(s => s._id === newCustomer.section);
      const flat = flats.find(f => f._id === newCustomer.flat);

      if (!flat) {
        throw new Error('Selected flat not found');
      }

      // Find the building and floor for this unit
      const selectedSection = sections.find(s => s._id === newCustomer.section);
      const buildingId = selectedSection?.sectionId || newCustomer.section;
      
      const buildingResponse = await fetch(`${domain}api/building?id=${buildingId}`);
      const buildingData = await buildingResponse.json();
      
      if (!buildingData.success || !buildingData.data) {
        throw new Error('Building not found');
      }

      const building = buildingData.data;
      let targetFloor = null;
      let originalUnit = null;

      // Find the floor and original unit
      for (const floor of building.floors || []) {
        const unit = floor.units?.find((u: Unit) => u._id === newCustomer.flat);
        if (unit) {
          targetFloor = floor;
          originalUnit = unit;
          break;
        }
      }

      if (!targetFloor || !originalUnit) {
        throw new Error('Unit not found in building');
      }

      // Update the unit with customer information
      const updateResponse = await fetch(
        `${domain}api/units?id=${newCustomer.flat}&buildingId=${buildingId}&floorId=${targetFloor._id}`,
        {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            ...originalUnit,
            status: 'Booked',
            customerInfo: {
              name: newCustomer.name.trim(),
              phone: newCustomer.phone.trim(),
              email: newCustomer.email.trim(),
            },
            pricing: {
              originalPrice: Number(newCustomer.price),
              discountPrice: newCustomer.discountPrice ? Number(newCustomer.discountPrice) : null,
              finalPrice: newCustomer.discountPrice ? Number(newCustomer.discountPrice) : Number(newCustomer.price),
            },
            bookingDate: new Date().toISOString(),
          }),
        }
      );

      const updateData = await updateResponse.json();

      if (!updateData.success) {
        throw new Error(updateData.message || 'Failed to book unit');
      }

      // Create new customer object for local display
      const customer: Customer = {
        id: customers.length + 1,
        name: newCustomer.name,
        phone: newCustomer.phone,
        email: newCustomer.email,
        project: project?.name || '',
        flat: originalUnit.unitNumber,
        projectValue: newCustomer.project,
        addedDate: new Date().toISOString().split('T')[0]
      };

      // Add to customers list
      setCustomers([customer, ...customers]);
      
      // Reset form and close modal
      setNewCustomer({ name: '', phone: '', email: '', project: '', section: '', flat: '', price: '', discountPrice: '' });
      setEmailVerified(false);
      setOtp('');
      setShowOtpInput(false);
      setGeneratedOTP(0);
      setShowAddModal(false);
      
      toast.success(`Customer added successfully! Unit ${originalUnit.unitNumber} has been booked.`);
    } catch (error) {
      console.error('Error adding customer:', error);
      toast.error(error instanceof Error ? error.message : 'Failed to add customer');
    }
  };

  const handleCloseModal = () => {
    setNewCustomer({ name: '', phone: '', email: '', project: '', section: '', flat: '', price: '', discountPrice: '' });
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
              items={projects.map(project => ({
                label: project.name,
                value: project._id,
              }))}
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
              <Text style={styles.countFilter}> in {projects.find(p => p._id === selectedProject)?.name}</Text>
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
              <View style={[styles.modalPickerWrapper, loadingProjects && styles.pickerDisabled]}>
                <RNPickerSelect
                  onValueChange={(value) => setNewCustomer({...newCustomer, project: value, section: '', flat: ''})}
                  items={projects.map(project => ({
                    label: project.name,
                    value: project._id,
                  }))}
                  value={newCustomer.project}
                  disabled={loadingProjects}
                  placeholder={{
                    label: loadingProjects 
                      ? 'Loading projects...' 
                      : projects.length === 0 
                      ? 'No projects available' 
                      : 'Choose a project...',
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
              {loadingProjects && (
                <Text style={styles.helperText}>Loading projects...</Text>
              )}
            </View>

            {/* Project Section Selection */}
            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Select Project Section *</Text>
              <View style={[styles.modalPickerWrapper, (!newCustomer.project || loadingSections) && styles.pickerDisabled]}>
                <RNPickerSelect
                  onValueChange={(value) => {
                    console.log('🎯 Section selected:', value);
                    setNewCustomer({...newCustomer, section: value, flat: ''});
                  }}
                  items={sections.map(section => {
                    console.log('🏗️ Rendering section option:', section);
                    return {
                      label: `${section.name} (${section.type})`,
                      value: section._id,
                    };
                  })}
                  value={newCustomer.section}
                  disabled={!newCustomer.project || loadingSections}
                  placeholder={{
                    label: !newCustomer.project 
                      ? 'Select project first' 
                      : loadingSections 
                      ? 'Loading sections...' 
                      : sections.length === 0
                      ? 'No sections available'
                      : 'Choose a project section...',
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
              {loadingSections && (
                <Text style={styles.helperText}>Loading sections...</Text>
              )}
            </View>

            {/* Flat Selection */}
            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Select Flat *</Text>
              <View style={[styles.modalPickerWrapper, (!newCustomer.section || loadingFlats) && styles.pickerDisabled]}>
                <RNPickerSelect
                  onValueChange={(value) => setNewCustomer({...newCustomer, flat: value})}
                  items={flats.map(flat => ({
                    label: `${flat.unitNumber} (${flat.type} - ${flat.area} sq ft)`,
                    value: flat._id,
                  }))}
                  value={newCustomer.flat}
                  disabled={!newCustomer.section || loadingFlats}
                  placeholder={{
                    label: !newCustomer.section 
                      ? 'Select project section first' 
                      : loadingFlats 
                      ? 'Loading flats...' 
                      : flats.length === 0 
                      ? 'No available flats' 
                      : 'Choose a flat...',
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
              {!newCustomer.section && (
                <Text style={styles.helperText}>Please select a project section first</Text>
              )}
              {loadingFlats && (
                <Text style={styles.helperText}>Loading flats...</Text>
              )}
            </View>

            {/* Price */}
            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Flat Price *</Text>
              <TextInput
                style={styles.textInput}
                value={newCustomer.price}
                onChangeText={(text) => setNewCustomer({...newCustomer, price: text})}
                placeholder="Enter flat price (₹)"
                placeholderTextColor="#9CA3AF"
                keyboardType="numeric"
              />
            </View>

            {/* Discount Price */}
            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Discount Price (Optional)</Text>
              <TextInput
                style={styles.textInput}
                value={newCustomer.discountPrice}
                onChangeText={(text) => setNewCustomer({...newCustomer, discountPrice: text})}
                placeholder="Enter discount price (₹)"
                placeholderTextColor="#9CA3AF"
                keyboardType="numeric"
              />
              <Text style={styles.helperText}>Leave empty if no discount applies</Text>
            </View>

            {/* Final Price Display */}
            {(newCustomer.price.trim() && !isNaN(Number(newCustomer.price)) && Number(newCustomer.price) > 0) && (
              <View style={styles.finalPriceContainer}>
                <View style={styles.finalPriceHeader}>
                  <Ionicons name="calculator-outline" size={20} color="#10B981" />
                  <Text style={styles.finalPriceTitle}>Price Summary</Text>
                </View>
                
                <View style={styles.priceBreakdown}>
                  <View style={styles.priceRow}>
                    <Text style={styles.priceRowLabel}>Original Price:</Text>
                    <Text style={styles.originalPriceText}>₹{Number(newCustomer.price).toLocaleString('en-IN')}</Text>
                  </View>
                  
                  {newCustomer.discountPrice.trim() && !isNaN(Number(newCustomer.discountPrice)) && Number(newCustomer.discountPrice) > 0 && (
                    <>
                      <View style={styles.priceRow}>
                        <Text style={styles.priceRowLabel}>Discount Price:</Text>
                        <Text style={styles.discountPriceText}>₹{Number(newCustomer.discountPrice).toLocaleString('en-IN')}</Text>
                      </View>
                      
                      {Number(newCustomer.discountPrice) < Number(newCustomer.price) && (
                        <View style={styles.priceRow}>
                          <Text style={styles.priceRowLabel}>You Save:</Text>
                          <Text style={styles.savingsText}>
                            ₹{(Number(newCustomer.price) - Number(newCustomer.discountPrice)).toLocaleString('en-IN')}
                          </Text>
                        </View>
                      )}
                    </>
                  )}
                  
                  <View style={styles.finalPriceRow}>
                    <Text style={styles.finalPriceLabel}>Final Amount:</Text>
                    <Text style={styles.finalPriceAmount}>
                      ₹{(() => {
                        const originalPrice = Number(newCustomer.price);
                        const discountPrice = newCustomer.discountPrice.trim() && !isNaN(Number(newCustomer.discountPrice)) 
                          ? Number(newCustomer.discountPrice) 
                          : 0;
                        
                        if (discountPrice > 0 && discountPrice < originalPrice) {
                          return discountPrice.toLocaleString('en-IN');
                        }
                        return originalPrice.toLocaleString('en-IN');
                      })()}
                    </Text>
                  </View>
                </View>
              </View>
            )}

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
    paddingTop: 8,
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
  pickerDisabled: {
    opacity: 0.6,
    backgroundColor: '#F9FAFB',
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
  // Final Price Display Styles
  finalPriceContainer: {
    backgroundColor: '#F0FDF4',
    borderWidth: 2,
    borderColor: '#BBF7D0',
    borderRadius: 16,
    padding: 16,
    marginBottom: 20,
  },
  finalPriceHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 12,
  },
  finalPriceTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#10B981',
  },
  priceBreakdown: {
    gap: 8,
  },
  priceRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  priceRowLabel: {
    fontSize: 14,
    color: '#6B7280',
    fontWeight: '500',
  },
  originalPriceText: {
    fontSize: 14,
    color: '#6B7280',
    textDecorationLine: 'line-through',
  },
  discountPriceText: {
    fontSize: 14,
    color: '#10B981',
    fontWeight: '600',
  },
  savingsText: {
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
    borderTopColor: '#BBF7D0',
  },
  finalPriceLabel: {
    fontSize: 16,
    color: '#1F2937',
    fontWeight: 'bold',
  },
  finalPriceAmount: {
    fontSize: 18,
    color: '#10B981',
    fontWeight: 'bold',
  },
});