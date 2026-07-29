import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { File, Paths } from 'expo-file-system';
import React, { useEffect, useState } from 'react';
import {
    ActivityIndicator,
    Alert,
    ScrollView,
    StyleSheet,
    Text,
    View
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { authenticatedFetch } from '@/lib/api';
import { colors, palette, radius, spacing, typography } from '@/constants/design';
import Button from '@/components/ui/Button';
import Badge from '@/components/ui/Badge';
import ScreenHeader from '@/components/ui/ScreenHeader';

export const unstable_settings = { headerShown: false };

interface Assignment {
  _id: string;
  customerId: string;
  clientId?: string;
  projectId: string;
  projectName: string;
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

function DetailRow({
  icon, label, value, isLast = false, valueStyle = {},
}: {
  icon: string; label: string; value: string; isLast?: boolean; valueStyle?: any;
}) {
  return (
    <View style={[styles.detailRow, !isLast && styles.detailRowBorder]}>
      <View style={styles.detailLabel}>
        <Ionicons name={icon as any} size={18} color={colors.textMuted} />
        <Text style={styles.labelText}>{label}</Text>
      </View>
      <Text style={[styles.valueText, valueStyle]}>{value}</Text>
    </View>
  );
}

export default function FlatDetailsScreen() {
  const params = useLocalSearchParams();
  const raw = (params.assignment || params.flat) as string | undefined;
  const assignment: Assignment | null = raw ? JSON.parse(raw) : null;

  const [registry, setRegistry] = useState<any>(null);
  const [payment, setPayment] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [generatingPdf, setGeneratingPdf] = useState(false);

  const bookingId = assignment?.bookingId;
  const unitId = assignment?.unitId;

  const fetchDetails = async () => {
    if (!bookingId && !unitId) { setLoading(false); return; }
    try {
      // Registry
      try {
        const q = bookingId ? `bookingId=${bookingId}` : '';
        if (q) {
          const rRes = await authenticatedFetch(`api/customer/registry?${q}`);
          const rData = await rRes.json();
          if (rRes.ok && rData.success) setRegistry(rData.data);
        }
      } catch { /* registry not found */ }

      // Payment schedule (by bookingId, fallback to unitId)
      try {
        const q = bookingId ? `bookingId=${bookingId}` : `unitId=${unitId}`;
        const pRes = await authenticatedFetch(`api/customer/payment-schedule?${q}`);
        const pData = await pRes.json();
        if (pRes.ok && pData.success) setPayment(pData.data);
      } catch { /* payment not found */ }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDetails();
  }, [bookingId, unitId]);

  if (!assignment) {
    return (
      <SafeAreaView style={[styles.container, { justifyContent: 'center', alignItems: 'center' }]}>
        <Text style={{ color: colors.textSecondary }}>No flat data found.</Text>
        <View style={{ marginTop: spacing.lg }}>
          <Button title="Go Back" variant="outline" fullWidth={false} onPress={() => router.back()} />
        </View>
      </SafeAreaView>
    );
  }

  const formatCurrency = (a?: number) => (a != null ? `₹${a.toLocaleString('en-IN')}` : '—');
  const formatDate = (iso?: string) =>
    iso ? new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' }) : '—';

  const registryDone = !!registry && ['submitted', 'verified', 'approved'].includes(registry.status);
  const paymentDone = !!payment && (payment.paymentStages?.length > 0 || payment.termsAccepted);

  const hasDiscount = assignment.discountPrice != null && assignment.discountPrice > 0;
  const totalPaid = payment?.totalPaid ?? 0;
  const totalPending = payment?.totalPending ?? assignment.finalPrice;

  // ── PDF generation ──────────────────────────────────────────────────────────
  const buildHtml = () => {
    const stageRows = (payment?.paymentStages || [])
      .map(
        (s: any) => `
          <tr>
            <td>${s.stageLabel || s.stageName}</td>
            <td style="text-align:center">${s.percentage}%</td>
            <td style="text-align:right">₹${Number(s.amount || 0).toLocaleString('en-IN')}</td>
            <td style="text-align:center">${s.dueDate ? new Date(s.dueDate).toLocaleDateString('en-GB') : '-'}</td>
            <td style="text-align:center">${s.status || 'pending'}</td>
          </tr>`
      )
      .join('');

    return `
      <html><head><meta name="viewport" content="width=device-width, initial-scale=1.0"/>
      <style>
        body { font-family: -apple-system, Helvetica, Arial, sans-serif; color: ${palette.ink}; padding: 24px; }
        h1 { color: ${palette.navy}; margin-bottom: 4px; }
        h2 { color: ${palette.navy}; border-bottom: 2px solid ${palette.slate200}; padding-bottom: 4px; margin-top: 24px; }
        .muted { color: ${palette.slate500}; font-size: 12px; }
        .row { display: flex; justify-content: space-between; padding: 6px 0; border-bottom: 1px solid ${palette.slate100}; }
        .label { color: ${palette.slate500}; }
        .val { font-weight: 600; }
        table { width: 100%; border-collapse: collapse; margin-top: 8px; font-size: 12px; }
        th, td { border: 1px solid ${palette.slate200}; padding: 6px 8px; }
        th { background: ${palette.slate100}; color: ${palette.navy}; }
        .badge { display:inline-block; padding:2px 8px; border-radius:8px; font-size:11px; font-weight:700; }
      </style></head>
      <body>
        <h1>Shivai Construction</h1>
        <div class="muted">Booking Details — generated ${new Date().toLocaleString('en-IN')}</div>

        <h2>Property</h2>
        <div class="row"><span class="label">Unit</span><span class="val">${assignment.sectionName ? assignment.sectionName + ' – ' : ''}${assignment.unitNumber}</span></div>
        <div class="row"><span class="label">Project</span><span class="val">${assignment.projectName}</span></div>
        <div class="row"><span class="label">Status</span><span class="val">${assignment.status}</span></div>
        <div class="row"><span class="label">Original Price</span><span class="val">₹${Number(assignment.originalPrice).toLocaleString('en-IN')}</span></div>
        ${hasDiscount ? `<div class="row"><span class="label">Discount</span><span class="val">- ₹${Number(assignment.discountPrice).toLocaleString('en-IN')}</span></div>` : ''}
        <div class="row"><span class="label">Final Amount</span><span class="val">₹${Number(assignment.finalPrice).toLocaleString('en-IN')}</span></div>

        <h2>Registry (KYC)</h2>
        ${registryDone ? `
          <div class="row"><span class="label">Name</span><span class="val">${registry.customerName || '-'}</span></div>
          <div class="row"><span class="label">Mobile</span><span class="val">${registry.mobileNumber || '-'}</span></div>
          <div class="row"><span class="label">Address</span><span class="val">${registry.address || '-'}</span></div>
          <div class="row"><span class="label">Aadhaar</span><span class="val">${registry.aadharNumber || '-'}</span></div>
          <div class="row"><span class="label">PAN</span><span class="val">${registry.panNumber || '-'}</span></div>
          <div class="row"><span class="label">Status</span><span class="val">${registry.status}</span></div>
        ` : `<p class="muted">Registry not completed yet.</p>`}

        <h2>Payment Schedule</h2>
        ${paymentDone ? `
          <div class="row"><span class="label">Total Amount</span><span class="val">₹${Number(payment.totalAmount || 0).toLocaleString('en-IN')}</span></div>
          <div class="row"><span class="label">Total Paid</span><span class="val">₹${Number(payment.totalPaid || 0).toLocaleString('en-IN')}</span></div>
          <div class="row"><span class="label">Total Pending</span><span class="val">₹${Number(payment.totalPending || 0).toLocaleString('en-IN')}</span></div>
          <div class="row"><span class="label">Plan</span><span class="val">${payment.installmentPlan || '-'}</span></div>
          <table>
            <tr><th>Stage</th><th>%</th><th>Amount</th><th>Due Date</th><th>Status</th></tr>
            ${stageRows}
          </table>
        ` : `<p class="muted">Payment schedule not completed yet.</p>`}
      </body></html>`;
  };

  const handleDownloadPdf = async () => {
    setGeneratingPdf(true);
    try {
      const { uri } = await Print.printToFileAsync({ html: buildHtml() });

      // Name the file "<customer>-<date>.pdf". printToFileAsync writes a random
      // temp name, so copy it to a named file before sharing.
      const custName = registry?.customerName || assignment.unitNumber || 'Customer';
      const safeName =
        custName.replace(/[^a-z0-9]+/gi, '-').replace(/^-+|-+$/g, '').toLowerCase() || 'customer';
      const dateStr = new Date().toLocaleDateString('en-GB').replace(/\//g, '-'); // dd-mm-yyyy
      const filename = `${safeName}-${dateStr}.pdf`;

      let shareUri = uri;
      try {
        const dest = new File(Paths.cache, filename);
        if (dest.exists) dest.delete();
        new File(uri).copy(dest);
        shareUri = dest.uri;
      } catch (copyErr) {
        // Fall back to the original temp file if renaming fails.
        console.warn('PDF rename failed, sharing original:', copyErr);
      }

      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(shareUri, {
          mimeType: 'application/pdf',
          dialogTitle: filename,
          UTI: 'com.adobe.pdf',
        });
      } else {
        Alert.alert('PDF Saved', `Saved to: ${shareUri}`);
      }
    } catch (e) {
      console.error('PDF error:', e);
      Alert.alert('Error', 'Could not generate the PDF. Please try again.');
    } finally {
      setGeneratingPdf(false);
    }
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <ScreenHeader title="Flat Details" onBack={() => router.back()} />
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>

        {/* Flat Info */}
        <View style={styles.flatInfoCard}>
          <View style={styles.flatHeader}>
            <View style={styles.flatIconContainer}>
              <Ionicons name="home-outline" size={28} color={colors.primary} />
            </View>
            <View style={styles.flatHeaderInfo}>
              <Text style={styles.flatName}>{assignment.unitNumber}</Text>
              <Text style={styles.projectName}>{assignment.projectName}</Text>
              {assignment.sectionName ? <Text style={styles.sectionName}>{assignment.sectionName}</Text> : null}
            </View>
            <Badge label={assignment.status} tone="success" />
          </View>
        </View>

        {/* Financial */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Financial Details</Text>
          <View style={styles.detailCard}>
            <DetailRow icon="pricetag-outline" label="Original Price"
              value={formatCurrency(assignment.originalPrice)}
              valueStyle={hasDiscount ? styles.strikethrough : {}} />
            {hasDiscount && (
              <DetailRow icon="trending-down-outline" label="Discount (-)"
                value={`- ${formatCurrency(assignment.discountPrice)}`} valueStyle={styles.discountText} />
            )}
            <DetailRow icon="cash-outline" label="Final Amount"
              value={formatCurrency(assignment.finalPrice)} valueStyle={styles.finalAmountText} />
            <DetailRow icon="checkmark-circle-outline" label="Amount Paid"
              value={formatCurrency(totalPaid)} valueStyle={styles.paidText} />
            <DetailRow icon="time-outline" label="Amount Pending"
              value={formatCurrency(totalPending)} valueStyle={styles.pendingText} isLast />
          </View>
        </View>

        {/* Registration status */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Registration Status</Text>
          <View style={styles.detailCard}>
            {loading ? (
              <ActivityIndicator size="small" color={colors.primary} />
            ) : (
              <>
                <DetailRow
                  icon="clipboard-outline"
                  label="Registry (KYC)"
                  value={registryDone ? 'Completed' : 'Pending'}
                  valueStyle={registryDone ? styles.paidText : styles.pendingText}
                />
                <DetailRow
                  icon="card-outline"
                  label="Payment Schedule"
                  value={paymentDone ? 'Completed' : 'Pending'}
                  valueStyle={paymentDone ? styles.paidText : styles.pendingText}
                  isLast
                />
              </>
            )}
          </View>
        </View>

        {/* Registry details (if completed) */}
        {registryDone && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Registry Information</Text>
            <View style={styles.detailCard}>
              <DetailRow icon="person-outline" label="Name" value={registry.customerName || '-'} />
              <DetailRow icon="call-outline" label="Mobile" value={registry.mobileNumber || '-'} />
              <DetailRow icon="location-outline" label="Address" value={registry.address || '-'} />
              <DetailRow icon="card-outline" label="Aadhaar" value={registry.aadharNumber || '-'} />
              <DetailRow icon="document-text-outline" label="PAN" value={registry.panNumber || '-'} isLast />
            </View>
          </View>
        )}

        {/* Payment stages (if completed) */}
        {paymentDone && payment.paymentStages?.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Payment Stages</Text>
            <View style={styles.detailCard}>
              {payment.paymentStages.map((s: any, i: number) => (
                <View key={i} style={[styles.detailRow, i < payment.paymentStages.length - 1 && styles.detailRowBorder]}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.stageLabel}>{s.stageLabel || s.stageName}</Text>
                    <Text style={styles.stageMeta}>
                      {s.percentage}% • Due {s.dueDate ? new Date(s.dueDate).toLocaleDateString('en-GB') : '-'}
                    </Text>
                  </View>
                  <Text style={styles.stageAmount}>₹{Number(s.amount || 0).toLocaleString('en-IN')}</Text>
                </View>
              ))}
            </View>
          </View>
        )}

        {/* Actions */}
        <View style={styles.actionButtons}>
          {!registryDone || !paymentDone ? (
            <Button
              title="Complete Registration"
              icon="document-text-outline"
              onPress={() => router.push({ pathname: '/book-flat', params: { assignment: JSON.stringify(assignment) } })}
            />
          ) : null}

          <Button
            title="Download PDF"
            variant="outline"
            icon="download-outline"
            loading={generatingPdf}
            onPress={handleDownloadPdf}
          />
        </View>

      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  scrollContent: { flexGrow: 1, paddingHorizontal: spacing.lg, paddingTop: spacing.lg, paddingBottom: spacing['4xl'] },
  flatInfoCard: {
    backgroundColor: colors.surface, borderRadius: radius.lg, padding: spacing.lg, marginBottom: spacing['2xl'],
    borderWidth: 1, borderColor: colors.border,
  },
  flatHeader: { flexDirection: 'row', alignItems: 'center' },
  flatIconContainer: {
    width: 56, height: 56, borderRadius: radius.md, backgroundColor: colors.surfaceAlt,
    justifyContent: 'center', alignItems: 'center', marginRight: spacing.md,
  },
  flatHeaderInfo: { flex: 1 },
  flatName: { fontSize: typography.h2, fontWeight: typography.weightBold, color: colors.text, marginBottom: 2 },
  projectName: { fontSize: typography.caption, color: colors.textSecondary, fontWeight: typography.weightMedium },
  sectionName: { fontSize: typography.small, color: colors.textMuted, marginTop: 2 },
  section: { marginBottom: spacing['2xl'] },
  sectionTitle: { fontSize: typography.h3, fontWeight: typography.weightSemibold, color: colors.text, marginBottom: spacing.md, paddingHorizontal: spacing.xs },
  detailCard: {
    backgroundColor: colors.surface, borderRadius: radius.lg, padding: spacing.lg,
    borderWidth: 1, borderColor: colors.border,
  },
  detailRow: { paddingVertical: spacing.md, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  detailRowBorder: { borderBottomWidth: 1, borderBottomColor: colors.border },
  detailLabel: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  labelText: { fontSize: typography.caption, color: colors.textSecondary, fontWeight: typography.weightMedium },
  valueText: { fontSize: typography.body, color: colors.text, fontWeight: typography.weightSemibold },
  strikethrough: { textDecorationLine: 'line-through', color: colors.textMuted },
  discountText: { color: colors.error },
  finalAmountText: { color: colors.primary, fontSize: typography.bodyLg },
  paidText: { color: colors.success },
  pendingText: { color: colors.error },
  stageLabel: { fontSize: typography.body, color: colors.text, fontWeight: typography.weightSemibold },
  stageMeta: { fontSize: typography.small, color: colors.textSecondary, marginTop: 2 },
  stageAmount: { fontSize: typography.body, color: colors.primary, fontWeight: typography.weightBold },
  actionButtons: { gap: spacing.md, marginTop: spacing.sm },
});
