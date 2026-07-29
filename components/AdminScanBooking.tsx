import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { CameraView, useCameraPermissions } from 'expo-camera';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
    ActivityIndicator,
    Alert,
    ScrollView,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import RNPickerSelect from 'react-native-picker-select';
import { toast } from 'sonner-native';
import { useAuth } from '@/contexts/AuthContext';
import { authenticatedFetch } from '@/lib/api';
import { colors, radius, spacing, typography } from '@/constants/design';
import Button from '@/components/ui/Button';

interface Section {
  _id: string;
  name: string;
  sectionId?: string; // the underlying Building _id
}
interface Project {
  _id: string;
  name: string;
  section?: Section[];
}
interface Unit {
  _id: string;
  unitNumber: string;
  status: string;
}

type Step = 'scan' | 'select';

export default function AdminScanBooking() {
  const { user } = useAuth();
  const CLIENT_ID = user?.clientId || user?._id || user?.id;
  const adminName =
    `${user?.firstName || ''} ${user?.lastName || ''}`.trim() || user?.name || 'Admin';

  const [permission, requestPermission] = useCameraPermissions();
  const [step, setStep] = useState<Step>('scan');
  const scannedRef = useRef(false);

  // Scanned customer
  const [customerId, setCustomerId] = useState('');
  const [customerName, setCustomerName] = useState('');

  // Selection data
  const [projects, setProjects] = useState<Project[]>([]);
  const [sections, setSections] = useState<Section[]>([]);
  const [flats, setFlats] = useState<Unit[]>([]);
  const [selectedProject, setSelectedProject] = useState('');
  const [selectedSection, setSelectedSection] = useState('');
  const [selectedFlat, setSelectedFlat] = useState('');

  const [loadingProjects, setLoadingProjects] = useState(false);
  const [loadingFlats, setLoadingFlats] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // ── Load projects once we reach the selection step ──────────────────────────
  const fetchProjects = useCallback(async () => {
    if (!CLIENT_ID) return;
    setLoadingProjects(true);
    try {
      const res = await authenticatedFetch(`api/project?clientId=${CLIENT_ID}`);
      const data = await res.json();
      if (data.success && Array.isArray(data.data?.projects)) {
        setProjects(data.data.projects);
      } else {
        setProjects([]);
      }
    } catch {
      toast.error('Failed to load projects');
    } finally {
      setLoadingProjects(false);
    }
  }, [CLIENT_ID]);

  useEffect(() => {
    if (step === 'select') fetchProjects();
  }, [step, fetchProjects]);

  // ── QR scan handler ─────────────────────────────────────────────────────────
  const handleScanned = async ({ data }: { data: string }) => {
    if (scannedRef.current) return;
    scannedRef.current = true;

    let id = '';
    try {
      const parsed = JSON.parse(data);
      id = parsed.customerId || parsed.customerID || '';
    } catch {
      // Fall back to treating the raw payload as the customer id.
      id = (data || '').trim();
    }

    if (!id) {
      Alert.alert('Invalid QR', 'This QR code is not a valid customer code.', [
        { text: 'Try Again', onPress: () => { scannedRef.current = false; } },
      ]);
      return;
    }

    setCustomerId(id);

    // Best-effort: fetch the customer's name for display. Never blocks booking.
    try {
      const res = await authenticatedFetch(`api/customer/register?customerId=${id}`);
      const cd = await res.json();
      if (res.ok && cd.success && cd.data?.name) setCustomerName(cd.data.name);
    } catch {
      /* ignore */
    }

    setStep('select');
  };

  // ── Project → sections (auto-select if only one) ────────────────────────────
  const onProjectChange = (projectId: string) => {
    setSelectedProject(projectId);
    setSelectedSection('');
    setSelectedFlat('');
    setFlats([]);

    const project = projects.find((p) => p._id === projectId);
    const secs = project?.section && Array.isArray(project.section) ? project.section : [];
    setSections(secs);

    // Auto-select the section when there's exactly one.
    if (secs.length === 1) {
      onSectionChange(secs[0]._id, secs);
    }
  };

  // ── Section → available flats ────────────────────────────────────────────────
  const onSectionChange = async (sectionId: string, secsOverride?: Section[]) => {
    setSelectedSection(sectionId);
    setSelectedFlat('');
    setFlats([]);
    if (!sectionId) return;

    const secs = secsOverride || sections;
    const section = secs.find((s) => s._id === sectionId);
    const buildingId = section?.sectionId || section?._id;
    if (!buildingId) return;

    setLoadingFlats(true);
    try {
      const res = await authenticatedFetch(`api/building?id=${buildingId}`);
      const data = await res.json();
      const available: Unit[] = [];
      if (data.success && data.data?.floors) {
        for (const floor of data.data.floors) {
          for (const unit of floor.units || []) {
            if (unit.status === 'Available') {
              available.push({ _id: unit._id, unitNumber: unit.unitNumber, status: unit.status });
            }
          }
        }
      }
      setFlats(available);
      if (available.length === 0) toast.error('No available flats in this section');
    } catch {
      toast.error('Failed to load flats');
    } finally {
      setLoadingFlats(false);
    }
  };

  // ── Confirm booking (no price) ───────────────────────────────────────────────
  const handleBook = async () => {
    if (!selectedProject) { toast.error('Please select a project'); return; }
    if (!selectedSection) { toast.error('Please select a section'); return; }
    if (!selectedFlat) { toast.error('Please select a flat'); return; }

    const project = projects.find((p) => p._id === selectedProject);
    const section = sections.find((s) => s._id === selectedSection);
    const flat = flats.find((f) => f._id === selectedFlat);
    const buildingId = section?.sectionId || section?._id;

    setSubmitting(true);
    try {
      const res = await authenticatedFetch('api/customer/assign-property', {
        method: 'POST',
        body: JSON.stringify({
          customerId,
          clientId: CLIENT_ID,
          clientName: 'Shivai Construction',
          projectId: selectedProject,
          projectName: project?.name || '',
          sectionId: buildingId, // assign-property looks this up as a Building
          sectionName: section?.name || '',
          unitId: selectedFlat,
          unitNumber: flat?.unitNumber || '',
          assignedBy: adminName,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.message || 'Failed to book flat');
      }

      Alert.alert(
        'Booked Successfully',
        `Flat ${flat?.unitNumber || ''} has been booked for ${customerName || 'the customer'}.`,
        [{ text: 'Done', onPress: () => router.back() }]
      );
    } catch (err: any) {
      toast.error(err.message || 'Failed to book flat');
    } finally {
      setSubmitting(false);
    }
  };

  const pickerStyle = {
    inputIOS: { fontSize: 16, paddingVertical: 14, paddingHorizontal: spacing.md, color: colors.text },
    inputAndroid: { fontSize: 16, paddingVertical: 10, paddingHorizontal: spacing.md, color: colors.text },
    placeholder: { color: colors.textMuted, fontSize: 16 },
    iconContainer: { top: 16, right: 14 },
  };

  // ── Render: header ────────────────────────────────────────────────────────────
  const Header = (
    <View style={styles.header}>
      <TouchableOpacity style={styles.backButton} onPress={() => router.back()} hitSlop={8}>
        <Ionicons name="chevron-back" size={24} color={colors.text} />
      </TouchableOpacity>
      <Text style={styles.headerTitle}>{step === 'scan' ? 'Scan Customer QR' : 'Book a Flat'}</Text>
      <View style={styles.placeholder} />
    </View>
  );

  // ── Render: SCAN step ─────────────────────────────────────────────────────────
  if (step === 'scan') {
    return (
      <SafeAreaView style={styles.container}>
        {Header}
        <View style={styles.scanBody}>
          {!permission ? (
            <ActivityIndicator size="large" color={colors.primary} />
          ) : !permission.granted ? (
            <View style={styles.permissionBox}>
              <Ionicons name="camera-outline" size={48} color={colors.textSecondary} />
              <Text style={styles.permissionTitle}>Camera access needed</Text>
              <Text style={styles.permissionText}>
                Allow camera access to scan the customer&apos;s registration QR code.
              </Text>
              <Button title="Grant Camera Access" icon="camera-outline" onPress={requestPermission} />
            </View>
          ) : (
            <>
              <View style={styles.cameraWrap}>
                <CameraView
                  style={StyleSheet.absoluteFill}
                  facing="back"
                  barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
                  onBarcodeScanned={handleScanned}
                />
                <View style={styles.scanFrame} />
              </View>
              <Text style={styles.scanHint}>Point the camera at the customer&apos;s QR code</Text>
            </>
          )}
        </View>
      </SafeAreaView>
    );
  }

  // ── Render: SELECT step ───────────────────────────────────────────────────────
  return (
    <SafeAreaView style={styles.container}>
      {Header}
      <ScrollView contentContainerStyle={styles.selectBody} keyboardShouldPersistTaps="handled">
        <View style={styles.customerCard}>
          <Ionicons name="person-circle-outline" size={28} color={colors.primary} />
          <View style={{ flex: 1 }}>
            <Text style={styles.customerName}>{customerName || 'Customer'}</Text>
            <Text style={styles.customerId}>ID: {customerId}</Text>
          </View>
          <Ionicons name="checkmark-circle" size={22} color={colors.success} />
        </View>

        {loadingProjects ? (
          <ActivityIndicator size="large" color={colors.primary} style={{ marginTop: spacing['3xl'] }} />
        ) : (
          <>
            {/* Project */}
            <Text style={styles.label}>Project</Text>
            <View style={styles.pickerWrap}>
              <RNPickerSelect
                onValueChange={onProjectChange}
                value={selectedProject}
                items={projects.map((p) => ({ label: p.name, value: p._id }))}
                placeholder={{ label: 'Select a project', value: '' }}
                style={pickerStyle}
                useNativeAndroidPickerStyle={false}
                Icon={() => <Ionicons name="chevron-down" size={20} color={colors.textMuted} />}
              />
            </View>

            {/* Section (auto-selected when only one) */}
            <Text style={styles.label}>Project Section</Text>
            <View style={[styles.pickerWrap, !selectedProject && styles.pickerDisabled]}>
              <RNPickerSelect
                onValueChange={(v) => onSectionChange(v)}
                value={selectedSection}
                disabled={!selectedProject}
                items={sections.map((s) => ({ label: s.name, value: s._id }))}
                placeholder={{ label: 'Select a section', value: '' }}
                style={pickerStyle}
                useNativeAndroidPickerStyle={false}
                Icon={() => <Ionicons name="chevron-down" size={20} color={colors.textMuted} />}
              />
            </View>
            {sections.length === 1 && !!selectedSection && (
              <Text style={styles.autoNote}>Only one section — selected automatically.</Text>
            )}

            {/* Flat */}
            <Text style={styles.label}>Flat Number</Text>
            <View style={[styles.pickerWrap, !selectedSection && styles.pickerDisabled]}>
              {loadingFlats ? (
                <ActivityIndicator color={colors.primary} style={{ paddingVertical: 14 }} />
              ) : (
                <RNPickerSelect
                  onValueChange={setSelectedFlat}
                  value={selectedFlat}
                  disabled={!selectedSection || flats.length === 0}
                  items={flats.map((f) => ({ label: f.unitNumber, value: f._id }))}
                  placeholder={{ label: 'Select a flat', value: '' }}
                  style={pickerStyle}
                  useNativeAndroidPickerStyle={false}
                  Icon={() => <Ionicons name="chevron-down" size={20} color={colors.textMuted} />}
                />
              )}
            </View>

            <View style={{ marginTop: spacing['2xl'] }}>
              <Button
                title="Book Flat"
                icon="checkmark-circle-outline"
                loading={submitting}
                onPress={handleBook}
              />
            </View>
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  backButton: { width: 36, height: 36, justifyContent: 'center', alignItems: 'flex-start' },
  headerTitle: { fontSize: typography.h3, fontWeight: typography.weightSemibold, color: colors.text },
  placeholder: { width: 36 },

  scanBody: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: spacing['2xl'] },
  cameraWrap: {
    width: '100%',
    aspectRatio: 1,
    borderRadius: radius.xl,
    overflow: 'hidden',
    backgroundColor: '#000',
  },
  scanFrame: {
    position: 'absolute',
    top: '15%',
    left: '15%',
    right: '15%',
    bottom: '15%',
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.9)',
    borderRadius: radius.lg,
  },
  scanHint: { marginTop: spacing['2xl'], fontSize: typography.body, color: colors.textSecondary, textAlign: 'center' },
  permissionBox: { alignItems: 'center', gap: spacing.md },
  permissionTitle: { fontSize: typography.h3, fontWeight: typography.weightBold, color: colors.text, marginTop: spacing.md },
  permissionText: { fontSize: typography.body, color: colors.textSecondary, textAlign: 'center', marginBottom: spacing.lg },

  selectBody: { padding: spacing['2xl'], paddingBottom: spacing['4xl'] },
  customerCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    backgroundColor: colors.surfaceAlt,
    borderRadius: radius.lg,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: spacing['2xl'],
  },
  customerName: { fontSize: typography.body, fontWeight: typography.weightBold, color: colors.text },
  customerId: { fontSize: typography.caption, color: colors.textMuted, marginTop: 2 },
  label: { fontSize: typography.caption, fontWeight: typography.weightSemibold, color: colors.textSecondary, marginBottom: spacing.sm, marginTop: spacing.lg },
  pickerWrap: {
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    justifyContent: 'center',
  },
  pickerDisabled: { opacity: 0.5 },
  autoNote: { fontSize: typography.small, color: colors.success, marginTop: spacing.xs },
});
