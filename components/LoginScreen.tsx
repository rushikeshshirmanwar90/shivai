import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import React, { useState } from 'react';
import {
    Image,
    KeyboardAvoidingView,
    Platform,
    ScrollView,
    StyleSheet,
    Text,
    TouchableOpacity,
    View
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { toast } from 'sonner-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useAuth } from '@/contexts/AuthContext';
import { sendOtp, addPassword, login as adminLoginApi, getUser } from '@/functions/login';
import { generateOTP } from '@/lib/functions';
import { authenticatedFetch } from '@/lib/api';
import { colors, radius, spacing, typography } from '@/constants/design';
import Button from '@/components/ui/Button';
import Input from '@/components/ui/Input';

// email → (has password)  → password → login
// email → (no password)   → OTP → set-password → login
// forgot password         → OTP → reset → login
type Step = 'email' | 'password' | 'otp' | 'new-password';

export default function LoginScreen() {
  const { checkAuthStatus } = useAuth();

  const [step, setStep] = useState<Step>('email');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [otp, setOtp] = useState('');
  const [generatedOTP, setGeneratedOTP] = useState(0);
  const [newPassword, setNewPassword] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [isForgot, setIsForgot] = useState(false);
  const [loading, setLoading] = useState(false);

  // Role detected from /api/findUser
  const [userType, setUserType] = useState('');
  const isCustomer = userType === 'customer';

  // ── Login handlers per role ─────────────────────────────────────────────────
  const customerLoginAndNavigate = async (pwd: string) => {
    const res = await authenticatedFetch('api/customer/login', {
      method: 'POST',
      body: JSON.stringify({ email: email.trim().toLowerCase(), password: pwd }),
    });
    const data = await res.json();
    if (!res.ok || !data.success || !data.data) {
      throw new Error(data.message || 'Invalid email or password.');
    }
    const d = data.data;
    const userData = {
      _id: d.customerId || d._id,
      email: d.email,
      firstName: d.name?.split(' ')[0] || d.firstName || '',
      lastName: d.name?.split(' ').slice(1).join(' ') || d.lastName || '',
      name: d.name || '',
      // Persist the mobile number so the home screen can attach it to the
      // customer's contacts sync.
      mobileNumber: d.mobileNumber || d.customerMobile || '',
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
    // Contacts are synced from the home screen on first open (see home.tsx),
    // which covers both a fresh login and reopening with a saved session.
  };

  const adminLoginAndNavigate = async (pwd: string) => {
    const result = await adminLoginApi(email.trim().toLowerCase(), pwd);
    if (!result.success) {
      throw new Error(result.error || 'Invalid email or password.');
    }

    const userData = await getUser(email.trim().toLowerCase(), userType);
    if (!userData || !userData._id) {
      throw new Error('Failed to retrieve user data.');
    }
    if (typeof userData._id === 'object') userData._id = (userData._id as any).toString();
    if (userData.clientId && typeof userData.clientId === 'object') {
      userData.clientId = (userData.clientId as any).toString();
    }
    userData.userType = userType;

    await AsyncStorage.multiRemove(['user', 'userType', 'token', 'refreshToken', 'loginTimestamp']);
    await AsyncStorage.setItem('loginTimestamp', Date.now().toString());
    await AsyncStorage.setItem('user', JSON.stringify(userData));
    await AsyncStorage.setItem('userType', userType);
    if (result.token) await AsyncStorage.setItem('auth_token', result.token);

    await checkAuthStatus();
    router.replace('/admin-dashboard');
  };

  const loginAndNavigate = (pwd: string) =>
    isCustomer ? customerLoginAndNavigate(pwd) : adminLoginAndNavigate(pwd);

  const sendOtpToEmail = async () => {
    const OTP = generateOTP();
    setGeneratedOTP(OTP);
    const sent = await sendOtp(email.trim().toLowerCase(), OTP);
    if (sent) {
      toast.success('OTP sent to your email');
      setStep('otp');
    } else {
      toast.error('Failed to send OTP. Please try again.');
    }
  };

  // ── STEP 1: Email → detect role + password status ──────────────────────────
  const handleCheckEmail = async () => {
    if (!email.trim() || !email.includes('@')) {
      toast.error('Please enter a valid email address');
      return;
    }
    setLoading(true);
    try {
      // /api/findUser → 200 = has password, 201 = no password, 404 = no account
      const res = await authenticatedFetch('api/findUser', {
        method: 'POST',
        body: JSON.stringify({ email: email.trim().toLowerCase() }),
      });

      if (res.status === 404) {
        toast.error('No account found with this email');
        return;
      }

      const data = await res.json();
      const detectedType = data?.isUser?.userType || '';
      setUserType(detectedType);
      setIsForgot(false);

      if (res.status === 200) {
        setStep('password');
      } else {
        // 201 — account exists but no password set
        await sendOtpToEmail();
      }
    } catch {
      toast.error('Something went wrong. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  // ── STEP 2: Login with existing password ────────────────────────────────────
  const handleLogin = async () => {
    if (!password.trim()) {
      toast.error('Please enter your password');
      return;
    }
    setLoading(true);
    try {
      await loginAndNavigate(password);
    } catch (err: any) {
      toast.error(err.message || 'Login failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  // ── Forgot password ─────────────────────────────────────────────────────────
  const handleForgotPassword = async () => {
    setLoading(true);
    try {
      setIsForgot(true);
      await sendOtpToEmail();
    } catch {
      toast.error('Something went wrong. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  // ── STEP 3: Verify OTP ──────────────────────────────────────────────────────
  const handleVerifyOTP = () => {
    if (!otp.trim() || otp.length !== 6) {
      toast.error('Please enter the 6-digit OTP');
      return;
    }
    if (Number(otp) === generatedOTP) {
      toast.success('OTP verified!');
      setStep('new-password');
    } else {
      toast.error('Invalid OTP. Please try again.');
    }
  };

  const handleResendOTP = async () => {
    setLoading(true);
    try {
      setOtp('');
      await sendOtpToEmail();
    } catch {
      toast.error('Failed to resend OTP');
    } finally {
      setLoading(false);
    }
  };

  // ── STEP 4: Set new password → login ────────────────────────────────────────
  const handleSetNewPassword = async () => {
    if (!newPassword.trim() || newPassword.length < 8) { toast.error('Password must be at least 8 characters'); return; }
    if (!/[A-Z]/.test(newPassword)) { toast.error('Must contain an uppercase letter'); return; }
    if (!/[a-z]/.test(newPassword)) { toast.error('Must contain a lowercase letter'); return; }
    if (!/\d/.test(newPassword)) { toast.error('Must contain a number'); return; }
    if (!/[@$!%*?&]/.test(newPassword)) { toast.error('Must contain a special character (@$!%*?&)'); return; }

    setLoading(true);
    try {
      // Customers map to the "users" model in the password endpoint
      const pwdUserType = isCustomer ? 'users' : (userType || 'users');
      const res = await addPassword(email.trim().toLowerCase(), newPassword, pwdUserType);
      if (!res.success) throw new Error(res.error || 'Failed to set password');

      toast.success(isForgot ? 'Password reset!' : 'Password set!');
      await loginAndNavigate(newPassword);
    } catch (err: any) {
      toast.error(err.message || 'Failed to set password. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  // ── Render helpers ──────────────────────────────────────────────────────────
  const roleLabel = !userType ? '' : isCustomer ? 'Customer' : 'Admin';

  const stepLabel =
    step === 'email'        ? 'Enter your email to continue' :
    step === 'password'     ? `Enter your ${roleLabel.toLowerCase()} password` :
    step === 'otp'          ? 'Verify your email with OTP' :
    isForgot                ? 'Reset your password' : 'Create your password';

  const steps: Step[] = step === 'password'
    ? ['email', 'password']
    : ['email', 'otp', 'new-password'];
  const currentIdx = steps.indexOf(step);

  const resetToEmail = () => {
    setStep('email');
    setPassword('');
    setNewPassword('');
    setOtp('');
    setIsForgot(false);
  };

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.keyboardView}
      >
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity style={styles.backButton} onPress={() => router.back()} hitSlop={8}>
            <Ionicons name="chevron-back" size={24} color={colors.text} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Sign In</Text>
          <View style={styles.placeholder} />
        </View>

        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {/* Logo */}
          <View style={styles.logoSection}>
            <View style={styles.logoContainer}>
              <Image source={require('@/assets/logo.png')} style={styles.logoImage} resizeMode="contain" />
            </View>
          </View>

          {/* Title */}
          <View style={styles.titleContainer}>
            <View style={styles.badge}>
              <Ionicons name="lock-closed-outline" size={14} color={colors.textSecondary} />
              <Text style={styles.badgeText}>
                {roleLabel ? `${roleLabel.toUpperCase()} LOGIN` : 'SECURE LOGIN'}
              </Text>
            </View>
            <Text style={styles.loginTitle}>Welcome to Shivai</Text>
            <Text style={styles.loginSubtitle}>{stepLabel}</Text>
          </View>

          {/* Step indicator */}
          <View style={styles.stepIndicator}>
            {steps.map((s, idx) => {
              const isDone = idx < currentIdx;
              const isActive = s === step;
              return (
                <View key={s} style={styles.stepItem}>
                  <View style={[styles.stepDot, isActive && styles.stepDotActive, isDone && styles.stepDotDone]}>
                    {isDone
                      ? <Ionicons name="checkmark" size={12} color={colors.textInverse} />
                      : <Text style={[styles.stepDotText, isActive && { color: colors.textInverse }]}>{idx + 1}</Text>
                    }
                  </View>
                  {idx < steps.length - 1 && (
                    <View style={[styles.stepLine, isDone && styles.stepLineDone]} />
                  )}
                </View>
              );
            })}
          </View>

          {/* ── STEP: EMAIL ── */}
          {step === 'email' && (
            <View>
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
              <Button title="Continue" icon="arrow-forward" iconPosition="right" loading={loading} onPress={handleCheckEmail} />
            </View>
          )}

          {/* ── STEP: PASSWORD ── */}
          {step === 'password' && (
            <View>
              <View style={styles.emailDisplay}>
                <Ionicons name="mail-outline" size={16} color={colors.textSecondary} />
                <Text style={styles.emailDisplayText}>{email}</Text>
                <TouchableOpacity onPress={resetToEmail}>
                  <Text style={styles.changeText}>Change</Text>
                </TouchableOpacity>
              </View>

              <Input
                label="Password"
                icon="lock-closed-outline"
                value={password}
                onChangeText={setPassword}
                placeholder="Enter your password"
                secureTextEntry
                secureToggle
                autoCapitalize="none"
                autoCorrect={false}
              />
              <Button title="Login" icon="log-in-outline" loading={loading} onPress={handleLogin} />
              <TouchableOpacity style={styles.secondaryButton} onPress={handleForgotPassword} disabled={loading}>
                <Text style={styles.secondaryButtonText}>Forgot Password?</Text>
              </TouchableOpacity>
            </View>
          )}

          {/* ── STEP: OTP ── */}
          {step === 'otp' && (
            <View>
              <View style={styles.infoBox}>
                <Ionicons name="mail-outline" size={16} color={colors.textSecondary} />
                <Text style={styles.infoText}>OTP sent to {email}</Text>
              </View>

              <Input
                label="6-Digit OTP"
                icon="key-outline"
                value={otp}
                onChangeText={setOtp}
                placeholder="Enter 6-digit OTP"
                keyboardType="number-pad"
                maxLength={6}
              />
              <Button title="Verify OTP" icon="checkmark-circle-outline" loading={loading} onPress={handleVerifyOTP} />
              <TouchableOpacity style={styles.secondaryButton} onPress={handleResendOTP} disabled={loading}>
                <Text style={styles.secondaryButtonText}>{loading ? 'Sending…' : 'Resend OTP'}</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.secondaryButton} onPress={resetToEmail}>
                <Text style={[styles.secondaryButtonText, { color: colors.textMuted }]}>Back to Email</Text>
              </TouchableOpacity>
            </View>
          )}

          {/* ── STEP: NEW PASSWORD ── */}
          {step === 'new-password' && (
            <View>
              <View style={styles.hintBox}>
                <Ionicons name="information-circle-outline" size={16} color={colors.textSecondary} />
                <Text style={styles.hintText}>
                  Create a strong password: 8+ chars, uppercase, lowercase, number & special char (@$!%*?&).
                </Text>
              </View>

              <Input
                label={isForgot ? 'New Password' : 'Set Password'}
                icon="lock-closed-outline"
                value={newPassword}
                onChangeText={setNewPassword}
                placeholder="Create a strong password"
                secureTextEntry
                secureToggle
                autoCapitalize="none"
                autoCorrect={false}
              />
              <Button
                title={isForgot ? 'Reset & Login' : 'Set Password & Login'}
                icon="shield-checkmark-outline"
                loading={loading}
                onPress={handleSetNewPassword}
              />
              <TouchableOpacity style={styles.secondaryButton} onPress={resetToEmail}>
                <Text style={[styles.secondaryButtonText, { color: colors.textMuted }]}>Back to Email</Text>
              </TouchableOpacity>
            </View>
          )}

          <View style={styles.footer}>
            <Text style={styles.footerText}>Shivai Construction Management</Text>
            <Text style={styles.privacyLink} onPress={() => router.push('/privacy-policy')}>
              Privacy Policy
            </Text>
          </View>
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
  logoSection: { alignItems: 'center', paddingTop: spacing['2xl'], paddingBottom: spacing.md },
  logoContainer: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    paddingVertical: spacing.lg,
    paddingHorizontal: spacing['2xl'],
  },
  logoImage: { width: 180, height: 60 },
  titleContainer: { alignItems: 'center', paddingVertical: spacing.lg },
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
  loginTitle: { fontSize: typography.h1, fontWeight: typography.weightBold, color: colors.text, textAlign: 'center', marginBottom: spacing.xs },
  loginSubtitle: { fontSize: typography.body, color: colors.textSecondary, textAlign: 'center' },
  stepIndicator: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', marginBottom: spacing['2xl'] },
  stepItem: { flexDirection: 'row', alignItems: 'center' },
  stepDot: { width: 26, height: 26, borderRadius: radius.full, backgroundColor: colors.surfaceAlt, borderWidth: 1, borderColor: colors.border, justifyContent: 'center', alignItems: 'center' },
  stepDotActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  stepDotDone: { backgroundColor: colors.success, borderColor: colors.success },
  stepDotText: { fontSize: typography.small, fontWeight: typography.weightBold, color: colors.textMuted },
  stepLine: { width: 36, height: 2, backgroundColor: colors.border, marginHorizontal: spacing.xs },
  stepLineDone: { backgroundColor: colors.success },
  emailDisplay: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surfaceAlt,
    borderRadius: radius.md,
    padding: spacing.md,
    marginBottom: spacing.lg,
    gap: spacing.sm,
    borderWidth: 1,
    borderColor: colors.border,
  },
  emailDisplayText: { flex: 1, fontSize: typography.body, color: colors.text, fontWeight: typography.weightMedium },
  changeText: { fontSize: typography.caption, color: colors.accent, fontWeight: typography.weightSemibold },
  secondaryButton: { alignItems: 'center', marginTop: spacing.lg, paddingVertical: spacing.sm },
  secondaryButtonText: { fontSize: typography.body, color: colors.accent, fontWeight: typography.weightSemibold },
  infoBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surfaceAlt,
    borderRadius: radius.md,
    padding: spacing.md,
    marginBottom: spacing.lg,
    gap: spacing.sm,
    borderWidth: 1,
    borderColor: colors.border,
  },
  infoText: { flex: 1, fontSize: typography.body, color: colors.textSecondary, fontWeight: typography.weightMedium },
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
  footer: { alignItems: 'center', paddingTop: spacing['3xl'] },
  footerText: { fontSize: typography.small, color: colors.textMuted, textAlign: 'center' },
  privacyLink: {
    fontSize: typography.caption,
    color: colors.accent,
    fontWeight: typography.weightMedium,
    marginTop: spacing.sm,
    textDecorationLine: 'underline',
  },
});
