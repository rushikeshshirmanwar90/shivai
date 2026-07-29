import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import React, { useEffect, useRef, useState } from 'react';
import {
    KeyboardAvoidingView,
    Platform,
    ScrollView,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import QRCode from 'react-native-qrcode-svg';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { toast } from 'sonner-native';
import { useAuth } from '@/contexts/AuthContext';
import { authenticatedFetch, isValidEmail, isValidPhoneNumber } from '@/lib/api';
import { colors, radius, spacing, typography } from '@/constants/design';
import Button from '@/components/ui/Button';
import Input from '@/components/ui/Input';

type Step = 'form' | 'qr';

// How often the QR screen polls the backend to see whether the admin has booked
// a flat for this freshly-registered customer.
const POLL_INTERVAL_MS = 4000;

export default function RegisterScreen() {
  const { checkAuthStatus } = useAuth();

  const [step, setStep] = useState<Step>('form');
  const [loading, setLoading] = useState(false);

  const [name, setName] = useState('');
  const [mobile, setMobile] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  // Filled once registration succeeds.
  const [customerId, setCustomerId] = useState('');
  const [qrData, setQrData] = useState('');
  const [booked, setBooked] = useState(false);

  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);
  // Guard so we only ever run the "booked → login" transition once.
  const finishedRef = useRef(false);

  // ── Registration ────────────────────────────────────────────────────────────
  const validate = () => {
    if (!name.trim()) { toast.error('Please enter your full name'); return false; }
    if (!isValidPhoneNumber(mobile.trim())) { toast.error('Enter a valid 10-digit mobile number'); return false; }
    if (!isValidEmail(email.trim())) { toast.error('Enter a valid email address'); return false; }
    if (password.length < 8) { toast.error('Password must be at least 8 characters'); return false; }
    if (!/[A-Z]/.test(password)) { toast.error('Password must contain an uppercase letter'); return false; }
    if (!/[a-z]/.test(password)) { toast.error('Password must contain a lowercase letter'); return false; }
    if (!/\d/.test(password)) { toast.error('Password must contain a number'); return false; }
    if (!/[@$!%*?&]/.test(password)) { toast.error('Password must contain a special character (@$!%*?&)'); return false; }
    return true;
  };

  const handleRegister = async () => {
    if (!validate()) return;
    setLoading(true);
    try {
      const res = await authenticatedFetch('api/customer/register', {
        method: 'POST',
        body: JSON.stringify({
          name: name.trim(),
          mobileNumber: mobile.trim(),
          email: email.trim().toLowerCase(),
          password,
        }),
      });
      const data = await res.json();

      if (!res.ok || !data.success || !data.data) {
        throw new Error(data.message || 'Registration failed. Please try again.');
      }

      const d = data.data;
      setCustomerId(d.customerId);
      // qrCodeData is a JSON string the admin scanner parses to get customerId.
      setQrData(d.qrCodeData || JSON.stringify({ customerId: d.customerId, mobile: d.mobileNumber }));
      toast.success('Registered! Show your QR to the admin.');
      setStep('qr');
    } catch (err: any) {
      toast.error(err.message || 'Registration failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  // ── Auto-login after booking ─────────────────────────────────────────────────
  const autoLoginToHome = async () => {
    const res = await authenticatedFetch('api/customer/login', {
      method: 'POST',
      body: JSON.stringify({ email: email.trim().toLowerCase(), password }),
    });
    const data = await res.json();
    if (!res.ok || !data.success || !data.data) {
      // Fall back to the login screen if auto-login fails for any reason.
      throw new Error(data.message || 'Please log in to continue.');
    }
    const d = data.data;
    const userData = {
      _id: d.customerId || d._id,
      email: d.email,
      firstName: d.name?.split(' ')[0] || d.firstName || '',
      lastName: d.name?.split(' ').slice(1).join(' ') || d.lastName || '',
      name: d.name || name,
      mobileNumber: d.mobileNumber || d.customerMobile || mobile,
      userType: 'customer',
      clientId: d.clientId || d.customerId,
    };
    await AsyncStorage.multiRemove(['user', 'userType', 'token', 'loginTimestamp']);
    await AsyncStorage.setItem('loginTimestamp', Date.now().toString());
    await AsyncStorage.setItem('user', JSON.stringify(userData));
    await AsyncStorage.setItem('userType', 'customer');
    if (d.token) await AsyncStorage.setItem('auth_token', d.token);

    await checkAuthStatus();
    router.replace('/home');
  };

  const finish = async () => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    try {
      await autoLoginToHome();
    } catch (err: any) {
      toast.error(err.message || 'Please log in to continue.');
      router.replace('/login');
    }
  };

  // ── Poll for booking while showing the QR ────────────────────────────────────
  useEffect(() => {
    if (step !== 'qr' || !customerId) return;

    const checkBooking = async () => {
      try {
        const res = await authenticatedFetch(
          `api/customer/assign-property?customerId=${customerId}`
        );
        // 200 = at least one flat assigned; 404 = not booked yet.
        if (res.status === 200) {
          const data = await res.json();
          if (data.success && Array.isArray(data.data) && data.data.length > 0) {
            setBooked(true);
            if (pollRef.current) clearInterval(pollRef.current);
            toast.success('Booked successfully!');
            // Give the toast a beat, then log in and go home.
            setTimeout(finish, 1200);
          }
        }
      } catch {
        // Ignore transient network errors; the next tick will retry.
      }
    };

    checkBooking();
    pollRef.current = setInterval(checkBooking, POLL_INTERVAL_MS);
    return () => {
      if (pollRef.current) clearInterval(pollRef.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step, customerId]);

  // ── Render ────────────────────────────────────────────────────────────────────
  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.keyboardView}
      >
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => (step === 'qr' ? undefined : router.back())}
            disabled={step === 'qr'}
            hitSlop={8}
          >
            {step === 'form' && <Ionicons name="chevron-back" size={24} color={colors.text} />}
          </TouchableOpacity>
          <Text style={styles.headerTitle}>{step === 'form' ? 'Register' : 'Your QR Code'}</Text>
          <View style={styles.placeholder} />
        </View>

        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {step === 'form' ? (
            <>
              <View style={styles.titleContainer}>
                <View style={styles.badge}>
                  <Ionicons name="person-add-outline" size={14} color={colors.textSecondary} />
                  <Text style={styles.badgeText}>NEW ACCOUNT</Text>
                </View>
                <Text style={styles.title}>Create your account</Text>
                <Text style={styles.subtitle}>Register to book your dream flat with Shivai</Text>
              </View>

              <Input
                label="Full Name"
                icon="person-outline"
                value={name}
                onChangeText={setName}
                placeholder="Enter your full name"
                autoCapitalize="words"
              />
              <Input
                label="Mobile Number"
                icon="call-outline"
                value={mobile}
                onChangeText={(t: string) => setMobile(t.replace(/\D/g, ''))}
                placeholder="10-digit mobile number"
                keyboardType="number-pad"
                maxLength={10}
              />
              <Input
                label="Email Address"
                icon="mail-outline"
                value={email}
                onChangeText={setEmail}
                placeholder="Enter your email"
                autoCapitalize="none"
                autoCorrect={false}
                keyboardType="email-address"
              />
              <Input
                label="Password"
                icon="lock-closed-outline"
                value={password}
                onChangeText={setPassword}
                placeholder="Create a strong password"
                secureTextEntry
                secureToggle
                autoCapitalize="none"
                autoCorrect={false}
              />
              <View style={styles.hintBox}>
                <Ionicons name="information-circle-outline" size={16} color={colors.textSecondary} />
                <Text style={styles.hintText}>
                  8+ chars with uppercase, lowercase, number & special character (@$!%*?&).
                </Text>
              </View>

              <Button
                title="Register"
                icon="arrow-forward"
                iconPosition="right"
                loading={loading}
                onPress={handleRegister}
              />

              <TouchableOpacity style={styles.secondaryButton} onPress={() => router.replace('/login')}>
                <Text style={styles.secondaryButtonText}>Already have an account? Login here</Text>
              </TouchableOpacity>
            </>
          ) : (
            <>
              <View style={styles.titleContainer}>
                <Text style={styles.title}>Show this to the admin</Text>
                <Text style={styles.subtitle}>
                  The admin will scan your QR code and assign your flat.
                </Text>
              </View>

              <View style={styles.qrCard}>
                {qrData ? (
                  <QRCode value={qrData} size={220} backgroundColor="white" color={colors.text} />
                ) : null}
              </View>

              <View style={styles.waitingRow}>
                <View style={[styles.statusDot, booked && styles.statusDotDone]} />
                <Text style={styles.waitingText}>
                  {booked ? 'Booked! Taking you in…' : 'Waiting for the admin to book your flat…'}
                </Text>
              </View>

              <TouchableOpacity style={styles.secondaryButton} onPress={finish} disabled={booked}>
                <Text style={[styles.secondaryButtonText, { color: colors.textMuted }]}>
                  Skip for now
                </Text>
              </TouchableOpacity>
            </>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  keyboardView: { flex: 1 },
  scrollContent: { flexGrow: 1, paddingHorizontal: spacing['2xl'], paddingBottom: spacing['4xl'] },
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
  titleContainer: { alignItems: 'center', paddingVertical: spacing['2xl'] },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surfaceAlt,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: radius.full,
    marginBottom: spacing.md,
  },
  badgeText: {
    fontSize: typography.small,
    fontWeight: typography.weightSemibold,
    color: colors.textSecondary,
    marginLeft: spacing.xs,
    letterSpacing: 0.8,
  },
  title: { fontSize: typography.h1, fontWeight: typography.weightBold, color: colors.text, textAlign: 'center', marginBottom: spacing.xs },
  subtitle: { fontSize: typography.body, color: colors.textSecondary, textAlign: 'center', paddingHorizontal: spacing.lg },
  hintBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: colors.surfaceAlt,
    borderRadius: radius.md,
    padding: spacing.md,
    marginBottom: spacing.lg,
    gap: spacing.sm,
    borderWidth: 1,
    borderColor: colors.border,
  },
  hintText: { flex: 1, fontSize: typography.caption, color: colors.textSecondary, lineHeight: 18 },
  secondaryButton: { alignItems: 'center', marginTop: spacing.lg, paddingVertical: spacing.sm },
  secondaryButtonText: { fontSize: typography.body, color: colors.accent, fontWeight: typography.weightSemibold },
  qrCard: {
    alignSelf: 'center',
    backgroundColor: 'white',
    padding: spacing['2xl'],
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: spacing['2xl'],
  },
  waitingRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.sm },
  statusDot: { width: 10, height: 10, borderRadius: radius.full, backgroundColor: colors.accent },
  statusDotDone: { backgroundColor: colors.success },
  waitingText: { fontSize: typography.body, color: colors.textSecondary, fontWeight: typography.weightMedium },
});
