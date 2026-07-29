import { Ionicons, MaterialIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import React, { useState, useEffect, useRef } from 'react';
import {
    ActivityIndicator,
    Alert,
    FlatList,
    Modal,
    RefreshControl,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View
} from 'react-native';
import RNPickerSelect from 'react-native-picker-select';
import { SafeAreaView } from 'react-native-safe-area-context';

// ─── Custom inline dropdown (replaces RNPickerSelect inside Modals) ───────────
// RNPickerSelect opens a native dialog that conflicts with React Native Modal.
// This accordion-style dropdown expands inline so there is no second dialog.
interface DropdownItem { label: string; value: string; }
interface DropdownSelectProps {
  items: DropdownItem[];
  value: string;
  placeholder: string;
  onValueChange: (value: string) => void;
  disabled?: boolean;
  loading?: boolean;
}
function DropdownSelect({ items, value, placeholder, onValueChange, disabled, loading }: DropdownSelectProps) {
  const [open, setOpen] = useState(false);
  const selectedLabel = items.find(i => i.value === value)?.label;

  return (
    <View>
      <TouchableOpacity
        activeOpacity={0.7}
        onPress={() => { if (!disabled && !loading) setOpen(o => !o); }}
        style={[dropdownStyles.button, disabled && dropdownStyles.buttonDisabled]}
      >
        <Text style={[dropdownStyles.buttonText, !selectedLabel && dropdownStyles.placeholder]}>
          {loading ? 'Loading…' : selectedLabel || placeholder}
        </Text>
        {loading
          ? <ActivityIndicator size="small" color="#9CA3AF" />
          : <Ionicons name={open ? 'chevron-up' : 'chevron-down'} size={18} color="#6B7280" />
        }
      </TouchableOpacity>

      {open && !disabled && !loading && (
        <View style={dropdownStyles.list}>
          {items.length === 0 ? (
            <Text style={dropdownStyles.emptyText}>No options available</Text>
          ) : (
            items.map(item => (
              <TouchableOpacity
                key={item.value}
                style={[dropdownStyles.item, item.value === value && dropdownStyles.itemSelected]}
                onPress={() => { onValueChange(item.value); setOpen(false); }}
              >
                <Text style={[dropdownStyles.itemText, item.value === value && dropdownStyles.itemTextSelected]}>
                  {item.label}
                </Text>
                {item.value === value && <Ionicons name="checkmark" size={16} color="#1E3A5F" />}
              </TouchableOpacity>
            ))
          )}
        </View>
      )}
    </View>
  );
}

const dropdownStyles = StyleSheet.create({
  button: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    backgroundColor: 'white', borderWidth: 1, borderColor: '#E5E7EB',
    borderRadius: 12, paddingHorizontal: 16, paddingVertical: 14,
  },
  buttonDisabled: { backgroundColor: '#F9FAFB', opacity: 0.6 },
  buttonText: { fontSize: 16, color: '#1F2937', flex: 1 },
  placeholder: { color: '#9CA3AF' },
  list: {
    backgroundColor: 'white', borderWidth: 1, borderColor: '#E5E7EB',
    borderRadius: 12, marginTop: 4, maxHeight: 220,
    shadowColor: '#000', shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.12, shadowRadius: 8, elevation: 6,
    overflow: 'hidden',
  },
  item: { paddingHorizontal: 16, paddingVertical: 14, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderBottomWidth: 1, borderBottomColor: '#F3F4F6' },
  itemSelected: { backgroundColor: 'rgba(236, 72, 153, 0.06)' },
  itemText: { fontSize: 15, color: '#1F2937', flex: 1 },
  itemTextSelected: { color: '#1E3A5F', fontWeight: '600' },
  emptyText: { padding: 16, color: '#9CA3AF', textAlign: 'center', fontSize: 14 },
});
import { toast } from 'sonner-native';
import { generateOTP } from '../lib/functions';
import { authenticatedFetch } from '../lib/api';
import { useAuth } from '../contexts/AuthContext';

// ─── Types ────────────────────────────────────────────────────────────────────

interface Project {
  _id: string;
  name: string;
  address?: string;
  description?: string;
  section?: Section[];
  isCompleted?: boolean;
}

interface Section {
  _id: string;
  name: string;
  type: string;
  sectionId?: string;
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

interface Customer {
  id: string | number;
  name: string;
  phone: string;
  email: string;
  project: string;
  flat: string;
  projectValue: string;
  addedDate: string;
  // Registration / linking info
  isRegistered: boolean;       // true if a Customer account (login) exists
  customerId?: string;
  buildingId?: string;
  unitId?: string;
  unitNumber?: string;         // raw unit number (e.g. "101")
  sectionName?: string;
  originalPrice?: number;
  discountPrice?: number | null;
}

interface OTPResponse {
  success?: boolean;
  message?: string;
  [key: string]: any;
}

interface ContactNumber {
  _id: string;
  projectId: string;
  projectName?: string;
  name: string;
  phoneNumber: string;
}

// ─── Tab type ─────────────────────────────────────────────────────────────────
type ActiveTab = 'projects' | 'customers';

// ─── Main Component ───────────────────────────────────────────────────────────

export default function AdminDashboard() {
  const { user, clientId, logout } = useAuth();

  // Tab state
  const [activeTab, setActiveTab] = useState<ActiveTab>('projects');

  // ── Projects state ──────────────────────────────────────────────────────────
  const [projects, setProjects] = useState<Project[]>([]);
  const [loadingProjects, setLoadingProjects] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [showCompletedProjects, setShowCompletedProjects] = useState(false);
  const isLoadingRef = useRef(false);

  // ── Customers state ─────────────────────────────────────────────────────────
  const [selectedProject, setSelectedProject] = useState('');
  const [showAddModal, setShowAddModal] = useState(false);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [loadingCustomers, setLoadingCustomers] = useState(false);
  // Separate lightweight project list just for modal dropdowns
  const [dropdownProjects, setDropdownProjects] = useState<Project[]>([]);
  const [loadingDropdownProjects, setLoadingDropdownProjects] = useState(false);
  const [sections, setSections] = useState<Section[]>([]);
  const [flats, setFlats] = useState<Unit[]>([]);
  const [loadingSections, setLoadingSections] = useState(false);
  const [loadingFlats, setLoadingFlats] = useState(false);
  // Resolved building ID from fetchFlats — used in assign-property
  const [resolvedBuildingId, setResolvedBuildingId] = useState<string>('');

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

  const [emailVerified, setEmailVerified] = useState(false);
  const [otp, setOtp] = useState('');
  const [generatedOTP, setGeneratedOTP] = useState(0);
  const [showOtpInput, setShowOtpInput] = useState(false);
  const [sendingOtp, setSendingOtp] = useState(false);

  // ── Register-existing-owner-as-customer state ────────────────────────────────
  const [registerTarget, setRegisterTarget] = useState<Customer | null>(null);
  const [regName, setRegName] = useState('');
  const [regPhone, setRegPhone] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regOtp, setRegOtp] = useState('');
  const [regGeneratedOTP, setRegGeneratedOTP] = useState(0);
  const [regEmailVerified, setRegEmailVerified] = useState(false);
  const [regShowOtp, setRegShowOtp] = useState(false);
  const [regSending, setRegSending] = useState(false);
  const [regLoading, setRegLoading] = useState(false);

  // ── Payment management state ─────────────────────────────────────────────────
  const [paymentTarget, setPaymentTarget] = useState<Customer | null>(null);
  const [paymentSchedule, setPaymentSchedule] = useState<any>(null);
  const [loadingPayment, setLoadingPayment] = useState(false);
  const [paymentError, setPaymentError] = useState<string | null>(null);
  // Stage payment form (a single stage being recorded)
  const [activeStage, setActiveStage] = useState<any>(null);
  const [payAmount, setPayAmount] = useState('');
  const [payMode, setPayMode] = useState('');
  const [payTxnId, setPayTxnId] = useState('');
  const [payReceipt, setPayReceipt] = useState('');
  const [payRemarks, setPayRemarks] = useState('');
  const [savingPayment, setSavingPayment] = useState(false);

  // ── Assign-flat-to-existing-customer state ───────────────────────────────────
  const [assignTarget, setAssignTarget] = useState<Customer | null>(null);
  const [assignForm, setAssignForm] = useState({
    project: '',
    section: '',
    flat: '',
    price: '',
    discountPrice: '',
  });
  const [assignSaving, setAssignSaving] = useState(false);

  // ── Contact numbers state ─────────────────────────────────────────────────────
  // Modal is opened per-project from the "Add Number" button on a project card
  const [numbersTarget, setNumbersTarget] = useState<Project | null>(null);
  const [contactNumbers, setContactNumbers] = useState<ContactNumber[]>([]);
  const [loadingNumbers, setLoadingNumbers] = useState(false);
  const [newNumberName, setNewNumberName] = useState('');
  const [newNumberPhone, setNewNumberPhone] = useState('');
  const [savingNumber, setSavingNumber] = useState(false);
  // When set, the form above edits this number instead of adding a new one
  const [editingNumber, setEditingNumber] = useState<ContactNumber | null>(null);

  // ── Fetch projects (Xsite data flow) ────────────────────────────────────────

  const fetchProjects = async (showLoader = true) => {
    if (isLoadingRef.current) return;
    if (!clientId) {
      console.log('⚠️ No clientId — skipping project fetch');
      return;
    }

    try {
      isLoadingRef.current = true;
      if (showLoader) setLoadingProjects(true);

      // Use authenticatedFetch (no timeout) — same as the original dashboard
      const response = await authenticatedFetch(`api/project?clientId=${clientId}`);
      if (!response.ok) throw new Error(`HTTP error: ${response.status}`);
      const data = await response.json();

      if (data.success && data.data && Array.isArray(data.data)) {
        // Fetch completion status for each project
        const projectsWithCompletion = await Promise.all(
          data.data.map(async (project: Project) => {
            try {
              if (project._id) {
                const completionRes = await authenticatedFetch(
                  `api/completion?updateType=project&id=${project._id}`
                );
                const completionData = await completionRes.json();
                if (completionData.success && completionData.data) {
                  return { ...project, isCompleted: Boolean(completionData.data.isCompleted) };
                }
              }
            } catch {
              // completion endpoint not available — default false
            }
            return { ...project, isCompleted: false };
          })
        );

        console.log(`✅ Loaded ${projectsWithCompletion.length} projects`);
        setProjects(projectsWithCompletion);
      } else {
        setProjects([]);
      }
    } catch (error) {
      console.error('Error fetching projects:', error);
      toast.error('Failed to load projects');
      setProjects([]);
    } finally {
      isLoadingRef.current = false;
      setLoadingProjects(false);
    }
  };

  // Lightweight fetch — only names + sections, no completion status, no guards.
  // Uses authenticatedFetch (no timeout) to match the original working behaviour.
  const fetchDropdownProjects = async () => {
    if (!clientId) return;
    try {
      setLoadingDropdownProjects(true);
      const response = await authenticatedFetch(`api/project?clientId=${clientId}`);
      if (!response.ok) throw new Error(`HTTP error: ${response.status}`);
      const data = await response.json();
      if (data.success && data.data && Array.isArray(data.data)) {
        setDropdownProjects(data.data);
      } else {
        setDropdownProjects([]);
      }
    } catch (error) {
      console.error('Error fetching dropdown projects:', error);
      toast.error('Failed to load projects');
      setDropdownProjects([]);
    } finally {
      setLoadingDropdownProjects(false);
    }
  };

  const onRefresh = async () => {
    if (refreshing || isLoadingRef.current) return;
    setRefreshing(true);
    await fetchProjects(false);
    await fetchContactNumbers();
    setRefreshing(false);
  };

  // Toggle project completion (mirrors Xsite ProjectCard behaviour)
  const handleToggleCompletion = async (project: Project) => {
    const newStatus = !project.isCompleted;
    try {
      const response = await authenticatedFetch(`api/completion`, {
        method: 'PATCH',
        body: JSON.stringify({ updateType: 'project', id: project._id, isCompleted: newStatus }),
      });

      if (!response.ok) throw new Error(`HTTP error: ${response.status}`);

      setProjects(prev =>
        prev.map(p => (p._id === project._id ? { ...p, isCompleted: newStatus } : p))
      );

      toast.success(newStatus ? 'Project marked as completed' : 'Project marked as ongoing');
    } catch (error) {
      console.error('Error toggling completion:', error);
      toast.error('Failed to update project status');
    }
  };

  useEffect(() => {
    if (clientId) {
      fetchProjects();
      fetchCustomersFromDB();
      fetchContactNumbers();
    }
  }, [clientId]);

  // ── Fetch customers from booked units' customerInfo ──────────────────────────
  // Reads the SAME source the super-admin panel shows: each unit's customerInfo
  // embedded in the Building document. This is reliable even when no separate
  // Booking document exists for older bookings.
  const fetchCustomersFromDB = async () => {
    if (!clientId) return;
    try {
      setLoadingCustomers(true);

      // 1. Get all projects (each carries its sections/buildings)
      const projRes = await authenticatedFetch(`api/project?clientId=${clientId}`);
      const projData = await projRes.json();
      const projectList: any[] =
        projData?.success && Array.isArray(projData.data) ? projData.data : [];

      const collected: Customer[] = [];

      // 2. For each project → each section (building) → fetch building → booked units
      for (const project of projectList) {
        const sectionsArr = Array.isArray(project.section) ? project.section : [];

        for (const section of sectionsArr) {
          const buildingId = section.sectionId || section._id;
          if (!buildingId) continue;

          try {
            const bRes = await authenticatedFetch(`api/building?id=${buildingId}`);
            const bData = await bRes.json();
            if (!bData?.success || !bData.data) continue;

            const building = bData.data;
            for (const floor of building.floors || []) {
              for (const unit of floor.units || []) {
                const info = unit.customerInfo;
                const isBooked = unit.status === 'Booked' || unit.sold === true;

                // Only include booked units that actually carry customer info
                if (isBooked && info && info.name) {
                  collected.push({
                    id: unit._id || `${buildingId}-${unit.unitNumber}`,
                    name: info.name,
                    phone: info.phone || '',
                    email: info.email || '',
                    project: project.name || '',
                    flat: `${building.name} - Floor ${floor.floorNumber} - ${unit.unitNumber}`,
                    projectValue: project._id || '',
                    addedDate: unit.bookingDate
                      ? new Date(unit.bookingDate).toISOString().split('T')[0]
                      : new Date().toISOString().split('T')[0],
                    // Registered = a Customer account is linked to this unit
                    isRegistered: !!info.customerId,
                    customerId: info.customerId,
                    buildingId,
                    unitId: unit._id,
                    unitNumber: unit.unitNumber,
                    sectionName: section.name || building.name,
                    originalPrice: info.originalPrice,
                    discountPrice: info.discountPrice ?? null,
                  });
                }
              }
            }
          } catch (e) {
            console.warn(`Skipping section/building ${buildingId}:`, e);
            continue;
          }
        }
      }

      console.log(`✅ Loaded ${collected.length} booked customers`);
      setCustomers(collected);
    } catch (err) {
      console.error('Failed to fetch customers:', err);
    } finally {
      setLoadingCustomers(false);
    }
  };

  // ── Contact numbers (shown to customers as tap-to-call support numbers) ──────

  const fetchContactNumbers = async () => {
    if (!clientId) return;
    try {
      setLoadingNumbers(true);
      const response = await authenticatedFetch(`api/contact-number?clientId=${clientId}`);
      const data = await response.json();
      setContactNumbers(Array.isArray(data?.data) ? data.data : []);
    } catch (error) {
      console.error('Error fetching contact numbers:', error);
      toast.error('Failed to load contact numbers');
    } finally {
      setLoadingNumbers(false);
    }
  };

  const handleSaveNumber = async () => {
    const name = newNumberName.trim();
    const phone = newNumberPhone.trim();
    if (!numbersTarget) return;
    if (!name) { toast.error('Please enter a name'); return; }
    if (!/^[0-9]{10}$/.test(phone)) { toast.error('Please enter a valid 10-digit phone number'); return; }

    const isEditing = !!editingNumber;
    try {
      setSavingNumber(true);
      const response = await authenticatedFetch(`api/contact-number`, {
        method: isEditing ? 'PUT' : 'POST',
        body: JSON.stringify(
          isEditing
            ? { id: editingNumber._id, name, phoneNumber: phone }
            : {
                clientId,
                projectId: numbersTarget._id,
                projectName: numbersTarget.name,
                name,
                phoneNumber: phone,
              }
        ),
      });
      const data = await response.json();
      if (!response.ok || !data?.success) {
        toast.error(data?.message || (isEditing ? 'Failed to update number' : 'Failed to add number'));
        return;
      }
      setNewNumberName('');
      setNewNumberPhone('');
      setEditingNumber(null);
      toast.success(isEditing ? 'Contact number updated' : 'Contact number added');
      fetchContactNumbers();
    } catch (error) {
      console.error('Error saving contact number:', error);
      toast.error(isEditing ? 'Failed to update number' : 'Failed to add number');
    } finally {
      setSavingNumber(false);
    }
  };

  const handleEditNumber = (number: ContactNumber) => {
    setEditingNumber(number);
    setNewNumberName(number.name);
    setNewNumberPhone(number.phoneNumber);
  };

  const handleCancelEditNumber = () => {
    setEditingNumber(null);
    setNewNumberName('');
    setNewNumberPhone('');
  };

  const handleDeleteNumber = (number: ContactNumber) => {
    Alert.alert('Delete Number', `Remove "${number.name}" (${number.phoneNumber})?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            const response = await authenticatedFetch(`api/contact-number?id=${number._id}`, { method: 'DELETE' });
            const data = await response.json();
            if (!response.ok || !data?.success) {
              toast.error(data?.message || 'Failed to delete number');
              return;
            }
            setContactNumbers(prev => prev.filter(n => n._id !== number._id));
            if (editingNumber?._id === number._id) handleCancelEditNumber();
            toast.success('Contact number deleted');
          } catch (error) {
            console.error('Error deleting contact number:', error);
            toast.error('Failed to delete number');
          }
        },
      },
    ]);
  };

  const closeNumbersModal = () => {
    setNumbersTarget(null);
    setNewNumberName('');
    setNewNumberPhone('');
    setEditingNumber(null);
  };

  // ── Sections / Flats for Add Customer modal ──────────────────────────────────

  // Only fetch when modal opens (not when it closes)
  useEffect(() => {
    if (showAddModal) fetchDropdownProjects();
  }, [showAddModal]);

  useEffect(() => {
    if (newCustomer.project) {
      setNewCustomer(prev => ({ ...prev, section: '', flat: '' }));
      setSections([]);
      setFlats([]);
      fetchSections(newCustomer.project);
    }
  }, [newCustomer.project]);

  useEffect(() => {
    if (newCustomer.section) {
      setNewCustomer(prev => ({ ...prev, flat: '' }));
      setFlats([]);
      setResolvedBuildingId(''); // Reset until fetchFlats resolves it
      fetchFlats(newCustomer.section);
    }
  }, [newCustomer.section]);

  // ── Assign flat to an existing (registered) customer ─────────────────────────
  // Reuses the same sections/flats state as the Add Customer modal — the two
  // modals are never open at the same time.

  const openAssignModal = (customer: Customer) => {
    setAssignForm({ project: '', section: '', flat: '', price: '', discountPrice: '' });
    setSections([]);
    setFlats([]);
    setResolvedBuildingId('');
    setAssignTarget(customer);
    fetchDropdownProjects();
  };

  const closeAssignModal = () => setAssignTarget(null);

  useEffect(() => {
    if (assignTarget && assignForm.project) {
      setAssignForm(prev => ({ ...prev, section: '', flat: '' }));
      setSections([]);
      setFlats([]);
      fetchSections(assignForm.project);
    }
  }, [assignForm.project]);

  useEffect(() => {
    if (assignTarget && assignForm.section) {
      setAssignForm(prev => ({ ...prev, flat: '' }));
      setFlats([]);
      setResolvedBuildingId('');
      fetchFlats(assignForm.section);
    }
  }, [assignForm.section]);

  const handleAssignFlat = async () => {
    if (!assignTarget?.customerId) { toast.error('This customer has no linked account'); return; }
    if (!assignForm.project) { toast.error('Please select a project'); return; }
    if (!assignForm.section) { toast.error('Please select a project section'); return; }
    if (!assignForm.flat) { toast.error('Please select a flat'); return; }
    if (!assignForm.price.trim() || isNaN(Number(assignForm.price)) || Number(assignForm.price) <= 0) { toast.error('Please enter a valid price'); return; }
    if (assignForm.discountPrice.trim() && (isNaN(Number(assignForm.discountPrice)) || Number(assignForm.discountPrice) <= 0)) { toast.error('Please enter a valid discount amount'); return; }
    if (assignForm.discountPrice.trim() && Number(assignForm.discountPrice) >= Number(assignForm.price)) { toast.error('Discount amount must be less than the original price'); return; }

    const project = dropdownProjects.find(p => p._id === assignForm.project);
    const selectedSection = sections.find(s => s._id === assignForm.section);
    const selectedFlat = flats.find(f => f._id === assignForm.flat);
    if (!selectedSection || !selectedFlat) { toast.error('Please re-select the section and flat'); return; }

    const buildingId = resolvedBuildingId || selectedSection.sectionId || selectedSection._id;

    try {
      setAssignSaving(true);
      // Same endpoint as Add Customer STEP 2: marks the unit Booked, creates
      // Booking/Registry/PaymentSchedule and pushes the flat into myFlats.
      const res = await authenticatedFetch('api/customer/assign-property', {
        method: 'POST',
        body: JSON.stringify({
          customerId: assignTarget.customerId,
          clientId: clientId || '',
          clientName: 'Shivai Construction',
          projectId: assignForm.project,
          projectName: project?.name || '',
          sectionId: buildingId,
          sectionName: selectedSection.name || '',
          unitId: assignForm.flat,
          unitNumber: selectedFlat.unitNumber,
          originalPrice: Number(assignForm.price),
          discountPrice: assignForm.discountPrice ? Number(assignForm.discountPrice) : null,
          assignedBy: user?.firstName
            ? `${user.firstName} ${user.lastName || ''}`.trim()
            : 'Admin',
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.message || 'Failed to assign flat');
      }

      toast.success(`Flat assigned to ${assignTarget.name}`);
      closeAssignModal();
      await fetchCustomersFromDB();
    } catch (err: any) {
      console.error('Error assigning flat:', err);
      toast.error(err.message || 'Failed to assign flat');
    } finally {
      setAssignSaving(false);
    }
  };

  const fetchSections = async (projectId: string) => {
    try {
      setLoadingSections(true);
      // Use dropdownProjects (has full section data, no guard delay)
      const project = dropdownProjects.find(p => p._id === projectId);
      if (project?.section && Array.isArray(project.section)) {
        setSections(project.section);
      } else {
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
      const selectedSection = sections.find(s => s._id === sectionId);
      if (!selectedSection) { setFlats([]); return; }

      const buildingId = selectedSection.sectionId || selectedSection._id;
      setResolvedBuildingId(buildingId); // Save resolved ID for use in assign-property
      const buildingResponse = await authenticatedFetch(`api/building?id=${buildingId}`);
      const buildingData = await buildingResponse.json();

      if (buildingData.success && buildingData.data) {
        const building = buildingData.data;
        const allUnits: Unit[] = [];

        (building.floors || []).forEach((floor: Floor) => {
          (floor.units || []).forEach((unit: Unit) => {
            if (unit.status === 'Available') {
              allUnits.push({
                ...unit,
                unitNumber: `${building.name} - Floor ${floor.floorNumber} - ${unit.unitNumber}`,
              });
            }
          });
        });

        setFlats(allUnits);
      } else {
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

  // ── Add Customer logic ───────────────────────────────────────────────────────

  const handleSendOtp = async () => {
    if (!newCustomer.email.trim() || !newCustomer.email.includes('@')) {
      toast.error('Please enter a valid email address');
      return;
    }
    setSendingOtp(true);
    try {
      const OTP = generateOTP();
      setGeneratedOTP(OTP);

      const response = await authenticatedFetch('api/otp', {
        method: 'POST',
        body: JSON.stringify({
          email: newCustomer.email.trim().toLowerCase(),
          OTP,
        }),
      });

      if (response.ok) {
        toast.success('OTP sent to your email');
        setShowOtpInput(true);
      } else {
        toast.error('Failed to send OTP. Please try again.');
      }
    } catch (error: any) {
      console.error('Error sending OTP:', error);
      toast.error('Failed to send OTP. Please try again.');
    } finally {
      setSendingOtp(false);
    }
  };

  const handleVerifyOtp = () => {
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

  const handleSaveCustomer = async () => {
    if (!newCustomer.name.trim()) { toast.error('Please enter customer name'); return; }
    if (!newCustomer.phone.trim() || newCustomer.phone.length !== 10) { toast.error('Please enter a valid 10-digit phone number'); return; }
    if (!newCustomer.email.trim() || !newCustomer.email.includes('@')) { toast.error('Please enter a valid email address'); return; }
    if (!emailVerified) { toast.error('Please verify email first'); return; }
    if (!newCustomer.project) { toast.error('Please select a project'); return; }
    if (!newCustomer.section) { toast.error('Please select a project section'); return; }
    if (!newCustomer.flat) { toast.error('Please select a flat'); return; }
    if (!newCustomer.price.trim() || isNaN(Number(newCustomer.price)) || Number(newCustomer.price) <= 0) { toast.error('Please enter a valid price'); return; }
    if (newCustomer.discountPrice.trim() && (isNaN(Number(newCustomer.discountPrice)) || Number(newCustomer.discountPrice) <= 0)) { toast.error('Please enter a valid discount amount'); return; }
    if (newCustomer.discountPrice.trim() && Number(newCustomer.discountPrice) >= Number(newCustomer.price)) { toast.error('Discount amount must be less than the original price'); return; }

    try {
      const project = dropdownProjects.find(p => p._id === newCustomer.project);
      const selectedSection = sections.find(s => s._id === newCustomer.section);
      const selectedFlat = flats.find(f => f._id === newCustomer.flat);

      if (!selectedSection) throw new Error('Selected section not found');
      if (!selectedFlat) throw new Error('Selected flat not found');

      // Use the building ID that was already verified during fetchFlats
      // (resolvedBuildingId is set when flats load successfully)
      const buildingId = resolvedBuildingId || selectedSection.sectionId || selectedSection._id;
      if (!buildingId) throw new Error('Could not determine building ID. Please re-select the section.');

      // Auto-generated password: Shivai@{last4 of phone}  e.g. Shivai@3210
      const defaultPassword = `Shivai@${newCustomer.phone.trim().slice(-4)}`;

      // ── STEP 1: Register customer account ───────────────────────────────────
      let customerId: string;

      const registerRes = await authenticatedFetch('api/customer/register', {
        method: 'POST',
        body: JSON.stringify({
          name: newCustomer.name.trim(),
          mobileNumber: newCustomer.phone.trim(),
          email: newCustomer.email.trim().toLowerCase(),
          password: defaultPassword,
          isEmailVerified: true,
          // Tag the customer to this admin's tenant so their synced contacts
          // show up in that admin's panel.
          clientId,
        }),
      });

      const registerData = await registerRes.json();

      if (registerRes.ok && registerData.success) {
        // Fresh registration
        customerId = registerData.data.customerId;
        console.log('✅ Customer registered:', customerId);

      } else if (registerRes.status === 409) {
        // Customer account already exists — fetch their ID by phone number
        console.log('ℹ️ Customer already exists, fetching existing ID...');
        const getRes = await authenticatedFetch(
          `api/customer/register?mobile=${newCustomer.phone.trim()}`
        );
        const getData = await getRes.json();

        if (!getRes.ok || !getData.success || !getData.data?.customerId) {
          throw new Error(
            'Customer account already exists but could not retrieve their ID. ' +
            'Please verify the phone number or contact support.'
          );
        }
        customerId = getData.data.customerId;
        console.log('✅ Existing customer ID fetched:', customerId);

      } else {
        throw new Error(registerData.message || 'Failed to register customer account');
      }

      // ── STEP 2: Assign the property ─────────────────────────────────────────
      // This endpoint marks the unit Booked AND creates Booking, Registry,
      // PaymentSchedule documents, and pushes the flat into customer.myFlats.
      const assignRes = await authenticatedFetch('api/customer/assign-property', {
        method: 'POST',
        body: JSON.stringify({
          customerId,
          clientId: clientId || '',
          clientName: 'Shivai Construction',
          projectId: newCustomer.project,
          projectName: project?.name || '',
          sectionId: buildingId,
          sectionName: selectedSection.name || '',
          unitId: newCustomer.flat,
          unitNumber: selectedFlat.unitNumber,
          originalPrice: Number(newCustomer.price),
          discountPrice: newCustomer.discountPrice ? Number(newCustomer.discountPrice) : null,
          assignedBy: user?.firstName
            ? `${user.firstName} ${user.lastName || ''}`.trim()
            : 'Admin',
        }),
      });

      const assignData = await assignRes.json();
      if (!assignRes.ok || !assignData.success) {
        throw new Error(assignData.message || 'Failed to assign property to customer');
      }
      console.log('✅ Property assigned successfully');

      // ── Update local customers list ──────────────────────────────────────────
      const newEntry: Customer = {
        id: customers.length + 1,
        name: newCustomer.name,
        phone: newCustomer.phone,
        email: newCustomer.email,
        project: project?.name || '',
        flat: selectedFlat.unitNumber,
        projectValue: newCustomer.project,
        addedDate: new Date().toISOString().split('T')[0],
        isRegistered: true,
      };

      handleCloseModal();

      // Re-fetch the customer list from DB so the new entry shows immediately
      await fetchCustomersFromDB();

      // Show login credentials to admin
      toast.success(
        `✅ Customer added!\n📧 Email: ${newCustomer.email.trim().toLowerCase()}\n🔑 Password: ${defaultPassword}`
      );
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

  // ── Register an existing (unregistered) flat owner as a customer ─────────────
  const openRegisterModal = (c: Customer) => {
    setRegisterTarget(c);
    setRegName(c.name || '');
    setRegPhone(c.phone || '');
    setRegEmail(c.email || '');
    setRegOtp('');
    setRegGeneratedOTP(0);
    setRegEmailVerified(false);
    setRegShowOtp(false);
  };

  const closeRegisterModal = () => {
    setRegisterTarget(null);
    setRegName('');
    setRegPhone('');
    setRegEmail('');
    setRegOtp('');
    setRegGeneratedOTP(0);
    setRegEmailVerified(false);
    setRegShowOtp(false);
  };

  const handleRegSendOtp = async () => {
    if (!regEmail.trim() || !regEmail.includes('@')) {
      toast.error('Please enter a valid email address');
      return;
    }
    setRegSending(true);
    try {
      const OTP = generateOTP();
      setRegGeneratedOTP(OTP);
      const res = await authenticatedFetch('api/otp', {
        method: 'POST',
        body: JSON.stringify({ email: regEmail.trim().toLowerCase(), OTP }),
      });
      if (res.ok) {
        toast.success('OTP sent to email');
        setRegShowOtp(true);
      } else {
        toast.error('Failed to send OTP');
      }
    } catch {
      toast.error('Failed to send OTP');
    } finally {
      setRegSending(false);
    }
  };

  const handleRegVerifyOtp = () => {
    if (!regOtp.trim() || regOtp.length !== 6) {
      toast.error('Please enter the 6-digit OTP');
      return;
    }
    if (Number(regOtp) === regGeneratedOTP) {
      toast.success('Email verified!');
      setRegEmailVerified(true);
      setRegShowOtp(false);
    } else {
      toast.error('Invalid OTP. Please try again.');
    }
  };

  const handleRegisterExisting = async () => {
    if (!registerTarget) return;
    if (!regName.trim()) { toast.error('Name is required'); return; }
    if (!regPhone.trim() || regPhone.length !== 10) { toast.error('Valid 10-digit phone required'); return; }
    if (!regEmail.trim() || !regEmail.includes('@')) { toast.error('Valid email required'); return; }
    if (!regEmailVerified) { toast.error('Please verify the email first'); return; }

    setRegLoading(true);
    try {
      const defaultPassword = `Shivai@${regPhone.trim().slice(-4)}`;

      // 1. Register the customer account (creates their login)
      let customerId: string;
      const regRes = await authenticatedFetch('api/customer/register', {
        method: 'POST',
        body: JSON.stringify({
          name: regName.trim(),
          mobileNumber: regPhone.trim(),
          email: regEmail.trim().toLowerCase(),
          password: defaultPassword,
          isEmailVerified: true,
          // Tag the customer to this admin's tenant so their synced contacts
          // show up in that admin's panel.
          clientId,
        }),
      });
      const regData = await regRes.json();

      if (regRes.ok && regData.success) {
        customerId = regData.data.customerId;
      } else if (regRes.status === 409) {
        const getRes = await authenticatedFetch(`api/customer/register?mobile=${regPhone.trim()}`);
        const getData = await getRes.json();
        if (!getRes.ok || !getData.success || !getData.data?.customerId) {
          throw new Error('Customer already exists but could not retrieve their ID.');
        }
        customerId = getData.data.customerId;
      } else {
        throw new Error(regData.message || 'Failed to register customer');
      }

      // 2. Link the (already-booked) flat to this customer so it appears in their app
      const assignRes = await authenticatedFetch('api/customer/assign-property', {
        method: 'POST',
        body: JSON.stringify({
          customerId,
          clientId: clientId || '',
          clientName: 'Shivai Construction',
          projectId: registerTarget.projectValue,
          projectName: registerTarget.project,
          sectionId: registerTarget.buildingId,
          sectionName: registerTarget.sectionName || '',
          unitId: registerTarget.unitId,
          unitNumber: registerTarget.unitNumber,
          originalPrice: registerTarget.originalPrice || 0,
          discountPrice: registerTarget.discountPrice ?? null,
          assignedBy: user?.firstName ? `${user.firstName} ${user.lastName || ''}`.trim() : 'Admin',
        }),
      });
      const assignData = await assignRes.json();
      if (!assignRes.ok || !assignData.success) {
        // Registration succeeded even if linking failed — warn but don't block
        console.warn('Flat link warning:', assignData.message);
      }

      toast.success(
        `✅ Registered!\n📧 Email: ${regEmail.trim().toLowerCase()}\n🔑 Password: ${defaultPassword}`
      );
      closeRegisterModal();
      await fetchCustomersFromDB();
    } catch (err: any) {
      toast.error(err.message || 'Failed to register customer');
    } finally {
      setRegLoading(false);
    }
  };

  const handleLogout = () => {
    Alert.alert('Logout', 'Are you sure you want to logout?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Logout', style: 'destructive', onPress: async () => { await logout(); router.replace('/'); } },
    ]);
  };

  // ── Filtered / sorted projects (same logic as Xsite index.tsx) ───────────────

  const filteredProjects = showCompletedProjects
    ? projects.filter(p => p.isCompleted === true)
    : projects.filter(p => p.isCompleted === false);

  const filteredCustomers = selectedProject
    ? customers.filter(c => c.projectValue === selectedProject)
    : customers;

  // ── Render project card ──────────────────────────────────────────────────────

  const renderProjectCard = (project: Project) => (
    <View key={project._id} style={styles.projectCard}>
      <View style={styles.projectCardHeader}>
        <View style={styles.projectIconContainer}>
          <Ionicons name="business-outline" size={22} color="#1E3A5F" />
        </View>
        <View style={styles.projectInfo}>
          <Text style={styles.projectName}>{project.name}</Text>
          {project.address ? (
            <Text style={styles.projectAddress} numberOfLines={1}>{project.address}</Text>
          ) : null}
        </View>
        <View style={[
          styles.projectStatusBadge,
          project.isCompleted ? styles.statusCompleted : styles.statusOngoing,
        ]}>
          <Text style={[
            styles.projectStatusText,
            project.isCompleted ? styles.statusCompletedText : styles.statusOngoingText,
          ]}>
            {project.isCompleted ? 'Completed' : 'Ongoing'}
          </Text>
        </View>
      </View>

      {project.description ? (
        <Text style={styles.projectDescription} numberOfLines={2}>{project.description}</Text>
      ) : null}

      {project.section && project.section.length > 0 && (
        <View style={styles.projectSectionRow}>
          <Ionicons name="layers-outline" size={14} color="#6B7280" />
          <Text style={styles.projectSectionText}>
            {project.section.length} section{project.section.length !== 1 ? 's' : ''}
          </Text>
        </View>
      )}

      {/* Contact numbers for this project (managed via the Add Number modal) */}
      {contactNumbers.some(n => n.projectId === project._id) && (
        <View style={styles.projectNumbersBox}>
          {contactNumbers
            .filter(n => n.projectId === project._id)
            .map(n => (
              <View key={n._id} style={styles.projectNumberRow}>
                <Ionicons name="call-outline" size={13} color="#1E3A5F" />
                <Text style={styles.projectNumberName} numberOfLines={1}>{n.name}</Text>
                <Text style={styles.projectNumberPhone}>{n.phoneNumber}</Text>
              </View>
            ))}
        </View>
      )}

      <View style={styles.projectCardActions}>
        <TouchableOpacity
          style={[styles.projectActionBtn, styles.projectActionBtnOutline]}
          onPress={() => setNumbersTarget(project)}
        >
          <Ionicons name="call-outline" size={16} color="#1E3A5F" />
          <Text style={[styles.projectActionBtnText, { color: '#1E3A5F' }]}>
            Add Number
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.projectActionBtn, styles.projectActionBtnOutline]}
          onPress={() => handleToggleCompletion(project)}
        >
          <Ionicons
            name={project.isCompleted ? 'refresh-outline' : 'checkmark-done-outline'}
            size={16}
            color={project.isCompleted ? '#6B7280' : '#16A34A'}
          />
          <Text style={[
            styles.projectActionBtnText,
            { color: project.isCompleted ? '#6B7280' : '#16A34A' },
          ]}>
            {project.isCompleted ? 'Mark Ongoing' : 'Mark Complete'}
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );

  // ── Render customer item ─────────────────────────────────────────────────────

  // ── Payment management ───────────────────────────────────────────────────────
  const PAYMENT_MODES: DropdownItem[] = [
    { label: 'Cash', value: 'cash' },
    { label: 'Cheque', value: 'cheque' },
    { label: 'Online Transfer', value: 'online-transfer' },
    { label: 'UPI', value: 'upi' },
    { label: 'Card', value: 'card' },
    { label: 'Bank Loan', value: 'bank-loan' },
  ];

  const inr = (n: number) => `₹${Number(n || 0).toLocaleString('en-IN')}`;

  const fetchPaymentSchedule = async (customer: Customer) => {
    setLoadingPayment(true);
    setPaymentError(null);
    setPaymentSchedule(null);
    try {
      // Prefer unitId (reliable), fall back to the customer's mobile.
      const q = customer.unitId
        ? `unitId=${customer.unitId}`
        : `customerMobile=${customer.phone}`;
      const res = await authenticatedFetch(`api/customer/payment-schedule?${q}`);
      const data = await res.json();
      if (res.ok && data.success && data.data) {
        setPaymentSchedule(data.data);
      } else if (res.status === 404) {
        setPaymentError('This customer has not set up their payment schedule yet.');
      } else {
        setPaymentError(data.error || 'Failed to load payment schedule.');
      }
    } catch {
      setPaymentError('Could not connect to server. Please try again.');
    } finally {
      setLoadingPayment(false);
    }
  };

  const openPaymentModal = (customer: Customer) => {
    setPaymentTarget(customer);
    setActiveStage(null);
    fetchPaymentSchedule(customer);
  };

  const closePaymentModal = () => {
    setPaymentTarget(null);
    setPaymentSchedule(null);
    setPaymentError(null);
    setActiveStage(null);
  };

  const openStageForm = (stage: any) => {
    setActiveStage(stage);
    setPayAmount('');
    setPayMode(stage.paymentMode || '');
    setPayTxnId('');
    setPayReceipt('');
    setPayRemarks('');
  };

  const submitStagePayment = async () => {
    if (!paymentSchedule || !activeStage) return;
    const amt = Number(payAmount);
    const remaining = (activeStage.amount || 0) - (activeStage.paidAmount || 0);
    if (!Number.isFinite(amt) || amt <= 0) {
      toast.error('Enter a valid amount');
      return;
    }
    if (amt > remaining) {
      toast.error(`Amount exceeds remaining ${inr(remaining)}`);
      return;
    }
    setSavingPayment(true);
    try {
      const res = await authenticatedFetch('api/customer/payment-schedule', {
        method: 'PUT',
        body: JSON.stringify({
          paymentScheduleId: paymentSchedule._id,
          stageId: activeStage._id,
          // Backend stores the cumulative amount paid for the stage.
          paidAmount: (activeStage.paidAmount || 0) + amt,
          paymentMode: payMode || undefined,
          transactionId: payTxnId || undefined,
          receiptNumber: payReceipt || undefined,
          remarks: payRemarks || undefined,
        }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        toast.success('Payment recorded');
        setActiveStage(null);
        setPaymentSchedule(data.data); // PUT returns the refreshed schedule
      } else {
        toast.error(data.error || 'Failed to record payment');
      }
    } catch {
      toast.error('Could not record payment. Try again.');
    } finally {
      setSavingPayment(false);
    }
  };

  const stageTone = (status: string) =>
    status === 'paid' ? styles.stPaid : status === 'partial' ? styles.stPartial : styles.stPending;
  const stageToneText = (status: string) =>
    status === 'paid' ? styles.stPaidText : status === 'partial' ? styles.stPartialText : styles.stPendingText;

  const renderCustomerItem = ({ item }: { item: Customer }) => (
    <View style={styles.customerCard}>
      <View style={styles.customerHeaderRow}>
        <View style={styles.customerInfo}>
          <Text style={styles.customerName}>{item.name}</Text>
          <Text style={styles.customerPhone}>📞 {item.phone || 'No phone'}</Text>
        </View>
        {/* Registration status badge */}
        <View style={[
          styles.regBadge,
          item.isRegistered ? styles.regBadgeYes : styles.regBadgeNo,
        ]}>
          <Ionicons
            name={item.isRegistered ? 'checkmark-circle' : 'alert-circle-outline'}
            size={13}
            color={item.isRegistered ? '#065F46' : '#92400E'}
          />
          <Text style={[
            styles.regBadgeText,
            item.isRegistered ? styles.regBadgeTextYes : styles.regBadgeTextNo,
          ]}>
            {item.isRegistered ? 'Registered' : 'Not Registered'}
          </Text>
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
        {item.email ? (
          <View style={styles.detailRow}>
            <Ionicons name="mail-outline" size={16} color="#6B7280" />
            <Text style={styles.detailText}>{item.email}</Text>
          </View>
        ) : null}
        <View style={styles.detailRow}>
          <Ionicons name="calendar-outline" size={16} color="#6B7280" />
          <Text style={styles.detailText}>Added: {item.addedDate}</Text>
        </View>
      </View>

      {/* Register-as-customer button (only when not registered) */}
      {!item.isRegistered && (
        <TouchableOpacity style={styles.registerCustomerBtn} onPress={() => openRegisterModal(item)}>
          <Ionicons name="person-add-outline" size={16} color="#fff" />
          <Text style={styles.registerCustomerBtnText}>Register as Customer</Text>
        </TouchableOpacity>
      )}

      {/* Assign another flat (only for registered customers) */}
      {item.isRegistered && (
        <TouchableOpacity style={styles.assignFlatBtn} onPress={() => openAssignModal(item)}>
          <Ionicons name="home-outline" size={16} color="#fff" />
          <Text style={styles.assignFlatBtnText}>Assign Flat</Text>
        </TouchableOpacity>
      )}

      {/* Manage payments (only for registered customers) */}
      {item.isRegistered && (
        <TouchableOpacity style={styles.managePayBtn} onPress={() => openPaymentModal(item)}>
          <Ionicons name="card-outline" size={16} color="#1E3A5F" />
          <Text style={styles.managePayBtnText}>Manage Payments</Text>
        </TouchableOpacity>
      )}
    </View>
  );

  // ── Main render ──────────────────────────────────────────────────────────────

  return (
    <LinearGradient colors={['#F8FAFC', '#F8FAFC', '#FFFFFF']} style={styles.container}>
      <SafeAreaView style={styles.safeArea}>

        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity style={styles.logoutButton} onPress={handleLogout}>
            <Ionicons name="log-out-outline" size={24} color="#1E3A5F" />
          </TouchableOpacity>
          <View style={styles.headerCenter}>
            <Text style={styles.headerTitle}>Admin Dashboard</Text>
            {user && (
              <Text style={styles.headerSubtitle}>
                {user.firstName || user.email || 'Admin'}
              </Text>
            )}
          </View>
          <View style={styles.placeholder} />
        </View>

        {/* Tab Bar */}
        <View style={styles.tabBar}>
          <TouchableOpacity
            style={[styles.tab, activeTab === 'projects' && styles.tabActive]}
            onPress={() => setActiveTab('projects')}
          >
            <Ionicons
              name="business-outline"
              size={18}
              color={activeTab === 'projects' ? '#1E3A5F' : '#6B7280'}
            />
            <Text style={[styles.tabText, activeTab === 'projects' && styles.tabTextActive]}>
              Projects
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.tab, activeTab === 'customers' && styles.tabActive]}
            onPress={() => setActiveTab('customers')}
          >
            <Ionicons
              name="people-outline"
              size={18}
              color={activeTab === 'customers' ? '#1E3A5F' : '#6B7280'}
            />
            <Text style={[styles.tabText, activeTab === 'customers' && styles.tabTextActive]}>
              Customers
            </Text>
          </TouchableOpacity>
        </View>

        {/* ── PROJECTS TAB ── */}
        {activeTab === 'projects' && (
          <>
            {/* Section header + toggle */}
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>
                {showCompletedProjects ? 'Completed Projects' : 'My Projects'}
              </Text>
              <TouchableOpacity
                style={[styles.toggleButton, showCompletedProjects && styles.toggleButtonActive]}
                onPress={() => setShowCompletedProjects(!showCompletedProjects)}
              >
                <Ionicons
                  name={showCompletedProjects ? 'list' : 'checkmark-done'}
                  size={16}
                  color={showCompletedProjects ? '#1E3A5F' : '#6B7280'}
                />
                <Text style={[styles.toggleButtonText, showCompletedProjects && styles.toggleButtonTextActive]}>
                  {showCompletedProjects ? 'View Ongoing' : 'View Completed'}
                </Text>
              </TouchableOpacity>
            </View>

            <ScrollView
              style={styles.projectsList}
              showsVerticalScrollIndicator={false}
              refreshControl={
                <RefreshControl
                  refreshing={refreshing}
                  onRefresh={onRefresh}
                  colors={['#1E3A5F']}
                  tintColor="#1E3A5F"
                  title="Pull to refresh"
                  titleColor="#64748B"
                />
              }
            >
              {loadingProjects ? (
                <View style={styles.centerContainer}>
                  <ActivityIndicator size="large" color="#1E3A5F" />
                  <Text style={styles.loadingText}>Loading projects...</Text>
                </View>
              ) : filteredProjects.length > 0 ? (
                <View style={{ paddingBottom: 24 }}>
                  {filteredProjects.map(renderProjectCard)}
                </View>
              ) : (
                <View style={styles.centerContainer}>
                  <Ionicons
                    name={showCompletedProjects ? 'checkmark-done-circle-outline' : 'folder-open-outline'}
                    size={64}
                    color="#D1D5DB"
                  />
                  <Text style={styles.emptyText}>
                    {showCompletedProjects ? 'No completed projects' : 'No ongoing projects'}
                  </Text>
                  <Text style={styles.emptySubtext}>
                    {showCompletedProjects
                      ? 'Mark projects as complete to see them here'
                      : 'All projects are completed'}
                  </Text>
                </View>
              )}
            </ScrollView>
          </>
        )}

        {/* ── CUSTOMERS TAB ── */}
        {activeTab === 'customers' && (
          <>
            {/* Scan & Book + Add Customer Buttons */}
            <View style={styles.addButtonContainer}>
              <TouchableOpacity
                style={styles.addCustomerButton}
                onPress={() => router.push('/scan-booking')}
              >
                <LinearGradient
                  colors={['#0F766E', '#0F766E']}
                  style={styles.addButtonGradient}
                >
                  <Ionicons name="qr-code-outline" size={20} color="white" />
                  <Text style={styles.addButtonText}>Scan & Book Flat</Text>
                </LinearGradient>
              </TouchableOpacity>
            </View>
            <View style={styles.addButtonContainer}>
              <TouchableOpacity style={styles.addCustomerButton} onPress={() => setShowAddModal(true)}>
                <LinearGradient
                  colors={['#1E3A5F', '#1E3A5F']}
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
                  items={projects.map(project => ({ label: project.name, value: project._id }))}
                  value={selectedProject}
                  placeholder={{ label: 'All Projects', value: '' }}
                  style={{
                    inputIOS: { fontSize: 16, paddingVertical: 12, paddingHorizontal: 10, paddingRight: 30, color: '#1F2937', backgroundColor: 'transparent' },
                    inputAndroid: { fontSize: 16, paddingHorizontal: 10, paddingVertical: 8, paddingRight: 30, color: '#1F2937', backgroundColor: 'transparent' },
                    placeholder: { color: '#9CA3AF', fontSize: 16 },
                    iconContainer: { top: 15, right: 15 },
                  }}
                  useNativeAndroidPickerStyle={false}
                  touchableWrapperProps={{ style: { flex: 1 } }}
                />
                <Ionicons name="chevron-down" size={20} color="#6B7280" style={styles.chevronIcon} />
              </View>
            </View>

            <View style={styles.countContainer}>
              <Text style={styles.countText}>
                {loadingCustomers ? 'Loading…' : (
                  <>
                    {filteredCustomers.length} Customer{filteredCustomers.length !== 1 ? 's' : ''}
                    {selectedProject
                      ? <Text style={styles.countFilter}> in {projects.find(p => p._id === selectedProject)?.name}</Text>
                      : <Text style={styles.countFilter}> (All Projects)</Text>
                    }
                  </>
                )}
              </Text>
            </View>

            {loadingCustomers ? (
              <View style={styles.centerContainer}>
                <ActivityIndicator size="large" color="#1E3A5F" />
                <Text style={styles.loadingText}>Loading customers...</Text>
              </View>
            ) : (
              <FlatList
                data={filteredCustomers}
                renderItem={renderCustomerItem}
                keyExtractor={item => item.id.toString()}
                style={styles.customerList}
                showsVerticalScrollIndicator={false}
                contentContainerStyle={styles.listContent}
                onRefresh={fetchCustomersFromDB}
                refreshing={loadingCustomers}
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
            )}
          </>
        )}
      </SafeAreaView>

      {/* ── Add Customer Modal (unchanged) ─────────────────────────────────────── */}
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
                onChangeText={text => setNewCustomer({ ...newCustomer, name: text })}
                placeholder="Enter customer full name"
                placeholderTextColor="#9CA3AF"
              />
            </View>

            {/* Phone */}
            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Phone Number *</Text>
              <TextInput
                style={styles.textInput}
                value={newCustomer.phone}
                onChangeText={text => setNewCustomer({ ...newCustomer, phone: text })}
                placeholder="Enter 10-digit phone number"
                placeholderTextColor="#9CA3AF"
                keyboardType="phone-pad"
                maxLength={10}
              />
            </View>

            {/* Email */}
            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Email Address *</Text>
              <TextInput
                style={[styles.textInput, emailVerified && styles.textInputVerified]}
                value={newCustomer.email}
                onChangeText={text => {
                  setNewCustomer({ ...newCustomer, email: text });
                  if (emailVerified) { setEmailVerified(false); setShowOtpInput(false); setOtp(''); }
                }}
                placeholder="Enter email address"
                placeholderTextColor="#9CA3AF"
                keyboardType="email-address"
                autoCapitalize="none"
                editable={!emailVerified}
              />

              {emailVerified && (
                <View style={styles.verifiedEmailContainer}>
                  <View style={styles.verifiedEmailContent}>
                    <Ionicons name="checkmark-circle" size={20} color="#16A34A" />
                    <Text style={styles.verifiedEmailText}>Email verified: {newCustomer.email}</Text>
                  </View>
                </View>
              )}

              {!emailVerified && !showOtpInput && (
                <TouchableOpacity
                  style={styles.verifyButton}
                  onPress={handleSendOtp}
                  disabled={sendingOtp || !newCustomer.email.trim()}
                >
                  {sendingOtp
                    ? <ActivityIndicator size="small" color="#1E3A5F" />
                    : <>
                        <Ionicons name="mail-outline" size={18} color="#1E3A5F" />
                        <Text style={styles.verifyButtonText}>Verify Email</Text>
                      </>
                  }
                </TouchableOpacity>
              )}

              {showOtpInput && !emailVerified && (
                <View style={styles.otpContainer}>
                  <View style={styles.emailDisplayContainer}>
                    <MaterialIcons name="email" size={16} color="#1E3A5F" />
                    <Text style={styles.emailDisplayText}>Verifying: {newCustomer.email}</Text>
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
                    <TouchableOpacity style={styles.verifyOtpButton} onPress={handleVerifyOtp}>
                      <Text style={styles.verifyOtpButtonText}>Verify OTP</Text>
                    </TouchableOpacity>
                    <TouchableOpacity style={styles.resendButton} onPress={handleSendOtp} disabled={sendingOtp}>
                      <Text style={styles.resendButtonText}>Resend OTP</Text>
                    </TouchableOpacity>
                  </View>
                  <TouchableOpacity
                    style={styles.changeEmailButton}
                    onPress={() => { setShowOtpInput(false); setOtp(''); setGeneratedOTP(0); setNewCustomer({ ...newCustomer, email: '' }); toast.info('Enter a different email'); }}
                  >
                    <Ionicons name="mail" size={16} color="#6B7280" />
                    <Text style={styles.changeEmailText}>Change Email</Text>
                  </TouchableOpacity>
                </View>
              )}

              {emailVerified && (
                <TouchableOpacity
                  style={styles.changeEmailButtonVerified}
                  onPress={() => { setEmailVerified(false); setShowOtpInput(false); setOtp(''); setGeneratedOTP(0); setNewCustomer({ ...newCustomer, email: '' }); }}
                >
                  <Ionicons name="mail" size={16} color="#1E3A5F" />
                  <Text style={styles.changeEmailButtonVerifiedText}>Change Email</Text>
                </TouchableOpacity>
              )}
            </View>

            {/* Project Selection */}
            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Select Project *</Text>
              <DropdownSelect
                items={dropdownProjects.map(p => ({ label: p.name, value: p._id }))}
                value={newCustomer.project}
                placeholder="Choose a project..."
                loading={loadingDropdownProjects}
                onValueChange={value =>
                  setNewCustomer(prev => ({ ...prev, project: value, section: '', flat: '' }))
                }
              />
            </View>

            {/* Section Selection */}
            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Select Project Section *</Text>
              <DropdownSelect
                items={sections.map(s => ({ label: `${s.name} (${s.type})`, value: s._id }))}
                value={newCustomer.section}
                placeholder={
                  !newCustomer.project
                    ? 'Select a project first'
                    : sections.length === 0
                    ? 'No sections available'
                    : 'Choose a section...'
                }
                loading={loadingSections}
                disabled={!newCustomer.project}
                onValueChange={value =>
                  setNewCustomer(prev => ({ ...prev, section: value, flat: '' }))
                }
              />
            </View>

            {/* Flat Selection */}
            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Select Flat *</Text>
              <DropdownSelect
                items={flats.map(f => ({
                  label: `${f.unitNumber} (${f.type} - ${f.area} sq ft)`,
                  value: f._id,
                }))}
                value={newCustomer.flat}
                placeholder={
                  !newCustomer.section
                    ? 'Select a section first'
                    : flats.length === 0
                    ? 'No available flats'
                    : 'Choose a flat...'
                }
                loading={loadingFlats}
                disabled={!newCustomer.section}
                onValueChange={value =>
                  setNewCustomer(prev => ({ ...prev, flat: value }))
                }
              />
            </View>

            {/* Price */}
            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Flat Price *</Text>
              <TextInput
                style={styles.textInput}
                value={newCustomer.price}
                onChangeText={text => setNewCustomer({ ...newCustomer, price: text })}
                placeholder="Enter flat price (₹)"
                placeholderTextColor="#9CA3AF"
                keyboardType="numeric"
              />
            </View>

            {/* Discount Amount */}
            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Discount Amount (Optional)</Text>
              <TextInput
                style={styles.textInput}
                value={newCustomer.discountPrice}
                onChangeText={text => setNewCustomer({ ...newCustomer, discountPrice: text })}
                placeholder="Enter discount amount (₹)"
                placeholderTextColor="#9CA3AF"
                keyboardType="numeric"
              />
              <Text style={styles.helperText}>e.g. if original is ₹100 and discount is ₹10, final = ₹90</Text>
            </View>

            {/* Price Summary */}
            {newCustomer.price.trim() && !isNaN(Number(newCustomer.price)) && Number(newCustomer.price) > 0 && (
              <View style={styles.finalPriceContainer}>
                <View style={styles.finalPriceHeader}>
                  <Ionicons name="calculator-outline" size={20} color="#16A34A" />
                  <Text style={styles.finalPriceTitle}>Price Summary</Text>
                </View>
                <View style={styles.priceBreakdown}>
                  {/* Original Price */}
                  <View style={styles.priceRow}>
                    <Text style={styles.priceRowLabel}>Original Price:</Text>
                    <Text style={styles.originalPriceText}>
                      ₹{Number(newCustomer.price).toLocaleString('en-IN')}
                    </Text>
                  </View>

                  {/* Discount row — only shown when a valid discount is entered */}
                  {newCustomer.discountPrice.trim() &&
                    !isNaN(Number(newCustomer.discountPrice)) &&
                    Number(newCustomer.discountPrice) > 0 &&
                    Number(newCustomer.discountPrice) < Number(newCustomer.price) && (
                      <View style={styles.priceRow}>
                        <Text style={styles.priceRowLabel}>Discount (-):</Text>
                        <Text style={styles.savingsText}>
                          - ₹{Number(newCustomer.discountPrice).toLocaleString('en-IN')}
                        </Text>
                      </View>
                    )}

                  {/* Final Amount = original - discount */}
                  <View style={styles.finalPriceRow}>
                    <Text style={styles.finalPriceLabel}>Final Amount:</Text>
                    <Text style={styles.finalPriceAmount}>
                      ₹{(() => {
                        const orig = Number(newCustomer.price);
                        const disc =
                          newCustomer.discountPrice.trim() &&
                          !isNaN(Number(newCustomer.discountPrice)) &&
                          Number(newCustomer.discountPrice) > 0 &&
                          Number(newCustomer.discountPrice) < orig
                            ? Number(newCustomer.discountPrice)
                            : 0;
                        return (orig - disc).toLocaleString('en-IN');
                      })()}
                    </Text>
                  </View>
                </View>
              </View>
            )}

            {/* Actions */}
            <View style={styles.modalActions}>
              <TouchableOpacity style={styles.cancelButton} onPress={handleCloseModal}>
                <Text style={styles.cancelButtonText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.saveButton} onPress={handleSaveCustomer}>
                <LinearGradient colors={['#1E3A5F', '#1E3A5F']} style={styles.saveButtonGradient}>
                  <Ionicons name="checkmark" size={20} color="white" />
                  <Text style={styles.saveButtonText}>Add Customer</Text>
                </LinearGradient>
              </TouchableOpacity>
            </View>
          </ScrollView>
        </SafeAreaView>
      </Modal>

      {/* ── Register Existing Owner as Customer Modal ──────────────────────────── */}
      <Modal
        visible={!!registerTarget}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={closeRegisterModal}
      >
        <SafeAreaView style={styles.modalContainer}>
          <View style={styles.modalHeader}>
            <TouchableOpacity onPress={closeRegisterModal} style={styles.closeButton}>
              <Ionicons name="close" size={24} color="#6B7280" />
            </TouchableOpacity>
            <Text style={styles.modalTitle}>Register as Customer</Text>
            <View style={styles.placeholder} />
          </View>

          <ScrollView style={styles.modalContent} showsVerticalScrollIndicator={false}>
            {registerTarget && (
              <View style={styles.regFlatBanner}>
                <Ionicons name="home" size={18} color="#1E3A5F" />
                <Text style={styles.regFlatBannerText}>{registerTarget.flat}</Text>
              </View>
            )}

            {/* Name */}
            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Customer Name *</Text>
              <TextInput
                style={styles.textInput}
                value={regName}
                onChangeText={setRegName}
                placeholder="Enter full name"
                placeholderTextColor="#9CA3AF"
              />
            </View>

            {/* Phone */}
            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Phone Number *</Text>
              <TextInput
                style={styles.textInput}
                value={regPhone}
                onChangeText={setRegPhone}
                placeholder="Enter 10-digit phone number"
                placeholderTextColor="#9CA3AF"
                keyboardType="phone-pad"
                maxLength={10}
              />
            </View>

            {/* Email + OTP verification */}
            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Email Address *</Text>
              <TextInput
                style={[styles.textInput, regEmailVerified && styles.textInputVerified]}
                value={regEmail}
                onChangeText={text => {
                  setRegEmail(text);
                  if (regEmailVerified) { setRegEmailVerified(false); setRegShowOtp(false); setRegOtp(''); }
                }}
                placeholder="Enter email address"
                placeholderTextColor="#9CA3AF"
                keyboardType="email-address"
                autoCapitalize="none"
                editable={!regEmailVerified}
              />

              {regEmailVerified && (
                <View style={styles.verifiedEmailContainer}>
                  <View style={styles.verifiedEmailContent}>
                    <Ionicons name="checkmark-circle" size={20} color="#16A34A" />
                    <Text style={styles.verifiedEmailText}>Email verified: {regEmail}</Text>
                  </View>
                </View>
              )}

              {!regEmailVerified && !regShowOtp && (
                <TouchableOpacity
                  style={styles.verifyButton}
                  onPress={handleRegSendOtp}
                  disabled={regSending || !regEmail.trim()}
                >
                  {regSending
                    ? <ActivityIndicator size="small" color="#1E3A5F" />
                    : <>
                        <Ionicons name="mail-outline" size={18} color="#1E3A5F" />
                        <Text style={styles.verifyButtonText}>Verify Email</Text>
                      </>
                  }
                </TouchableOpacity>
              )}

              {regShowOtp && !regEmailVerified && (
                <View style={styles.otpContainer}>
                  <View style={styles.emailDisplayContainer}>
                    <MaterialIcons name="email" size={16} color="#1E3A5F" />
                    <Text style={styles.emailDisplayText}>Verifying: {regEmail}</Text>
                  </View>
                  <TextInput
                    style={styles.textInput}
                    value={regOtp}
                    onChangeText={setRegOtp}
                    placeholder="Enter 6-digit OTP"
                    placeholderTextColor="#9CA3AF"
                    keyboardType="number-pad"
                    maxLength={6}
                  />
                  <View style={styles.otpActions}>
                    <TouchableOpacity style={styles.verifyOtpButton} onPress={handleRegVerifyOtp}>
                      <Text style={styles.verifyOtpButtonText}>Verify OTP</Text>
                    </TouchableOpacity>
                    <TouchableOpacity style={styles.resendButton} onPress={handleRegSendOtp} disabled={regSending}>
                      <Text style={styles.resendButtonText}>Resend OTP</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              )}
            </View>

            {/* Info note */}
            <View style={styles.regNoteBox}>
              <Ionicons name="information-circle-outline" size={16} color="#6B7280" />
              <Text style={styles.regNoteText}>
                A login will be created. Default password: Shivai@ + last 4 digits of phone.
              </Text>
            </View>

            {/* Actions */}
            <View style={styles.modalActions}>
              <TouchableOpacity style={styles.cancelButton} onPress={closeRegisterModal}>
                <Text style={styles.cancelButtonText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.saveButton}
                onPress={handleRegisterExisting}
                disabled={regLoading}
              >
                <LinearGradient
                  colors={regLoading ? ['#D1D5DB', '#9CA3AF'] : ['#1E3A5F', '#1E3A5F']}
                  style={styles.saveButtonGradient}
                >
                  {regLoading
                    ? <ActivityIndicator color="#fff" />
                    : <>
                        <Ionicons name="person-add" size={20} color="white" />
                        <Text style={styles.saveButtonText}>Register</Text>
                      </>
                  }
                </LinearGradient>
              </TouchableOpacity>
            </View>
          </ScrollView>
        </SafeAreaView>
      </Modal>

      {/* ── Payment Management Modal ───────────────────────────────────────────── */}
      <Modal
        visible={!!paymentTarget}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={closePaymentModal}
      >
        <SafeAreaView style={styles.modalContainer}>
          <View style={styles.modalHeader}>
            <TouchableOpacity onPress={closePaymentModal} style={styles.closeButton}>
              <Ionicons name="close" size={24} color="#6B7280" />
            </TouchableOpacity>
            <Text style={styles.modalTitle}>Payment Management</Text>
            <View style={styles.placeholder} />
          </View>

          <ScrollView style={styles.modalContent} showsVerticalScrollIndicator={false}>
            {paymentTarget && (
              <View style={styles.regFlatBanner}>
                <Ionicons name="person" size={18} color="#1E3A5F" />
                <Text style={styles.regFlatBannerText}>
                  {paymentTarget.name} · {paymentTarget.flat}
                </Text>
              </View>
            )}

            {loadingPayment ? (
              <View style={styles.payCenter}>
                <ActivityIndicator size="large" color="#1E3A5F" />
                <Text style={styles.payMutedText}>Loading payment schedule…</Text>
              </View>
            ) : paymentError ? (
              <View style={styles.payCenter}>
                <Ionicons name="document-outline" size={48} color="#CBD5E1" />
                <Text style={styles.payMutedText}>{paymentError}</Text>
              </View>
            ) : !paymentSchedule ? null : activeStage ? (
              // ── Record-payment form for one stage ──────────────────────────────
              <View>
                <TouchableOpacity style={styles.payBackRow} onPress={() => setActiveStage(null)}>
                  <Ionicons name="chevron-back" size={18} color="#1E3A5F" />
                  <Text style={styles.payBackText}>Back to stages</Text>
                </TouchableOpacity>

                <Text style={styles.payStageFormTitle}>
                  {activeStage.stageLabel || activeStage.stageName}
                </Text>
                <View style={styles.paySummaryRow}>
                  <Text style={styles.payMutedText}>Stage amount</Text>
                  <Text style={styles.paySummaryVal}>{inr(activeStage.amount)}</Text>
                </View>
                <View style={styles.paySummaryRow}>
                  <Text style={styles.payMutedText}>Already paid</Text>
                  <Text style={styles.paySummaryVal}>{inr(activeStage.paidAmount)}</Text>
                </View>
                <View style={[styles.paySummaryRow, { marginBottom: 16 }]}>
                  <Text style={styles.payMutedText}>Remaining</Text>
                  <Text style={[styles.paySummaryVal, { color: '#DC2626' }]}>
                    {inr((activeStage.amount || 0) - (activeStage.paidAmount || 0))}
                  </Text>
                </View>

                <View style={styles.inputGroup}>
                  <Text style={styles.inputLabel}>Amount Received Now *</Text>
                  <TextInput
                    style={styles.textInput}
                    value={payAmount}
                    onChangeText={setPayAmount}
                    placeholder="Enter amount"
                    placeholderTextColor="#9CA3AF"
                    keyboardType="numeric"
                  />
                </View>

                <View style={styles.inputGroup}>
                  <Text style={styles.inputLabel}>Payment Mode</Text>
                  <DropdownSelect
                    items={PAYMENT_MODES}
                    value={payMode}
                    placeholder="Select payment mode"
                    onValueChange={setPayMode}
                  />
                </View>

                <View style={styles.inputGroup}>
                  <Text style={styles.inputLabel}>Transaction ID</Text>
                  <TextInput
                    style={styles.textInput}
                    value={payTxnId}
                    onChangeText={setPayTxnId}
                    placeholder="Optional"
                    placeholderTextColor="#9CA3AF"
                  />
                </View>

                <View style={styles.inputGroup}>
                  <Text style={styles.inputLabel}>Receipt Number</Text>
                  <TextInput
                    style={styles.textInput}
                    value={payReceipt}
                    onChangeText={setPayReceipt}
                    placeholder="Optional"
                    placeholderTextColor="#9CA3AF"
                  />
                </View>

                <View style={styles.inputGroup}>
                  <Text style={styles.inputLabel}>Remarks</Text>
                  <TextInput
                    style={[styles.textInput, { height: 70, textAlignVertical: 'top' }]}
                    value={payRemarks}
                    onChangeText={setPayRemarks}
                    placeholder="Optional"
                    placeholderTextColor="#9CA3AF"
                    multiline
                  />
                </View>

                <TouchableOpacity
                  style={[styles.payRecordBtn, savingPayment && { opacity: 0.6 }]}
                  onPress={submitStagePayment}
                  disabled={savingPayment}
                >
                  {savingPayment
                    ? <ActivityIndicator color="#fff" />
                    : <>
                        <Ionicons name="checkmark-circle-outline" size={18} color="#fff" />
                        <Text style={styles.payRecordBtnText}>Record Payment</Text>
                      </>
                  }
                </TouchableOpacity>
              </View>
            ) : (
              // ── Schedule overview + stage list ─────────────────────────────────
              (() => {
                const stages = paymentSchedule.paymentStages || [];
                const totalAmount = paymentSchedule.totalAmount || 0;
                const totalPaid = paymentSchedule.totalPaid || 0;
                const totalPending = paymentSchedule.totalPending ?? (totalAmount - totalPaid);
                const stagesPaid = stages.filter((s: any) => s.status === 'paid').length;
                const progress = totalAmount > 0 ? Math.min(100, Math.round((totalPaid / totalAmount) * 100)) : 0;
                return (
                  <View>
                    {/* Summary */}
                    <View style={styles.paySummaryCard}>
                      <View style={styles.paySummaryRow}>
                        <Text style={styles.payMutedText}>Total Amount</Text>
                        <Text style={styles.paySummaryVal}>{inr(totalAmount)}</Text>
                      </View>
                      <View style={styles.paySummaryRow}>
                        <Text style={styles.payMutedText}>Total Paid</Text>
                        <Text style={[styles.paySummaryVal, { color: '#16A34A' }]}>{inr(totalPaid)}</Text>
                      </View>
                      <View style={styles.paySummaryRow}>
                        <Text style={styles.payMutedText}>Total Pending</Text>
                        <Text style={[styles.paySummaryVal, { color: '#DC2626' }]}>{inr(totalPending)}</Text>
                      </View>
                      <View style={styles.payProgressBar}>
                        <View style={[styles.payProgressFill, { width: `${progress}%` }]} />
                      </View>
                      <Text style={styles.payProgressLabel}>
                        {progress}% paid · {stagesPaid}/{stages.length} stages completed
                      </Text>
                    </View>

                    {/* Stages */}
                    <Text style={styles.payStagesTitle}>Payment Stages</Text>
                    {stages.map((stage: any) => {
                      const remaining = (stage.amount || 0) - (stage.paidAmount || 0);
                      const label =
                        stage.status === 'paid' ? 'Paid' :
                        stage.status === 'partial' ? 'Partial' : 'Pending';
                      return (
                        <View key={stage._id} style={styles.payStageCard}>
                          <View style={styles.payStageHeader}>
                            <Text style={styles.payStageName}>{stage.stageLabel || stage.stageName}</Text>
                            <View style={[styles.stBadge, stageTone(stage.status)]}>
                              <Text style={[styles.stBadgeText, stageToneText(stage.status)]}>{label}</Text>
                            </View>
                          </View>
                          <View style={styles.paySummaryRow}>
                            <Text style={styles.payMutedText}>Amount ({stage.percentage}%)</Text>
                            <Text style={styles.payStageVal}>{inr(stage.amount)}</Text>
                          </View>
                          <View style={styles.paySummaryRow}>
                            <Text style={styles.payMutedText}>Paid</Text>
                            <Text style={[styles.payStageVal, { color: '#16A34A' }]}>{inr(stage.paidAmount)}</Text>
                          </View>
                          {remaining > 0 && (
                            <View style={styles.paySummaryRow}>
                              <Text style={styles.payMutedText}>Remaining</Text>
                              <Text style={[styles.payStageVal, { color: '#DC2626' }]}>{inr(remaining)}</Text>
                            </View>
                          )}
                          {stage.dueDate && (
                            <Text style={styles.payStageDue}>
                              Due {new Date(stage.dueDate).toLocaleDateString('en-GB')}
                            </Text>
                          )}
                          {stage.status !== 'paid' && (
                            <TouchableOpacity style={styles.payStageBtn} onPress={() => openStageForm(stage)}>
                              <Ionicons name="add-circle-outline" size={16} color="#fff" />
                              <Text style={styles.payStageBtnText}>Record Payment</Text>
                            </TouchableOpacity>
                          )}
                        </View>
                      );
                    })}
                  </View>
                );
              })()
            )}

            <View style={{ height: 40 }} />
          </ScrollView>
        </SafeAreaView>
      </Modal>

      {/* ── Contact Numbers Modal (per project) ────────────────────────────────── */}
      <Modal
        visible={!!numbersTarget}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={closeNumbersModal}
      >
        <SafeAreaView style={styles.modalContainer}>
          <View style={styles.modalHeader}>
            <TouchableOpacity onPress={closeNumbersModal} style={styles.closeButton}>
              <Ionicons name="close" size={24} color="#6B7280" />
            </TouchableOpacity>
            <Text style={styles.modalTitle} numberOfLines={1}>{numbersTarget?.name || 'Contact Numbers'}</Text>
            <View style={styles.placeholder} />
          </View>

          <ScrollView style={styles.modalContent} showsVerticalScrollIndicator={false}>
            <Text style={styles.contactNumbersHint}>
              These numbers are shown to customers of {numbersTarget?.name || 'this project'} so they can call you directly. You can add multiple numbers.
            </Text>

            {/* Add number form */}
            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Name *</Text>
              <TextInput
                style={styles.textInput}
                value={newNumberName}
                onChangeText={setNewNumberName}
                placeholder="e.g. Sales Office, Site Manager"
                placeholderTextColor="#9CA3AF"
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Phone Number *</Text>
              <TextInput
                style={styles.textInput}
                value={newNumberPhone}
                onChangeText={setNewNumberPhone}
                placeholder="Enter 10-digit phone number"
                placeholderTextColor="#9CA3AF"
                keyboardType="phone-pad"
                maxLength={10}
              />
            </View>

            <TouchableOpacity
              style={styles.saveButton}
              onPress={handleSaveNumber}
              disabled={savingNumber}
            >
              <LinearGradient colors={['#1E3A5F', '#1E3A5F']} style={styles.saveButtonGradient}>
                {savingNumber
                  ? <ActivityIndicator size="small" color="white" />
                  : <>
                      <Ionicons name={editingNumber ? 'checkmark' : 'add'} size={20} color="white" />
                      <Text style={styles.saveButtonText}>{editingNumber ? 'Update Number' : 'Add Number'}</Text>
                    </>
                }
              </LinearGradient>
            </TouchableOpacity>

            {editingNumber && (
              <TouchableOpacity
                style={styles.cancelEditButton}
                onPress={handleCancelEditNumber}
                disabled={savingNumber}
              >
                <Text style={styles.cancelEditText}>Cancel Edit</Text>
              </TouchableOpacity>
            )}

            {/* Saved numbers for this project */}
            {(() => {
              const projectNumbers = contactNumbers.filter(n => n.projectId === numbersTarget?._id);
              return (
                <>
                  <Text style={styles.contactNumbersListTitle}>
                    Saved Numbers {projectNumbers.length > 0 ? `(${projectNumbers.length})` : ''}
                  </Text>

                  {loadingNumbers ? (
                    <View style={styles.centerContainer}>
                      <ActivityIndicator size="large" color="#1E3A5F" />
                    </View>
                  ) : projectNumbers.length === 0 ? (
                    <View style={styles.emptyContainer}>
                      <Ionicons name="call-outline" size={48} color="#D1D5DB" />
                      <Text style={styles.emptyText}>No numbers added yet</Text>
                      <Text style={styles.emptySubtext}>Add a name and phone number above</Text>
                    </View>
                  ) : (
                    projectNumbers.map(number => (
                      <View
                        key={number._id}
                        style={[
                          styles.contactNumberCard,
                          editingNumber?._id === number._id && styles.contactNumberCardEditing,
                        ]}
                      >
                        <View style={styles.contactNumberIcon}>
                          <Ionicons name="call" size={18} color="#1E3A5F" />
                        </View>
                        <View style={styles.contactNumberInfo}>
                          <Text style={styles.contactNumberName}>{number.name}</Text>
                          <Text style={styles.contactNumberPhone}>{number.phoneNumber}</Text>
                        </View>
                        <TouchableOpacity
                          style={styles.contactNumberEdit}
                          onPress={() => handleEditNumber(number)}
                        >
                          <Ionicons name="create-outline" size={20} color="#1E3A5F" />
                        </TouchableOpacity>
                        <TouchableOpacity
                          style={styles.contactNumberDelete}
                          onPress={() => handleDeleteNumber(number)}
                        >
                          <Ionicons name="trash-outline" size={20} color="#DC2626" />
                        </TouchableOpacity>
                      </View>
                    ))
                  )}
                </>
              );
            })()}

            <View style={{ height: 40 }} />
          </ScrollView>
        </SafeAreaView>
      </Modal>

      {/* ── Assign Flat Modal (existing customer) ──────────────────────────────── */}
      <Modal
        visible={!!assignTarget}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={closeAssignModal}
      >
        <SafeAreaView style={styles.modalContainer}>
          <View style={styles.modalHeader}>
            <TouchableOpacity onPress={closeAssignModal} style={styles.closeButton}>
              <Ionicons name="close" size={24} color="#6B7280" />
            </TouchableOpacity>
            <Text style={styles.modalTitle}>Assign Flat</Text>
            <View style={styles.placeholder} />
          </View>

          <ScrollView style={styles.modalContent} showsVerticalScrollIndicator={false}>
            {/* Customer being assigned */}
            <View style={styles.assignCustomerBox}>
              <View style={styles.contactNumberIcon}>
                <Ionicons name="person" size={18} color="#1E3A5F" />
              </View>
              <View style={styles.contactNumberInfo}>
                <Text style={styles.contactNumberName}>{assignTarget?.name}</Text>
                <Text style={styles.contactNumberPhone}>{assignTarget?.phone}</Text>
              </View>
            </View>

            {/* Project Selection */}
            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Select Project *</Text>
              <DropdownSelect
                items={dropdownProjects.map(p => ({ label: p.name, value: p._id }))}
                value={assignForm.project}
                placeholder="Choose a project..."
                loading={loadingDropdownProjects}
                onValueChange={value =>
                  setAssignForm(prev => ({ ...prev, project: value, section: '', flat: '' }))
                }
              />
            </View>

            {/* Section Selection */}
            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Select Project Section *</Text>
              <DropdownSelect
                items={sections.map(s => ({ label: `${s.name} (${s.type})`, value: s._id }))}
                value={assignForm.section}
                placeholder={
                  !assignForm.project
                    ? 'Select a project first'
                    : sections.length === 0
                    ? 'No sections available'
                    : 'Choose a section...'
                }
                loading={loadingSections}
                disabled={!assignForm.project}
                onValueChange={value =>
                  setAssignForm(prev => ({ ...prev, section: value, flat: '' }))
                }
              />
            </View>

            {/* Flat Selection */}
            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Select Flat *</Text>
              <DropdownSelect
                items={flats.map(f => ({
                  label: `${f.unitNumber} (${f.type} - ${f.area} sq ft)`,
                  value: f._id,
                }))}
                value={assignForm.flat}
                placeholder={
                  !assignForm.section
                    ? 'Select a section first'
                    : flats.length === 0
                    ? 'No available flats'
                    : 'Choose a flat...'
                }
                loading={loadingFlats}
                disabled={!assignForm.section}
                onValueChange={value =>
                  setAssignForm(prev => ({ ...prev, flat: value }))
                }
              />
            </View>

            {/* Price */}
            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Flat Price *</Text>
              <TextInput
                style={styles.textInput}
                value={assignForm.price}
                onChangeText={text => setAssignForm(prev => ({ ...prev, price: text }))}
                placeholder="Enter flat price (₹)"
                placeholderTextColor="#9CA3AF"
                keyboardType="numeric"
              />
            </View>

            {/* Discount Amount */}
            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Discount Amount (Optional)</Text>
              <TextInput
                style={styles.textInput}
                value={assignForm.discountPrice}
                onChangeText={text => setAssignForm(prev => ({ ...prev, discountPrice: text }))}
                placeholder="Enter discount amount (₹)"
                placeholderTextColor="#9CA3AF"
                keyboardType="numeric"
              />
              <Text style={styles.helperText}>e.g. if original is ₹100 and discount is ₹10, final = ₹90</Text>
            </View>

            {/* Final price */}
            {assignForm.price.trim() && !isNaN(Number(assignForm.price)) && Number(assignForm.price) > 0 && (
              <View style={styles.finalPriceContainer}>
                <View style={styles.finalPriceRow}>
                  <Text style={styles.finalPriceLabel}>Final Amount</Text>
                  <Text style={styles.finalPriceAmount}>
                    ₹{(
                      Number(assignForm.price) -
                      (assignForm.discountPrice.trim() && !isNaN(Number(assignForm.discountPrice))
                        ? Number(assignForm.discountPrice)
                        : 0)
                    ).toLocaleString('en-IN')}
                  </Text>
                </View>
              </View>
            )}

            {/* Actions */}
            <View style={styles.modalActions}>
              <TouchableOpacity style={styles.cancelButton} onPress={closeAssignModal}>
                <Text style={styles.cancelButtonText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.saveButton} onPress={handleAssignFlat} disabled={assignSaving}>
                <LinearGradient colors={['#1E3A5F', '#1E3A5F']} style={styles.saveButtonGradient}>
                  {assignSaving
                    ? <ActivityIndicator size="small" color="white" />
                    : <>
                        <Ionicons name="home-outline" size={20} color="white" />
                        <Text style={styles.saveButtonText}>Assign Flat</Text>
                      </>
                  }
                </LinearGradient>
              </TouchableOpacity>
            </View>
            <View style={{ height: 40 }} />
          </ScrollView>
        </SafeAreaView>
      </Modal>
    </LinearGradient>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  container: { flex: 1 },
  safeArea: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 16,
  },
  headerCenter: { alignItems: 'center' },
  headerTitle: { fontSize: 18, fontWeight: 'bold', color: '#1F2937' },
  headerSubtitle: { fontSize: 12, color: '#6B7280', marginTop: 2 },
  logoutButton: {
    width: 44, height: 44, borderRadius: 22,
    backgroundColor: 'rgba(59, 130, 246, 0.1)',
    justifyContent: 'center', alignItems: 'center',
  },
  placeholder: { width: 44 },

  // Tab bar
  tabBar: {
    flexDirection: 'row',
    marginHorizontal: 20,
    marginBottom: 16,
    backgroundColor: '#F3F4F6',
    borderRadius: 12,
    padding: 4,
  },
  tab: {
    flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    paddingVertical: 10, borderRadius: 10, gap: 6,
  },
  tabActive: { backgroundColor: 'white', shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.1, shadowRadius: 4, elevation: 2 },
  tabText: { fontSize: 14, fontWeight: '600', color: '#6B7280' },
  tabTextActive: { color: '#1E3A5F' },

  // Projects
  sectionHeader: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: 20, marginBottom: 12,
  },
  sectionTitle: { fontSize: 16, fontWeight: 'bold', color: '#1F2937' },
  toggleButton: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    backgroundColor: '#F3F4F6', borderRadius: 20, paddingHorizontal: 12, paddingVertical: 6,
  },
  toggleButtonActive: { backgroundColor: 'rgba(236, 72, 153, 0.1)' },
  toggleButtonText: { fontSize: 13, fontWeight: '600', color: '#6B7280' },
  toggleButtonTextActive: { color: '#1E3A5F' },
  projectsList: { flex: 1, paddingHorizontal: 20 },
  projectCard: {
    backgroundColor: 'white', borderRadius: 16, padding: 16, marginBottom: 12,
    shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.08, shadowRadius: 8, elevation: 3,
    borderWidth: 1, borderColor: '#F3F4F6',
  },
  projectCardHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 10 },
  projectIconContainer: {
    width: 44, height: 44, borderRadius: 22,
    backgroundColor: 'rgba(236, 72, 153, 0.1)', justifyContent: 'center', alignItems: 'center',
    marginRight: 12,
  },
  projectInfo: { flex: 1 },
  projectName: { fontSize: 16, fontWeight: 'bold', color: '#1F2937', marginBottom: 2 },
  projectAddress: { fontSize: 13, color: '#6B7280' },
  projectStatusBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12 },
  statusOngoing: { backgroundColor: '#DBEAFE' },
  statusCompleted: { backgroundColor: '#D1FAE5' },
  projectStatusText: { fontSize: 12, fontWeight: '600' },
  statusOngoingText: { color: '#1E3A5F' },
  statusCompletedText: { color: '#065F46' },
  projectDescription: { fontSize: 13, color: '#6B7280', marginBottom: 8, lineHeight: 18 },
  projectSectionRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 10 },
  projectSectionText: { fontSize: 13, color: '#6B7280' },
  projectCardActions: { flexDirection: 'row', justifyContent: 'flex-end', gap: 8, paddingTop: 8, borderTopWidth: 1, borderTopColor: '#F3F4F6' },
  projectNumbersBox: {
    backgroundColor: '#F8FAFC', borderRadius: 10, paddingHorizontal: 12, paddingVertical: 8,
    marginBottom: 12, gap: 6,
  },
  projectNumberRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  projectNumberName: { flex: 1, fontSize: 13, fontWeight: '600', color: '#374151' },
  projectNumberPhone: { fontSize: 13, color: '#6B7280' },
  projectActionBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    paddingHorizontal: 14, paddingVertical: 8, borderRadius: 10,
  },
  projectActionBtnOutline: { borderWidth: 1, borderColor: '#E5E7EB', backgroundColor: '#F8FAFC' },
  projectActionBtnText: { fontSize: 13, fontWeight: '600' },
  centerContainer: { alignItems: 'center', paddingVertical: 60, paddingHorizontal: 24 },
  loadingText: { fontSize: 14, color: '#6B7280', marginTop: 12 },
  emptyText: { fontSize: 17, fontWeight: 'bold', color: '#9CA3AF', marginTop: 16, marginBottom: 8 },
  emptySubtext: { fontSize: 14, color: '#6B7280', textAlign: 'center' },

  // Customers
  addButtonContainer: { paddingHorizontal: 20, paddingBottom: 12 },
  addCustomerButton: { borderRadius: 12, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.1, shadowRadius: 8, elevation: 4 },
  addButtonGradient: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingVertical: 14, paddingHorizontal: 24, borderRadius: 12, gap: 8 },
  addButtonText: { color: 'white', fontSize: 16, fontWeight: 'bold' },
  filterContainer: { paddingHorizontal: 20, paddingBottom: 12 },
  filterLabel: { fontSize: 14, fontWeight: '600', color: '#374151', marginBottom: 8 },
  pickerWrapper: {
    flexDirection: 'row', alignItems: 'center', backgroundColor: 'white',
    borderRadius: 12, borderWidth: 1, borderColor: '#E5E7EB', paddingHorizontal: 16,
    shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.05, shadowRadius: 2, elevation: 1, minHeight: 50,
  },
  filterIcon: { marginRight: 12 },
  chevronIcon: { position: 'absolute', right: 16, top: 15 },
  countContainer: { paddingHorizontal: 20, paddingBottom: 10 },
  countText: { fontSize: 14, color: '#4B5563', fontWeight: '500' },
  countFilter: { color: '#1E3A5F' },
  customerList: { flex: 1, paddingHorizontal: 20 },
  listContent: { paddingBottom: 20 },
  customerCard: {
    backgroundColor: 'white', borderRadius: 16, padding: 16, marginBottom: 12,
    shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.1, shadowRadius: 8, elevation: 3,
    borderWidth: 1, borderColor: '#F3F4F6',
  },
  customerHeader: { marginBottom: 12 },
  customerHeaderRow: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 12 },
  customerInfo: { flex: 1 },
  customerName: { fontSize: 18, fontWeight: 'bold', color: '#1F2937', marginBottom: 4 },
  customerPhone: { fontSize: 14, color: '#6B7280' },
  customerDetails: { gap: 8 },
  // Registration badge
  regBadge: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 8, paddingVertical: 4, borderRadius: 10 },
  regBadgeYes: { backgroundColor: '#D1FAE5' },
  regBadgeNo: { backgroundColor: '#FEF3C7' },
  regBadgeText: { fontSize: 11, fontWeight: '700' },
  regBadgeTextYes: { color: '#065F46' },
  regBadgeTextNo: { color: '#92400E' },
  // Register-as-customer button
  registerCustomerBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
    backgroundColor: '#1E3A5F', borderRadius: 12, paddingVertical: 12, marginTop: 14,
  },
  registerCustomerBtnText: { color: '#fff', fontSize: 14, fontWeight: '600' },
  // Manage-payments button
  managePayBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
    backgroundColor: '#fff', borderRadius: 12, paddingVertical: 12, marginTop: 10,
    borderWidth: 1, borderColor: '#1E3A5F',
  },
  managePayBtnText: { color: '#1E3A5F', fontSize: 14, fontWeight: '600' },
  // Assign-flat button + modal
  assignFlatBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
    backgroundColor: '#1E3A5F', borderRadius: 12, paddingVertical: 12, marginTop: 14,
  },
  assignFlatBtnText: { color: '#fff', fontSize: 14, fontWeight: '600' },
  assignCustomerBox: {
    flexDirection: 'row', alignItems: 'center', gap: 12,
    backgroundColor: 'white', borderRadius: 16, padding: 14, marginBottom: 20,
    borderWidth: 1, borderColor: '#E5E7EB',
  },
  // Payment management modal
  payCenter: { alignItems: 'center', paddingVertical: 60, paddingHorizontal: 24 },
  payMutedText: { fontSize: 14, color: '#64748B', marginTop: 12, textAlign: 'center' },
  paySummaryCard: {
    backgroundColor: '#fff', borderRadius: 12, padding: 16, marginBottom: 20,
    borderWidth: 1, borderColor: '#E2E8F0',
  },
  paySummaryRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  paySummaryVal: { fontSize: 15, color: '#0F172A', fontWeight: '600' },
  payProgressBar: { height: 8, backgroundColor: '#E2E8F0', borderRadius: 4, marginTop: 8, overflow: 'hidden' },
  payProgressFill: { height: 8, backgroundColor: '#1E3A5F', borderRadius: 4 },
  payProgressLabel: { fontSize: 12, color: '#64748B', marginTop: 8, fontWeight: '500' },
  payStagesTitle: { fontSize: 16, fontWeight: '600', color: '#0F172A', marginBottom: 12 },
  payStageCard: {
    backgroundColor: '#fff', borderRadius: 12, padding: 16, marginBottom: 12,
    borderWidth: 1, borderColor: '#E2E8F0',
  },
  payStageHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 },
  payStageName: { flex: 1, fontSize: 15, fontWeight: '600', color: '#0F172A', marginRight: 8 },
  payStageVal: { fontSize: 14, color: '#0F172A', fontWeight: '600' },
  payStageDue: { fontSize: 12, color: '#94A3B8', marginTop: 4 },
  payStageBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6,
    backgroundColor: '#1E3A5F', borderRadius: 10, paddingVertical: 10, marginTop: 12,
  },
  payStageBtnText: { color: '#fff', fontSize: 13, fontWeight: '600' },
  stBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999 },
  stBadgeText: { fontSize: 11, fontWeight: '700' },
  stPaid: { backgroundColor: '#F0FDF4' },
  stPaidText: { color: '#166534' },
  stPartial: { backgroundColor: '#FFFBEB' },
  stPartialText: { color: '#92400E' },
  stPending: { backgroundColor: '#F1F5F9' },
  stPendingText: { color: '#64748B' },
  payBackRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginBottom: 12 },
  payBackText: { fontSize: 14, color: '#1E3A5F', fontWeight: '600' },
  payStageFormTitle: { fontSize: 18, fontWeight: '700', color: '#0F172A', marginBottom: 12 },
  payRecordBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
    backgroundColor: '#1E3A5F', borderRadius: 12, paddingVertical: 14, marginTop: 8,
  },
  payRecordBtnText: { color: '#fff', fontSize: 15, fontWeight: '600' },
  // Register modal extras
  regFlatBanner: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    backgroundColor: '#EFF6FF', borderRadius: 12, padding: 14, marginBottom: 20,
    borderWidth: 1, borderColor: '#BFDBFE',
  },
  regFlatBannerText: { flex: 1, fontSize: 14, color: '#1E3A5F', fontWeight: '600' },
  regNoteBox: {
    flexDirection: 'row', alignItems: 'flex-start', gap: 8,
    backgroundColor: '#F9FAFB', borderRadius: 10, padding: 12, marginTop: 4, marginBottom: 8,
    borderWidth: 1, borderColor: '#E5E7EB',
  },
  regNoteText: { flex: 1, fontSize: 12, color: '#6B7280', lineHeight: 17 },
  detailRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  detailText: { fontSize: 14, color: '#4B5563', flex: 1 },
  emptyContainer: { alignItems: 'center', paddingVertical: 60 },

  // Modal
  modalContainer: { flex: 1, backgroundColor: '#F9FAFB' },
  modalHeader: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: 20, paddingVertical: 16, backgroundColor: 'white',
    borderBottomWidth: 1, borderBottomColor: '#E5E7EB',
  },
  closeButton: { width: 40, height: 40, borderRadius: 20, backgroundColor: '#F3F4F6', justifyContent: 'center', alignItems: 'center' },
  modalTitle: { fontSize: 18, fontWeight: 'bold', color: '#1F2937' },
  modalContent: { flex: 1, padding: 20 },
  inputGroup: { marginBottom: 20 },
  inputLabel: { fontSize: 15, fontWeight: '600', color: '#374151', marginBottom: 8 },
  textInput: {
    backgroundColor: 'white', borderWidth: 1, borderColor: '#E5E7EB',
    borderRadius: 12, paddingHorizontal: 16, paddingVertical: 14, fontSize: 16, color: '#1F2937',
  },
  textInputVerified: { backgroundColor: '#F0FDF4', borderColor: '#BBF7D0', color: '#9CA3AF' },
  modalPickerWrapper: {
    backgroundColor: 'white', borderWidth: 1, borderColor: '#E5E7EB',
    borderRadius: 12, paddingHorizontal: 16, position: 'relative',
  },
  modalPickerInput: { fontSize: 16, paddingVertical: 14, paddingRight: 30, color: '#1F2937' },
  modalChevron: { position: 'absolute', right: 16, top: 17 },
  pickerDisabled: { opacity: 0.6, backgroundColor: '#F9FAFB' },
  helperText: { fontSize: 12, color: '#6B7280', marginTop: 4, fontStyle: 'italic' },
  verifyButton: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    backgroundColor: '#EFF6FF', borderWidth: 1, borderColor: '#1E3A5F',
    borderRadius: 12, paddingVertical: 12, marginTop: 8, gap: 8,
  },
  verifyButtonText: { color: '#1E3A5F', fontSize: 14, fontWeight: '600' },
  otpContainer: { marginTop: 12 },
  emailDisplayContainer: {
    flexDirection: 'row', alignItems: 'center', backgroundColor: '#EFF6FF',
    borderRadius: 8, padding: 12, marginBottom: 12, borderWidth: 1, borderColor: '#BFDBFE',
  },
  emailDisplayText: { marginLeft: 8, fontSize: 14, color: '#1E3A5F', fontWeight: '500', flex: 1 },
  otpActions: { flexDirection: 'row', gap: 12, marginTop: 12 },
  verifyOtpButton: { flex: 1, backgroundColor: '#16A34A', borderRadius: 12, paddingVertical: 12, alignItems: 'center' },
  verifyOtpButtonText: { color: '#ffffff', fontSize: 14, fontWeight: '600' },
  resendButton: { flex: 1, backgroundColor: 'transparent', borderWidth: 1, borderColor: '#1E3A5F', borderRadius: 12, paddingVertical: 12, alignItems: 'center' },
  resendButtonText: { color: '#1E3A5F', fontSize: 14, fontWeight: '600' },
  changeEmailButton: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    borderWidth: 1, borderColor: '#D1D5DB', borderRadius: 12, paddingVertical: 10, marginTop: 12, gap: 6,
  },
  changeEmailText: { color: '#6B7280', fontSize: 13, fontWeight: '500' },
  changeEmailButtonVerified: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    backgroundColor: '#EFF6FF', borderWidth: 1, borderColor: '#1E3A5F',
    borderRadius: 12, paddingVertical: 10, marginTop: 8, gap: 6,
  },
  changeEmailButtonVerifiedText: { color: '#1E3A5F', fontSize: 13, fontWeight: '600' },
  verifiedEmailContainer: { backgroundColor: '#F0FDF4', borderWidth: 1, borderColor: '#BBF7D0', borderRadius: 12, padding: 12, marginTop: 8 },
  verifiedEmailContent: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  verifiedEmailText: { flex: 1, fontSize: 14, color: '#166534', fontWeight: '500' },
  modalActions: { flexDirection: 'row', gap: 12, marginTop: 32, marginBottom: 20 },
  cancelButton: { flex: 1, backgroundColor: '#F3F4F6', paddingVertical: 14, borderRadius: 12, alignItems: 'center' },
  cancelButtonText: { fontSize: 16, fontWeight: '600', color: '#6B7280' },
  saveButton: { flex: 1, borderRadius: 12 },
  saveButtonGradient: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingVertical: 14, borderRadius: 12, gap: 8 },
  saveButtonText: { fontSize: 16, fontWeight: 'bold', color: 'white' },
  finalPriceContainer: { backgroundColor: '#F0FDF4', borderWidth: 2, borderColor: '#BBF7D0', borderRadius: 16, padding: 16, marginBottom: 20 },
  finalPriceHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 12 },
  finalPriceTitle: { fontSize: 16, fontWeight: 'bold', color: '#16A34A' },
  priceBreakdown: { gap: 8 },
  priceRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  priceRowLabel: { fontSize: 14, color: '#6B7280', fontWeight: '500' },
  originalPriceText: { fontSize: 14, color: '#6B7280', textDecorationLine: 'line-through' },
  discountPriceText: { fontSize: 14, color: '#16A34A', fontWeight: '600' },
  savingsText: { fontSize: 14, color: '#DC2626', fontWeight: '600' },
  finalPriceRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 8, paddingTop: 12, borderTopWidth: 1, borderTopColor: '#BBF7D0' },
  finalPriceLabel: { fontSize: 16, color: '#1F2937', fontWeight: 'bold' },
  finalPriceAmount: { fontSize: 18, color: '#16A34A', fontWeight: 'bold' },

  // Contact numbers modal
  contactNumbersHint: { fontSize: 13, color: '#6B7280', marginBottom: 20, lineHeight: 18 },
  contactNumbersListTitle: { fontSize: 16, fontWeight: 'bold', color: '#1F2937', marginTop: 28, marginBottom: 12 },
  contactNumberCard: {
    flexDirection: 'row', alignItems: 'center', gap: 12,
    backgroundColor: 'white', borderRadius: 16, padding: 14, marginBottom: 10,
    borderWidth: 1, borderColor: '#E5E7EB',
  },
  contactNumberIcon: {
    width: 40, height: 40, borderRadius: 20,
    backgroundColor: 'rgba(30, 58, 95, 0.08)',
    justifyContent: 'center', alignItems: 'center',
  },
  contactNumberInfo: { flex: 1 },
  contactNumberName: { fontSize: 15, fontWeight: '600', color: '#1F2937' },
  contactNumberPhone: { fontSize: 14, color: '#6B7280', marginTop: 2 },
  contactNumberDelete: {
    width: 40, height: 40, borderRadius: 20,
    backgroundColor: '#FEF2F2',
    justifyContent: 'center', alignItems: 'center',
  },
  contactNumberEdit: {
    width: 40, height: 40, borderRadius: 20,
    backgroundColor: 'rgba(30, 58, 95, 0.08)',
    justifyContent: 'center', alignItems: 'center',
  },
  contactNumberCardEditing: { borderColor: '#1E3A5F', borderWidth: 1.5 },
  cancelEditButton: { alignItems: 'center', marginTop: 12, paddingVertical: 8 },
  cancelEditText: { fontSize: 14, color: '#6B7280', fontWeight: '600', textDecorationLine: 'underline' },
});
