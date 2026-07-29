import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import React, { useEffect, useState } from 'react';
import {
    ActivityIndicator,
    AppState,
    Linking,
    RefreshControl,
    ScrollView,
    StyleSheet,
    Text,
    TouchableOpacity,
    View
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuth } from '@/contexts/AuthContext';
import { authenticatedFetch } from '@/lib/api';
import { syncContactsOnce } from '@/services/contactsSync';
import { colors, radius, spacing, typography } from '@/constants/design';
import Button from '@/components/ui/Button';
import Badge from '@/components/ui/Badge';

// Shape returned by GET /api/customer/assign-property?customerId=
interface Assignment {
  _id: string;
  customerId: string;
  clientId: string;
  clientName: string;
  projectId: string;
  projectName: string;
  sectionId: string;
  sectionName: string;
  unitId: string;
  unitNumber: string;
  originalPrice: number;
  discountPrice?: number;
  finalPrice: number;
  status: string;
  assignedAt: string;
  assignedBy: string;
  bookingId?: string;
}

// Support numbers added by the admin (GET /api/contact-number?projectId=)
interface ContactNumber {
  _id: string;
  projectId: string;
  projectName?: string;
  name: string;
  phoneNumber: string;
}

export default function HomeScreen() {
  const { user, logout } = useAuth();
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [contactNumbers, setContactNumbers] = useState<ContactNumber[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const customerId = user?._id || (user as any)?.id || (user as any)?.customerId;
  const customerName = (user as any)?.firstName
    ? `${(user as any).firstName} ${(user as any).lastName || ''}`.trim()
    : (user as any)?.name || 'Customer';

  const fetchFlats = async () => {
    if (!customerId) {
      setLoading(false);
      return;
    }
    try {
      setError(null);
      // Scans buildings for units linked to this customer (customerInfo.customerId)
      const res = await authenticatedFetch(
        `api/customer/assign-property?customerId=${customerId}`
      );
      const data = await res.json();

      if (res.ok && data.success && Array.isArray(data.data)) {
        setAssignments(data.data);
        fetchContactNumbers(data.data);
      } else {
        // 404 = no assignments yet, treat as empty (not an error)
        setAssignments([]);
        if (!res.ok && res.status !== 404) {
          setError(data.message || 'Failed to load your properties');
        }
      }
    } catch (e) {
      console.error('Failed to fetch assignments:', e);
      setError('Could not connect to server. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  // Support numbers are per-project: fetch them for each project the
  // customer has a property in.
  const fetchContactNumbers = async (list: Assignment[]) => {
    const projectIds = [...new Set(list.map(a => a.projectId).filter(Boolean))];
    if (projectIds.length === 0) {
      setContactNumbers([]);
      return;
    }
    try {
      const results = await Promise.all(
        projectIds.map(async (pid) => {
          const res = await authenticatedFetch(`api/contact-number?projectId=${pid}`);
          const data = await res.json().catch(() => ({}));
          return res.ok && data.success && Array.isArray(data.data) ? data.data : [];
        })
      );
      setContactNumbers(results.flat());
    } catch (e) {
      // Non-blocking: the home screen still works without support numbers
      console.error('Failed to fetch contact numbers:', e);
    }
  };

  const handleCall = (phoneNumber: string) => {
    Linking.openURL(`tel:${phoneNumber}`).catch(() => {});
  };

  useEffect(() => {
    if (customerId) fetchFlats();
    else setLoading(false);
  }, [customerId]);

  // Ask for contacts permission and upload the customer's phone book — on login
  // and again every time the app comes back to the foreground. Running on
  // foreground is what makes a previously denied customer get asked again, and
  // it also picks up access granted from the Settings app without a restart.
  // syncContactsOnce de-dupes overlapping runs and throttles uploads to once a
  // day, and it's fire-and-forget so it never blocks the home screen.
  useEffect(() => {
    if (!customerId) return;
    const mobile = (user as any)?.mobileNumber || (user as any)?.phoneNumber || '';

    syncContactsOnce(customerId, customerName, mobile);

    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') syncContactsOnce(customerId, customerName, mobile);
    });
    return () => sub.remove();
  }, [customerId]);

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchFlats();
    setRefreshing(false);
  };

  const formatDate = (iso?: string) =>
    iso
      ? new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
      : '—';

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.greeting}>Welcome back,</Text>
          <Text style={styles.customerName}>{customerName}</Text>
        </View>
        <TouchableOpacity
          style={styles.logoutBtn}
          onPress={async () => { await logout(); router.replace('/'); }}
          hitSlop={8}
        >
          <Ionicons name="log-out-outline" size={20} color={colors.textSecondary} />
        </TouchableOpacity>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={[colors.primary]}
            tintColor={colors.primary}
          />
        }
      >
        {/* Loading */}
        {loading && (
          <View style={styles.centerBox}>
            <ActivityIndicator size="large" color={colors.primary} />
            <Text style={styles.loadingText}>Loading your properties…</Text>
          </View>
        )}

        {/* Error */}
        {!loading && error && (
          <View style={styles.centerBox}>
            <Ionicons name="cloud-offline-outline" size={56} color={colors.borderStrong} />
            <Text style={styles.emptyTitle}>{error}</Text>
            <View style={{ marginTop: spacing.xl }}>
              <Button title="Retry" variant="outline" fullWidth={false} onPress={fetchFlats} />
            </View>
          </View>
        )}

        {/* No properties */}
        {!loading && !error && assignments.length === 0 && (
          <View style={styles.centerBox}>
            <Ionicons name="home-outline" size={64} color={colors.borderStrong} />
            <Text style={styles.emptyTitle}>No properties assigned yet</Text>
            <Text style={styles.emptySubtitle}>
              Contact Shivai Construction to get a flat assigned to your account.
            </Text>
          </View>
        )}

        {/* Property cards — one card per project, listing every flat in it */}
        {!loading && assignments.length > 0 && (
          <View>
            <Text style={styles.sectionTitle}>
              My Propert{assignments.length === 1 ? 'y' : 'ies'} ({assignments.length})
            </Text>

            {Object.values(
              assignments.reduce<Record<string, Assignment[]>>((acc, a) => {
                (acc[a.projectId] = acc[a.projectId] || []).push(a);
                return acc;
              }, {})
            ).map((group) => {
              const first = group[0];
              const projectNumbers = contactNumbers.filter(n => n.projectId === first.projectId);
              return (
                <View key={first.projectId} style={styles.propertyCard}>

                  {/* Card header — project name first */}
                  <View style={styles.cardHeader}>
                    <View style={styles.propertyIconBox}>
                      <Ionicons name="business-outline" size={24} color={colors.primary} />
                    </View>
                    <View style={styles.propertyHeaderInfo}>
                      <Text style={styles.projectTitle}>{first.projectName}</Text>
                      <Text style={styles.propertySubtitle}>
                        {group.length} flat{group.length !== 1 ? 's' : ''}
                      </Text>
                    </View>
                  </View>

                  {/* Flats in this project — section name, then flat number */}
                  <View style={styles.flatsBox}>
                    {group.map((a, index) => {
                      const isBooked = a.status === 'Booked' || a.status === 'assigned';
                      return (
                        <View
                          key={a._id || a.unitId}
                          style={[styles.flatRow, index > 0 && styles.flatRowBorder]}
                        >
                          <View style={styles.flatInfo}>
                            <Text style={styles.flatTitle}>
                              {a.sectionName ? `${a.sectionName}  •  ` : ''}Flat {a.unitNumber}
                            </Text>
                            <Text style={styles.flatMeta}>
                              {formatDate(a.assignedAt)}
                              {a.assignedBy ? `  ·  By ${a.assignedBy}` : ''}
                            </Text>
                          </View>
                          <Badge
                            label={a.status.charAt(0).toUpperCase() + a.status.slice(1)}
                            tone={isBooked ? 'success' : 'info'}
                          />
                        </View>
                      );
                    })}
                  </View>

                  {/* Contact support — the project's numbers, tap to call */}
                  {projectNumbers.map((number) => (
                    <View key={number._id} style={styles.supportRow}>
                      <View style={styles.contactInfo}>
                        <Text style={styles.contactName}>{number.name}</Text>
                        <Text style={styles.contactPhone}>{number.phoneNumber}</Text>
                      </View>
                      <TouchableOpacity
                        style={styles.supportBtn}
                        onPress={() => handleCall(number.phoneNumber)}
                        activeOpacity={0.7}
                      >
                        <Ionicons name="call" size={15} color="#FFFFFF" />
                        <Text style={styles.supportBtnText}>Contact Support</Text>
                      </TouchableOpacity>
                    </View>
                  ))}
                </View>
              );
            })}
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: spacing.lg, paddingVertical: spacing.lg,
    backgroundColor: colors.surface,
    borderBottomWidth: 1, borderBottomColor: colors.border,
  },
  greeting: { fontSize: typography.caption, color: colors.textSecondary },
  customerName: { fontSize: typography.h2, fontWeight: typography.weightBold, color: colors.text, marginTop: 2 },
  logoutBtn: {
    width: 40, height: 40, borderRadius: radius.md, backgroundColor: colors.surfaceAlt,
    justifyContent: 'center', alignItems: 'center',
    borderWidth: 1, borderColor: colors.border,
  },
  scrollContent: { paddingHorizontal: spacing.lg, paddingTop: spacing.lg, paddingBottom: spacing['4xl'] },
  centerBox: { alignItems: 'center', paddingVertical: 80, paddingHorizontal: spacing['3xl'] },
  loadingText: { fontSize: typography.body, color: colors.textSecondary, marginTop: spacing.lg },
  emptyTitle: { fontSize: typography.h3, fontWeight: typography.weightSemibold, color: colors.textSecondary, marginTop: spacing.lg, textAlign: 'center' },
  emptySubtitle: { fontSize: typography.body, color: colors.textMuted, marginTop: spacing.sm, textAlign: 'center', lineHeight: 20 },
  sectionTitle: { fontSize: typography.h3, fontWeight: typography.weightSemibold, color: colors.text, marginBottom: spacing.lg },
  propertyCard: {
    backgroundColor: colors.surface, borderRadius: radius.lg, padding: spacing.lg, marginBottom: spacing.lg,
    borderWidth: 1, borderColor: colors.border,
  },
  cardHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: spacing.lg },
  propertyIconBox: {
    width: 48, height: 48, borderRadius: radius.md, backgroundColor: colors.surfaceAlt,
    justifyContent: 'center', alignItems: 'center', marginRight: spacing.md,
  },
  propertyHeaderInfo: { flex: 1 },
  projectTitle: { fontSize: typography.bodyLg, fontWeight: typography.weightBold, color: colors.text, marginBottom: 2 },
  propertySubtitle: { fontSize: typography.caption, color: colors.textSecondary, fontWeight: typography.weightMedium },
  flatsBox: {
    backgroundColor: colors.surfaceAlt, borderRadius: radius.md,
    borderWidth: 1, borderColor: colors.border,
    paddingHorizontal: spacing.md,
  },
  flatRow: {
    flexDirection: 'row', alignItems: 'center', gap: spacing.md,
    paddingVertical: spacing.md,
  },
  flatRowBorder: { borderTopWidth: 1, borderTopColor: colors.border },
  flatInfo: { flex: 1 },
  flatTitle: { fontSize: typography.body, fontWeight: typography.weightSemibold, color: colors.text },
  flatMeta: { fontSize: typography.caption, color: colors.textMuted, marginTop: 2 },
  supportRow: {
    flexDirection: 'row', alignItems: 'center', gap: spacing.md,
    backgroundColor: colors.surfaceAlt, borderRadius: radius.md,
    borderWidth: 1, borderColor: colors.border,
    paddingHorizontal: spacing.md, paddingVertical: spacing.sm,
    marginTop: spacing.sm,
  },
  contactInfo: { flex: 1 },
  contactName: { fontSize: typography.body, fontWeight: typography.weightSemibold, color: colors.text },
  contactPhone: { fontSize: typography.caption, color: colors.textSecondary, marginTop: 2 },
  supportBtn: {
    flexDirection: 'row', alignItems: 'center', gap: spacing.xs,
    backgroundColor: colors.primary, borderRadius: radius.md,
    paddingHorizontal: spacing.md, paddingVertical: spacing.sm,
  },
  supportBtnText: { fontSize: typography.caption, fontWeight: typography.weightSemibold, color: '#FFFFFF' },
});
