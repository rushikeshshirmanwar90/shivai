import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import React, { useState } from 'react';
import {
    ActivityIndicator,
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
import { SafeAreaView } from 'react-native-safe-area-context';
import { toast } from 'sonner-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useAuth } from '@/contexts/AuthContext';
import { confirmMail, sendOtp, addPassword, login, getUser } from '@/functions/login';
import { generateOTP } from '@/lib/functions';

const { width } = Dimensions.get('window');

// email  → if verified    → password  (direct login, no OTP)
// email  → if unverified  → otp → password  (first-time setup)
// forgot → always         → otp → password  (reset)
type Step = 'email' | 'otp' | 'password';

export default function AdminLoginScreen() {
  const { checkAuthStatus } = useAuth();

  const [currentStep, setCurrentStep] = useState<Step>('email');
  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [generatedOTP, setGeneratedOTP] = useState(0);
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  // true  = user already has a password → login flow
  // false = no password yet / forgot    → set-password flow
  const [isVerified, setIsVerified] = useState(false);
  const [userType, setUserType] = useState('');
  const [isForgotPassword, setIsForgotPassword] = useState(false);

  const handleBack = () => router.back();

  // ── STEP 1: check email ──────────────────────────────────────────────────────
  const handleCheckEmail = async () => {
    if (!email.trim() || !email.includes('@')) {
      toast.error('Please enter a valid email address');
      return;
    }

    setLoading(true);
    try {
      const check = await confirmMail(email.trim().toLowerCase());

      if (!check.isUser) {
        toast.error('No admin account found with this email');
        return;
      }

      setUserType(check.userType);

      if (check.verified) {
        // Password already exists → go directly to password step (no OTP)
        setIsVerified(true);
        setCurrentStep('password');
      } else {
        // No password yet → send OTP → set password
        setIsVerified(false);
        await sendOTPToEmail();
      }
    } catch (error) {
      toast.error('Something went wrong. Please try again.');
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  // ── Forgot password (always sends OTP) ──────────────────────────────────────
  const handleForgotPassword = async () => {
    if (!email.trim() || !email.includes('@')) {
      toast.error('Please enter your email first');
      return;
    }

    setLoading(true);
    try {
      const check = await confirmMail(email.trim().toLowerCase());

      if (!check.isUser) {
        toast.error('No admin account found with this email');
        return;
      }

      setUserType(check.userType);
      setIsVerified(false); // treat as reset — will call addPassword after OTP
      setIsForgotPassword(true);
      await sendOTPToEmail();
    } catch (error) {
      toast.error('Something went wrong. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const sendOTPToEmail = async () => {
    const OTP = generateOTP();
    setGeneratedOTP(OTP);
    const sent = await sendOtp(email.trim().toLowerCase(), OTP);
    if (sent) {
      toast.success('OTP sent to your email');
      setCurrentStep('otp');
    } else {
      toast.error('Failed to send OTP. Please try again.');
    }
  };

  // ── STEP 2: verify OTP ──────────────────────────────────────────────────────
  const handleVerifyOTP = () => {
    if (!otp.trim() || otp.length !== 6) {
      toast.error('Please enter a valid 6-digit OTP');
      return;
    }

    if (Number(otp) === generatedOTP) {
      toast.success('OTP verified successfully');
      setCurrentStep('password');
    } else {
      toast.error('Invalid OTP. Please try again.');
    }
  };

  const handleResendOTP = async () => {
    setLoading(true);
    try {
      const OTP = generateOTP();
      setGeneratedOTP(OTP);
      setOtp('');
      const sent = await sendOtp(email.trim().toLowerCase(), OTP);
      if (sent) {
        toast.success('New OTP sent to your email');
      } else {
        toast.error('Failed to resend OTP');
      }
    } catch {
      toast.error('Failed to resend OTP');
    } finally {
      setLoading(false);
    }
  };

  // ── STEP 3a: set new password (first-time or forgot) ────────────────────────
  const handleSetPassword = async () => {
    if (!validatePassword(password)) return;

    setLoading(true);
    try {
      const res = await addPassword(email.trim().toLowerCase(), password, userType);

      if (res.success) {
        await storeUserAndNavigate(res.token);
        toast.success(isForgotPassword ? 'Password reset successfully' : 'Password set successfully');
      } else {
        toast.error(res.error || 'Failed to set password. Please try again.');
      }
    } catch (error) {
      console.error('Password setup error:', error);
      toast.error('Failed to set password');
    } finally {
      setLoading(false);
    }
  };

  // ── STEP 3b: login with existing password ────────────────────────────────────
  const handleLogin = async () => {
    if (!password.trim()) {
      toast.error('Please enter your password');
      return;
    }
    if (password.length < 8) {
      toast.error('Password must be at least 8 characters');
      return;
    }

    setLoading(true);
    try {
      const result = await login(email.trim().toLowerCase(), password);

      if (result.success) {
        await storeUserAndNavigate(result.token);
        toast.success('Logged in successfully');
      } else {
        toast.error(result.error || 'Invalid email or password');
      }
    } catch (error) {
      console.error('Login error:', error);
      toast.error('Login failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  // ── Shared: fetch user, store in AsyncStorage, navigate ─────────────────────
  const storeUserAndNavigate = async (token?: string) => {
    const userData = await getUser(email.trim().toLowerCase(), userType);

    if (userData && userData._id) {
      if (typeof userData._id === 'object') userData._id = (userData._id as any).toString();
      if (userData.clientId && typeof userData.clientId === 'object') {
        userData.clientId = (userData.clientId as any).toString();
      }
      userData.userType = userType;

      if (token) await AsyncStorage.setItem('auth_token', token);
      await AsyncStorage.multiRemove(['user', 'userType', 'token', 'refreshToken', 'loginTimestamp']);
      await AsyncStorage.setItem('loginTimestamp', Date.now().toString());
      await AsyncStorage.setItem('user', JSON.stringify(userData));
      await AsyncStorage.setItem('userType', userType);
      if (token) await AsyncStorage.setItem('auth_token', token);

      await checkAuthStatus();
      router.replace('/admin-dashboard');
    } else {
      toast.error('Failed to retrieve user data');
    }
  };

  // ── Password strength validation ─────────────────────────────────────────────
  const validatePassword = (pwd: string): boolean => {
    if (!pwd.trim() || pwd.length < 8) { toast.error('Password must be at least 8 characters'); return false; }
    if (!/[A-Z]/.test(pwd)) { toast.error('Password must contain at least one uppercase letter'); return false; }
    if (!/[a-z]/.test(pwd)) { toast.error('Password must contain at least one lowercase letter'); return false; }
    if (!/\d/.test(pwd)) { toast.error('Password must contain at least one number'); return false; }
    if (!/[@$!%*?&]/.test(pwd)) { toast.error('Password must contain at least one special character (@$!%*?&)'); return false; }
    return true;
  };

  // ── Step indicator (only show 3-step for OTP flow) ──────────────────────────
  const showOtpFlow = !isVerified; // OTP flow = unverified user or forgot password
  const steps: Step[] = showOtpFlow ? ['email', 'otp', 'password'] : ['email', 'password'];
  const currentStepIdx = steps.indexOf(currentStep);

  const stepLabel =
    currentStep === 'email' ? 'Enter your admin email' :
    currentStep === 'otp'   ? 'Verify your email' :
    isVerified              ? 'Enter your password' :
    isForgotPassword        ? 'Reset your password' : 'Create a new password';

  return (
    <LinearGradient colors={['#FDF2F8', '#FAFBFF', '#FFFFFF']} style={styles.container}>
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
                <Ionicons name="arrow-back" size={24} color="#EC4899" />
              </TouchableOpacity>
              <Text style={styles.headerTitle}>Admin Portal</Text>
              <View style={styles.placeholder} />
            </View>

            {/* Logo */}
            <View style={styles.logoSection}>
              <View style={styles.logoContainer}>
                <Image source={require('@/assets/logo.png')} style={styles.logoImage} resizeMode="contain" />
              </View>
            </View>

            {/* Badge + title */}
            <View style={styles.titleContainer}>
              <View style={styles.adminBadge}>
                <Ionicons name="shield-checkmark-outline" size={22} color="#EC4899" />
                <Text style={styles.adminText}>ADMIN ACCESS</Text>
              </View>
              <Text style={styles.loginTitle}>Management Login</Text>
              <Text style={styles.loginSubtitle}>{stepLabel}</Text>
            </View>

            {/* Step indicator */}
            <View style={styles.stepIndicator}>
              {steps.map((step, idx) => {
                const isDone = idx < currentStepIdx;
                const isActive = step === currentStep;
                return (
                  <View key={step} style={styles.stepItem}>
                    <View style={[styles.stepDot, isActive && styles.stepDotActive, isDone && styles.stepDotDone]}>
                      {isDone
                        ? <Ionicons name="checkmark" size={12} color="#fff" />
                        : <Text style={[styles.stepDotText, isActive && { color: '#fff' }]}>{idx + 1}</Text>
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
            {currentStep === 'email' && (
              <View style={styles.inputContainer}>
                <View style={styles.inputGroup}>
                  <Text style={styles.inputLabel}>Email Address</Text>
                  <View style={styles.inputWrapper}>
                    <Ionicons name="mail-outline" size={20} color="#9CA3AF" style={styles.inputIcon} />
                    <TextInput
                      style={styles.textInput}
                      value={email}
                      onChangeText={setEmail}
                      placeholder="Enter admin email"
                      placeholderTextColor="#9CA3AF"
                      autoCapitalize="none"
                      autoCorrect={false}
                      keyboardType="email-address"
                    />
                  </View>
                </View>

                <TouchableOpacity
                  style={[styles.actionButton, loading && styles.buttonDisabled]}
                  onPress={handleCheckEmail}
                  disabled={loading}
                >
                  <LinearGradient
                    colors={loading ? ['#D1D5DB', '#9CA3AF'] : ['#EC4899', '#F472B6']}
                    style={styles.actionButtonGradient}
                  >
                    {loading
                      ? <ActivityIndicator color="#fff" />
                      : <><Ionicons name="arrow-forward" size={20} color="white" /><Text style={styles.actionButtonText}>CONTINUE</Text></>
                    }
                  </LinearGradient>
                </TouchableOpacity>

                {/* Forgot Password — sends OTP even for verified users */}
                <TouchableOpacity
                  style={styles.secondaryButton}
                  onPress={handleForgotPassword}
                  disabled={loading}
                >
                  <Text style={styles.secondaryButtonText}>Forgot Password?</Text>
                </TouchableOpacity>
              </View>
            )}

            {/* ── STEP: OTP ── */}
            {currentStep === 'otp' && (
              <View style={styles.inputContainer}>
                <View style={styles.otpInfoBox}>
                  <Ionicons name="mail-outline" size={18} color="#EC4899" />
                  <Text style={styles.otpInfoText}>OTP sent to {email}</Text>
                </View>

                <View style={styles.inputGroup}>
                  <Text style={styles.inputLabel}>6-Digit OTP</Text>
                  <View style={styles.inputWrapper}>
                    <Ionicons name="key-outline" size={20} color="#9CA3AF" style={styles.inputIcon} />
                    <TextInput
                      style={styles.textInput}
                      value={otp}
                      onChangeText={setOtp}
                      placeholder="Enter 6-digit OTP"
                      placeholderTextColor="#9CA3AF"
                      keyboardType="number-pad"
                      maxLength={6}
                    />
                  </View>
                </View>

                <TouchableOpacity
                  style={[styles.actionButton, loading && styles.buttonDisabled]}
                  onPress={handleVerifyOTP}
                  disabled={loading}
                >
                  <LinearGradient
                    colors={loading ? ['#D1D5DB', '#9CA3AF'] : ['#EC4899', '#F472B6']}
                    style={styles.actionButtonGradient}
                  >
                    <Ionicons name="checkmark-circle-outline" size={20} color="white" />
                    <Text style={styles.actionButtonText}>VERIFY OTP</Text>
                  </LinearGradient>
                </TouchableOpacity>

                <TouchableOpacity style={styles.secondaryButton} onPress={handleResendOTP} disabled={loading}>
                  <Text style={styles.secondaryButtonText}>{loading ? 'Sending…' : 'Resend OTP'}</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.secondaryButton}
                  onPress={() => { setCurrentStep('email'); setOtp(''); setIsForgotPassword(false); }}
                >
                  <Text style={styles.secondaryButtonText}>Change Email</Text>
                </TouchableOpacity>
              </View>
            )}

            {/* ── STEP: PASSWORD ── */}
            {currentStep === 'password' && (
              <View style={styles.inputContainer}>
                {/* Hint only for set-password flow */}
                {!isVerified && (
                  <View style={styles.passwordHintBox}>
                    <Ionicons name="information-circle-outline" size={16} color="#EC4899" />
                    <Text style={styles.passwordHintText}>
                      {isForgotPassword
                        ? 'Enter your new password below.'
                        : 'Create a strong password: 8+ chars, uppercase, lowercase, number & special char (@$!%*?&).'}
                    </Text>
                  </View>
                )}

                <View style={styles.inputGroup}>
                  <Text style={styles.inputLabel}>
                    {isVerified ? 'Password' : isForgotPassword ? 'New Password' : 'Set Password'}
                  </Text>
                  <View style={styles.inputWrapper}>
                    <Ionicons name="lock-closed-outline" size={20} color="#9CA3AF" style={styles.inputIcon} />
                    <TextInput
                      style={styles.textInput}
                      value={password}
                      onChangeText={setPassword}
                      placeholder={isVerified ? 'Enter your password' : 'Create a strong password'}
                      placeholderTextColor="#9CA3AF"
                      secureTextEntry={!showPassword}
                      autoCapitalize="none"
                      autoCorrect={false}
                    />
                    <TouchableOpacity style={styles.eyeButton} onPress={() => setShowPassword(!showPassword)}>
                      <Ionicons name={showPassword ? 'eye-off-outline' : 'eye-outline'} size={20} color="#9CA3AF" />
                    </TouchableOpacity>
                  </View>
                </View>

                <TouchableOpacity
                  style={[styles.actionButton, loading && styles.buttonDisabled]}
                  onPress={isVerified ? handleLogin : handleSetPassword}
                  disabled={loading}
                >
                  <LinearGradient
                    colors={loading ? ['#D1D5DB', '#9CA3AF'] : ['#EC4899', '#F472B6']}
                    style={styles.actionButtonGradient}
                  >
                    {loading
                      ? <ActivityIndicator color="#fff" />
                      : <>
                          <Ionicons name="shield-checkmark-outline" size={20} color="white" />
                          <Text style={styles.actionButtonText}>
                            {isVerified ? 'ADMIN LOGIN' : isForgotPassword ? 'RESET & LOGIN' : 'SET PASSWORD & LOGIN'}
                          </Text>
                        </>
                    }
                  </LinearGradient>
                </TouchableOpacity>

                {/* For direct login (verified), offer forgot password from here too */}
                {isVerified && (
                  <TouchableOpacity
                    style={styles.secondaryButton}
                    onPress={() => {
                      setIsVerified(false);
                      setIsForgotPassword(true);
                      setPassword('');
                      setCurrentStep('email');
                    }}
                  >
                    <Text style={styles.secondaryButtonText}>Forgot Password?</Text>
                  </TouchableOpacity>
                )}

                <TouchableOpacity
                  style={styles.secondaryButton}
                  onPress={() => { setCurrentStep('email'); setPassword(''); setIsVerified(false); setIsForgotPassword(false); }}
                >
                  <Text style={[styles.secondaryButtonText, { color: '#9CA3AF' }]}>Back to Email</Text>
                </TouchableOpacity>
              </View>
            )}

            <View style={styles.footer}>
              <Text style={styles.footerText}>Secure Admin Access</Text>
              <Text style={styles.footerSubtext}>Shivai Construction Management</Text>
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  safeArea: { flex: 1 },
  keyboardView: { flex: 1 },
  scrollContent: { flexGrow: 1, paddingHorizontal: 24, paddingBottom: 40 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingTop: 20, paddingBottom: 20 },
  backButton: { width: 44, height: 44, borderRadius: 22, backgroundColor: 'rgba(236, 72, 153, 0.1)', justifyContent: 'center', alignItems: 'center' },
  headerTitle: { fontSize: 20, fontWeight: 'bold', color: '#1F2937' },
  placeholder: { width: 44 },
  logoSection: { alignItems: 'center', paddingVertical: 16 },
  logoContainer: { backgroundColor: 'white', borderRadius: 16, paddingVertical: 16, paddingHorizontal: 24, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.1, shadowRadius: 8, elevation: 4 },
  logoImage: { width: width * 0.6, height: 70 },
  titleContainer: { alignItems: 'center', paddingVertical: 20 },
  adminBadge: { flexDirection: 'row', alignItems: 'center', backgroundColor: 'rgba(236, 72, 153, 0.1)', paddingHorizontal: 20, paddingVertical: 10, borderRadius: 25, borderWidth: 1, borderColor: 'rgba(236, 72, 153, 0.2)', marginBottom: 16 },
  adminText: { fontSize: 14, fontWeight: 'bold', color: '#EC4899', marginLeft: 8, letterSpacing: 1 },
  loginTitle: { fontSize: 26, fontWeight: 'bold', color: '#1F2937', textAlign: 'center', marginBottom: 6 },
  loginSubtitle: { fontSize: 15, color: '#6B7280', textAlign: 'center' },
  stepIndicator: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', marginBottom: 24, paddingHorizontal: 40 },
  stepItem: { flexDirection: 'row', alignItems: 'center' },
  stepDot: { width: 28, height: 28, borderRadius: 14, backgroundColor: '#E5E7EB', justifyContent: 'center', alignItems: 'center' },
  stepDotActive: { backgroundColor: '#EC4899' },
  stepDotDone: { backgroundColor: '#10B981' },
  stepDotText: { fontSize: 12, fontWeight: 'bold', color: '#9CA3AF' },
  stepLine: { width: 40, height: 2, backgroundColor: '#E5E7EB', marginHorizontal: 4 },
  stepLineDone: { backgroundColor: '#10B981' },
  inputContainer: { paddingVertical: 8 },
  inputGroup: { marginBottom: 20 },
  inputLabel: { fontSize: 15, fontWeight: '600', color: '#374151', marginBottom: 10 },
  inputWrapper: { flexDirection: 'row', alignItems: 'center', backgroundColor: 'white', borderRadius: 12, borderWidth: 1, borderColor: '#E5E7EB', paddingHorizontal: 16, paddingVertical: 14, shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.05, shadowRadius: 2, elevation: 1 },
  inputIcon: { marginRight: 12 },
  textInput: { flex: 1, fontSize: 16, color: '#1F2937', backgroundColor: 'transparent' },
  eyeButton: { padding: 4 },
  actionButton: { marginTop: 8, borderRadius: 14, shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.15, shadowRadius: 12, elevation: 6 },
  buttonDisabled: { opacity: 0.7 },
  actionButtonGradient: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingVertical: 16, paddingHorizontal: 30, borderRadius: 14, gap: 10 },
  actionButtonText: { color: 'white', fontSize: 16, fontWeight: 'bold', letterSpacing: 1 },
  secondaryButton: { alignItems: 'center', marginTop: 16, paddingVertical: 8 },
  secondaryButtonText: { fontSize: 14, color: '#EC4899', fontWeight: '600', textDecorationLine: 'underline' },
  otpInfoBox: { flexDirection: 'row', alignItems: 'center', backgroundColor: 'rgba(236, 72, 153, 0.08)', borderRadius: 10, padding: 12, marginBottom: 20, gap: 8, borderWidth: 1, borderColor: 'rgba(236, 72, 153, 0.2)' },
  otpInfoText: { flex: 1, fontSize: 14, color: '#EC4899', fontWeight: '500' },
  passwordHintBox: { flexDirection: 'row', alignItems: 'flex-start', backgroundColor: 'rgba(236, 72, 153, 0.06)', borderRadius: 10, padding: 12, marginBottom: 20, gap: 8, borderWidth: 1, borderColor: 'rgba(236, 72, 153, 0.15)' },
  passwordHintText: { flex: 1, fontSize: 13, color: '#6B7280', lineHeight: 18 },
  footer: { alignItems: 'center', paddingTop: 32 },
  footerText: { fontSize: 14, color: '#4B5563', fontWeight: '500', textAlign: 'center', marginBottom: 4 },
  footerSubtext: { fontSize: 12, color: '#6B7280', textAlign: 'center' },
});
