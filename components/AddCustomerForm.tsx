import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import React, { useState, useEffect } from 'react';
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
import { domain } from '@/lib/domain';
import { useAuth } from '@/contexts/AuthContext';
import { authenticatedFetch, isValidPhoneNumber } from '@/lib/api';

const { width, height } = Dimensions.get('window');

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

export default function AddCustomerForm() {
  const { user, isAuthenticated } = useAuth();
  
  // Form state
  const [customerName, setCustomerName] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [selectedProject, setSelectedProject] = useState('');
  const [selectedSection, setSelectedSection] = useState('');
  const [selectedFlat, setSelectedFlat] = useState('');
  const [price, setPrice] = useState('');
  const [discountPrice, setDiscountPrice] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  // Data state
  const [projects, setProjects] = useState<Project[]>([]);
  const [sections, setSections] = useState<Section[]>([]);
  const [flats, setFlats] = useState<Unit[]>([]);
  
  // Loading states
  const [loadingProjects, setLoadingProjects] = useState(true);
  const [loadingSections, setLoadingSections] = useState(false);
  const [loadingFlats, setLoadingFlats] = useState(false);

  // Get client ID from authenticated user
  const CLIENT_ID = user?.clientId || user?.id;

  // Redirect if not authenticated
  useEffect(() => {
    if (!isAuthenticated) {
      Alert.alert('Authentication Required', 'Please login to continue', [
        { text: 'OK', onPress: () => router.replace('/') }
      ]);
    }
  }, [isAuthenticated]);

  // Fetch projects on component mount
  useEffect(() => {
    if (CLIENT_ID) {
      console.log('Component mounted, fetching projects...');
      fetchProjects();
    }
  }, [CLIENT_ID]);

  // Debug: Monitor projects state changes
  useEffect(() => {
    console.log('Projects state updated:', projects.length, 'projects loaded');
  }, [projects]);

  // Fetch sections when project changes
  useEffect(() => {
    if (selectedProject) {
      // Clear dependent data first
      setSelectedSection('');
      setSelectedFlat('');
      setSections([]);
      setFlats([]);
      
      // Then fetch new sections
      fetchSections(selectedProject);
    }
  }, [selectedProject]);

  // Fetch flats when section changes
  useEffect(() => {
    if (selectedSection) {
      // Clear dependent data first
      setSelectedFlat('');
      setFlats([]);
      
      // Then fetch new flats
      fetchFlats(selectedSection);
    }
  }, [selectedSection]);

  const fetchProjects = async () => {
    try {
      setLoadingProjects(true);
      // Clear existing data first
      setProjects([]);
      setSelectedProject('');
      setSelectedSection('');
      setSelectedFlat('');
      setSections([]);
      setFlats([]);
      
      if (!CLIENT_ID) {
        Alert.alert('Error', 'Client ID not found. Please login again.');
        return;
      }
      
      console.log('Fetching projects for client ID:', CLIENT_ID);
      
      const response = await authenticatedFetch(`api/project?clientId=${CLIENT_ID}`, {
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
      console.log('API Response:', data);
      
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
        Alert.alert('No Projects', 'No projects found for this client.');
        setProjects([]);
      }
    } catch (error) {
      console.error('❌ Error fetching projects:', error);
      Alert.alert('Error', `Failed to load projects: ${error instanceof Error ? error.message : 'Unknown error'}`);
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
      Alert.alert('Error', 'Failed to load sections');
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
      
      const buildingResponse = await authenticatedFetch(`api/building?id=${buildingId}`);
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
      Alert.alert('Error', 'Failed to load flats');
      setFlats([]);
    } finally {
      setLoadingFlats(false);
    }
  };

  const handleAddCustomer = async () => {
    // Validation
    if (!customerName.trim()) {
      Alert.alert('Error', 'Please enter customer full name');
      return;
    }

    if (!phoneNumber.trim()) {
      Alert.alert('Error', 'Please enter phone number');
      return;
    }

    if (!isValidPhoneNumber(phoneNumber)) {
      Alert.alert('Error', 'Please enter a valid 10-digit phone number');
      return;
    }

    if (!selectedProject) {
      Alert.alert('Error', 'Please select a project');
      return;
    }

    if (!selectedSection) {
      Alert.alert('Error', 'Please select a project section');
      return;
    }

    if (!selectedFlat) {
      Alert.alert('Error', 'Please select a flat');
      return;
    }

    if (!price.trim()) {
      Alert.alert('Error', 'Please enter flat price');
      return;
    }

    if (isNaN(Number(price)) || Number(price) <= 0) {
      Alert.alert('Error', 'Please enter a valid price');
      return;
    }

    if (discountPrice.trim() && (isNaN(Number(discountPrice)) || Number(discountPrice) < 0)) {
      Alert.alert('Error', 'Please enter a valid discount price');
      return;
    }

    if (discountPrice.trim() && Number(discountPrice) >= Number(price)) {
      Alert.alert('Error', 'Discount price must be less than the original price');
      return;
    }

    setIsLoading(true);
    
    try {
      // Get selected data for display and API calls
      const project = projects.find(p => p._id === selectedProject);
      const section = sections.find(s => s._id === selectedSection);
      const flat = flats.find(f => f._id === selectedFlat);

      if (!flat) {
        throw new Error('Selected flat not found');
      }

      // Find the building and floor for this unit
      const selectedSectionObj = sections.find(s => s._id === selectedSection);
      const buildingId = selectedSectionObj?.sectionId || selectedSection;
      
      const buildingResponse = await authenticatedFetch(`api/building?id=${buildingId}`);
      const buildingData = await buildingResponse.json();
      
      if (!buildingData.success || !buildingData.data) {
        throw new Error('Building not found');
      }

      const building = buildingData.data;
      let targetFloor = null;
      let originalUnit = null;

      // Find the floor and original unit
      for (const floor of building.floors || []) {
        const unit = floor.units?.find((u: Unit) => u._id === selectedFlat);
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
      const updateResponse = await authenticatedFetch(
        `api/units?id=${selectedFlat}&buildingId=${buildingId}&floorId=${targetFloor._id}`,
        {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            ...originalUnit,
            status: 'Booked',
            customerInfo: {
              name: customerName.trim(),
              phone: phoneNumber.trim(),
              email: '', // Could be added to form later
            },
            pricing: {
              originalPrice: Number(price),
              discountPrice: discountPrice ? Number(discountPrice) : null,
              finalPrice: discountPrice ? Number(discountPrice) : Number(price),
            },
            bookingDate: new Date().toISOString(),
          }),
        }
      );

      const updateData = await updateResponse.json();

      if (!updateData.success) {
        throw new Error(updateData.message || 'Failed to book unit');
      }

      // Save customer record to the database
      const finalPrice = discountPrice
        ? Number(price) - Number(discountPrice)
        : Number(price);

      const customerPayload = {
        name: customerName.trim(),
        email: '',
        phoneNumber: phoneNumber.trim(),
        clientId: CLIENT_ID,
        projectId: selectedProject,
        sectionId: selectedSection,
        flatId: selectedFlat,
        flatNumber: originalUnit.unitNumber,
        projectName: project?.name || '',
        bookingDetails: {
          originalPrice: Number(price),
          discountAmount: discountPrice ? Number(discountPrice) : 0,
          finalPrice,
        },
        bookingDate: new Date().toISOString(),
      };

      const customerResponse = await authenticatedFetch('api/customer', {
        method: 'POST',
        body: JSON.stringify(customerPayload),
      });

      const customerData = await customerResponse.json();
      if (!customerResponse.ok || !customerData.success) {
        throw new Error(customerData.message || 'Customer booked but failed to save to database');
      }

      Alert.alert(
        'Customer Added Successfully!',
        `Customer: ${customerName}\nPhone: ${phoneNumber}\nProject: ${project?.name}\nSection: ${section?.name}\nFlat: ${originalUnit.unitNumber}\nPrice: ₹${price}${discountPrice ? `\nDiscount Price: ₹${discountPrice}` : ''}\n\nThe flat has been booked for this customer.`,
        [
          {
            text: 'Add Another',
            onPress: () => {
              // Reset form
              setCustomerName('');
              setPhoneNumber('');
              setSelectedProject('');
              setSelectedSection('');
              setSelectedFlat('');
              setPrice('');
              setDiscountPrice('');
              setSections([]);
              setFlats([]);
              // Refresh projects to get updated data
              fetchProjects();
            },
          },
          {
            text: 'Back to Dashboard',
            onPress: () => router.back(),
          },
        ]
      );
    } catch (error) {
      console.error('Error adding customer:', error);
      Alert.alert('Error', error instanceof Error ? error.message : 'Failed to add customer');
    } finally {
      setIsLoading(false);
    }
  };

  const handleBack = () => {
    router.back();
  };

  // Convert data to picker format
  const projectOptions = projects.map(project => ({
    label: project.name,
    value: project._id,
  }));

  const sectionOptions = sections.map(section => {
    console.log('🏗️ Creating section option:', section);
    return {
      label: `${section.name} (${section.type})`,
      value: section._id,
    };
  });

  const flatOptions = flats.map(flat => ({
    label: `${flat.unitNumber} (${flat.type} - ${flat.area} sq ft)`,
    value: flat._id,
  }));

  return (
    <LinearGradient
      colors={['#F8FAFC', '#F8FAFC']}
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
                <Ionicons name="person-add-outline" size={24} color="#1E3A5F" />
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
                <View style={[styles.pickerWrapper, loadingProjects && styles.pickerDisabled]}>
                  <Ionicons name="business-outline" size={20} color="#6B7280" style={styles.inputIcon} />
                  <RNPickerSelect
                    key={`project-picker-${projects.length}`} // Force re-render when projects change
                    onValueChange={(value) => {
                      console.log('Project selected:', value);
                      setSelectedProject(value);
                      setSelectedSection('');
                      setSelectedFlat('');
                    }}
                    items={projectOptions}
                    value={selectedProject}
                    disabled={loadingProjects}
                    placeholder={{
                      label: loadingProjects 
                        ? 'Loading projects...' 
                        : projectOptions.length === 0 
                        ? 'No projects available' 
                        : 'Choose a project...',
                      value: '',
                      color: '#9CA3AF',
                    }}
                    style={{
                      inputIOS: styles.pickerInput,
                      inputAndroid: styles.pickerInput,
                      placeholder: styles.pickerPlaceholder,
                    }}
                  />
                  {loadingProjects ? (
                    <View style={styles.loadingIndicator}>
                      <Text style={styles.loadingText}>Loading...</Text>
                    </View>
                  ) : (
                    <Ionicons name="chevron-down" size={20} color="#6B7280" style={styles.chevronIcon} />
                  )}
                </View>
              </View>

              {/* Project Section Selection */}
              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Select Project Section</Text>
                <View style={[styles.pickerWrapper, (!selectedProject || loadingSections) && styles.pickerDisabled]}>
                  <Ionicons name="layers-outline" size={20} color="#6B7280" style={styles.inputIcon} />
                  <RNPickerSelect
                    onValueChange={(value) => {
                      console.log('🎯 Section selected:', value);
                      setSelectedSection(value);
                      setSelectedFlat('');
                    }}
                    items={sectionOptions}
                    value={selectedSection}
                    disabled={!selectedProject || loadingSections}
                    placeholder={{
                      label: !selectedProject 
                        ? 'Select project first' 
                        : loadingSections 
                        ? 'Loading sections...' 
                        : sectionOptions.length === 0
                        ? 'No sections available'
                        : 'Choose a project section...',
                      value: '',
                      color: '#9CA3AF',
                    }}
                    style={{
                      inputIOS: styles.pickerInput,
                      inputAndroid: styles.pickerInput,
                      placeholder: styles.pickerPlaceholder,
                    }}
                  />
                  {loadingSections ? (
                    <View style={styles.loadingIndicator}>
                      <Text style={styles.loadingText}>Loading...</Text>
                    </View>
                  ) : (
                    <Ionicons name="chevron-down" size={20} color="#6B7280" style={styles.chevronIcon} />
                  )}
                </View>
              </View>

              {/* Flat Selection */}
              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Select Flat</Text>
                <View style={[styles.pickerWrapper, (!selectedSection || loadingFlats) && styles.pickerDisabled]}>
                  <Ionicons name="home-outline" size={20} color="#6B7280" style={styles.inputIcon} />
                  <RNPickerSelect
                    onValueChange={setSelectedFlat}
                    items={flatOptions}
                    value={selectedFlat}
                    disabled={!selectedSection || loadingFlats}
                    placeholder={{
                      label: !selectedSection 
                        ? 'Select project section first' 
                        : loadingFlats 
                        ? 'Loading flats...' 
                        : flatOptions.length === 0 
                        ? 'No available flats' 
                        : 'Choose a flat...',
                      value: '',
                      color: '#9CA3AF',
                    }}
                    style={{
                      inputIOS: styles.pickerInput,
                      inputAndroid: styles.pickerInput,
                      placeholder: styles.pickerPlaceholder,
                    }}
                  />
                  {loadingFlats ? (
                    <View style={styles.loadingIndicator}>
                      <Text style={styles.loadingText}>Loading...</Text>
                    </View>
                  ) : (
                    <Ionicons name="chevron-down" size={20} color="#6B7280" style={styles.chevronIcon} />
                  )}
                </View>
              </View>

              {/* Price */}
              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Flat Price</Text>
                <View style={styles.inputWrapper}>
                  <Ionicons name="pricetag-outline" size={20} color="#6B7280" style={styles.inputIcon} />
                  <TextInput
                    style={styles.textInput}
                    value={price}
                    onChangeText={setPrice}
                    placeholder="Enter flat price (₹)"
                    placeholderTextColor="#9CA3AF"
                    keyboardType="numeric"
                  />
                </View>
              </View>

              {/* Discount Price */}
              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Discount Price (Optional)</Text>
                <View style={styles.inputWrapper}>
                  <Ionicons name="pricetags-outline" size={20} color="#6B7280" style={styles.inputIcon} />
                  <TextInput
                    style={styles.textInput}
                    value={discountPrice}
                    onChangeText={setDiscountPrice}
                    placeholder="Enter discount price (₹)"
                    placeholderTextColor="#9CA3AF"
                    keyboardType="numeric"
                  />
                </View>
                <Text style={styles.helperText}>Leave empty if no discount applies</Text>
              </View>

              {/* Final Price Display */}
              {(price.trim() && !isNaN(Number(price)) && Number(price) > 0) && (
                <View style={styles.finalPriceContainer}>
                  <View style={styles.finalPriceHeader}>
                    <Ionicons name="calculator-outline" size={20} color="#16A34A" />
                    <Text style={styles.finalPriceTitle}>Price Summary</Text>
                  </View>
                  
                  <View style={styles.priceBreakdown}>
                    <View style={styles.priceRow}>
                      <Text style={styles.priceRowLabel}>Original Price:</Text>
                      <Text style={styles.originalPriceText}>₹{Number(price).toLocaleString('en-IN')}</Text>
                    </View>
                    
                    {discountPrice.trim() && !isNaN(Number(discountPrice)) && Number(discountPrice) > 0 && (
                      <>
                        <View style={styles.priceRow}>
                          <Text style={styles.priceRowLabel}>Discount Price:</Text>
                          <Text style={styles.discountPriceText}>₹{Number(discountPrice).toLocaleString('en-IN')}</Text>
                        </View>
                        
                        {Number(discountPrice) < Number(price) && (
                          <View style={styles.priceRow}>
                            <Text style={styles.priceRowLabel}>You Save:</Text>
                            <Text style={styles.savingsText}>
                              ₹{(Number(price) - Number(discountPrice)).toLocaleString('en-IN')}
                            </Text>
                          </View>
                        )}
                      </>
                    )}
                    
                    <View style={styles.finalPriceRow}>
                      <Text style={styles.finalPriceLabel}>Final Amount:</Text>
                      <Text style={styles.finalPriceAmount}>
                        ₹{(() => {
                          const originalPrice = Number(price);
                          const discountPriceNum = discountPrice.trim() && !isNaN(Number(discountPrice)) 
                            ? Number(discountPrice) 
                            : 0;
                          
                          if (discountPriceNum > 0 && discountPriceNum < originalPrice) {
                            return discountPriceNum.toLocaleString('en-IN');
                          }
                          return originalPrice.toLocaleString('en-IN');
                        })()}
                      </Text>
                    </View>
                  </View>
                </View>
              )}

              {/* Add Customer Button */}
              <TouchableOpacity 
                style={[styles.addButton, isLoading && styles.addButtonDisabled]} 
                onPress={handleAddCustomer}
                disabled={isLoading}
              >
                <LinearGradient
                  colors={isLoading ? ['#6B7280', '#4B5563'] : ['#1E3A5F', '#1E3A5F']}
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
    color: '#1E3A5F',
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
  pickerDisabled: {
    opacity: 0.6,
    backgroundColor: '#F9FAFB',
  },
  loadingIndicator: {
    marginLeft: 8,
  },
  loadingText: {
    fontSize: 12,
    color: '#6B7280',
    fontStyle: 'italic',
  },
  addButton: {
    marginTop: 32,
    marginBottom: 24,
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
  helperText: {
    fontSize: 12,
    color: '#6B7280',
    marginTop: 4,
    fontStyle: 'italic',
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
    color: '#16A34A',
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
    color: '#16A34A',
    fontWeight: '600',
  },
  savingsText: {
    fontSize: 14,
    color: '#DC2626',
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
    color: '#16A34A',
    fontWeight: 'bold',
  },
});