import { Ionicons } from '@expo/vector-icons';
import { Redirect, router } from 'expo-router';
import React from 'react';
import {
    ActivityIndicator,
    Image,
    ScrollView,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuth } from '@/contexts/AuthContext';
import { colors, radius, spacing, typography } from '@/constants/design';
import Button from '@/components/ui/Button';

const FEATURES = [
  { icon: 'home-outline' as const, label: 'Quality Homes' },
  { icon: 'shield-checkmark-outline' as const, label: 'Trusted Service' },
  { icon: 'time-outline' as const, label: '25+ Years' },
];

export default function Index() {
  const { isAuthenticated, isLoading, user } = useAuth();

  // While the persisted session is being restored, show a spinner instead of
  // flashing the landing page.
  if (isLoading) {
    return (
      <SafeAreaView style={[styles.container, styles.center]}>
        <ActivityIndicator size="large" color={colors.primary} />
      </SafeAreaView>
    );
  }

  // Already logged in → go straight to the role's home, skipping the landing.
  // The user stays here on every app launch until they explicitly log out.
  if (isAuthenticated) {
    const destination = user?.userType === 'customer' ? '/home' : '/admin-dashboard';
    return <Redirect href={destination} />;
  }

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* Brand */}
        <View style={styles.brand}>
          <View style={styles.logoCard}>
            <Image source={require('@/assets/logo.png')} style={styles.logo} resizeMode="contain" />
          </View>
          <Text style={styles.welcome}>Welcome to</Text>
          <Text style={styles.company}>SHIVAI Construction</Text>
          <Text style={styles.tagline}>Building Dreams Since 1999</Text>
        </View>

        {/* Register CTA + login link */}
        <View style={styles.ctaSection}>
          <Button
            title="Register"
            icon="person-add-outline"
            size="lg"
            onPress={() => router.push('/register')}
          />
          <TouchableOpacity
            style={styles.loginLink}
            onPress={() => router.push('/login')}
            hitSlop={8}
          >
            <Text style={styles.loginLinkText}>
              Already have an account? <Text style={styles.loginLinkStrong}>Login here</Text>
            </Text>
          </TouchableOpacity>
        </View>

        {/* Features */}
        <View style={styles.features}>
          {FEATURES.map(f => (
            <View key={f.label} style={styles.feature}>
              <View style={styles.featureIcon}>
                <Ionicons name={f.icon} size={22} color={colors.primary} />
              </View>
              <Text style={styles.featureText}>{f.label}</Text>
            </View>
          ))}
        </View>

        {/* Footer */}
        <View style={styles.footer}>
          <Text style={styles.footerText}>Quality • Trust • Commitment</Text>
          <Text style={styles.footerSub}>Your Dream Home Awaits</Text>
          <Text style={styles.privacyLink} onPress={() => router.push('/privacy-policy')}>
            Privacy Policy
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  center: { justifyContent: 'center', alignItems: 'center' },
  scrollContent: { flexGrow: 1, paddingHorizontal: spacing['2xl'], paddingBottom: spacing['4xl'] },

  brand: { alignItems: 'center', paddingTop: spacing['4xl'], paddingBottom: spacing['3xl'] },
  logoCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: colors.border,
    paddingVertical: spacing['2xl'],
    paddingHorizontal: spacing['3xl'],
    marginBottom: spacing['2xl'],
  },
  logo: { width: 220, height: 88 },
  welcome: { fontSize: typography.body, color: colors.textSecondary, marginBottom: spacing.xs },
  company: {
    fontSize: typography.h1,
    color: colors.text,
    fontWeight: typography.weightBold,
    textAlign: 'center',
    letterSpacing: 0.5,
  },
  tagline: { fontSize: typography.body, color: colors.textSecondary, marginTop: spacing.sm },

  ctaSection: { paddingVertical: spacing['2xl'] },
  loginLink: { alignItems: 'center', marginTop: spacing.lg, paddingVertical: spacing.sm },
  loginLinkText: { fontSize: typography.body, color: colors.textSecondary },
  loginLinkStrong: { color: colors.accent, fontWeight: typography.weightSemibold },

  features: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingVertical: spacing['2xl'],
    marginTop: spacing.sm,
  },
  feature: { alignItems: 'center', flex: 1 },
  featureIcon: {
    width: 52,
    height: 52,
    borderRadius: radius.full,
    backgroundColor: colors.surfaceAlt,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  featureText: {
    fontSize: typography.caption,
    color: colors.textSecondary,
    fontWeight: typography.weightMedium,
    textAlign: 'center',
  },

  footer: { alignItems: 'center', paddingTop: spacing['3xl'] },
  footerText: {
    fontSize: typography.body,
    color: colors.textSecondary,
    fontWeight: typography.weightMedium,
    marginBottom: spacing.xs,
  },
  footerSub: { fontSize: typography.caption, color: colors.textMuted },
  privacyLink: {
    fontSize: typography.caption,
    color: colors.accent,
    fontWeight: typography.weightMedium,
    marginTop: spacing.md,
    textDecorationLine: 'underline',
  },
});
