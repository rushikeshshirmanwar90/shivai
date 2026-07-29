import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors, radius, spacing, typography } from '@/constants/design';
import ScreenHeader from '@/components/ui/ScreenHeader';

export const unstable_settings = { headerShown: false };

// NOTE: Replace the placeholders below (company address, support email, phone)
// with SHIVAI Construction's real details before publishing.
const COMPANY = 'SHIVAI Construction';
const SUPPORT_EMAIL = 'support@shivaiconstruction.com';
const COMPANY_ADDRESS = 'SHIVAI Construction, Nanded, Maharashtra, India';
const EFFECTIVE_DATE = '15 July 2026';

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>{title}</Text>
      {children}
    </View>
  );
}

function Para({ children }: { children: React.ReactNode }) {
  return <Text style={styles.para}>{children}</Text>;
}

function Bullet({ children }: { children: React.ReactNode }) {
  return (
    <View style={styles.bulletRow}>
      <View style={styles.bulletDot} />
      <Text style={styles.bulletText}>{children}</Text>
    </View>
  );
}

export default function PrivacyPolicyScreen() {
  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <ScreenHeader title="Privacy Policy" onBack={() => router.back()} />
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <Text style={styles.effective}>Effective date: {EFFECTIVE_DATE}</Text>
        <Para>
          {COMPANY} (&quot;we&quot;, &quot;us&quot;, or &quot;our&quot;) operates the Shivai mobile
          application (the &quot;App&quot;). This Privacy Policy explains what information we collect,
          why we collect it, and the choices you have. By using the App you agree to the practices
          described here.
        </Para>

        {/* Highlighted contacts disclosure */}
        <View style={styles.callout}>
          <View style={styles.calloutHeader}>
            <Ionicons name="people-outline" size={18} color={colors.primary} />
            <Text style={styles.calloutTitle}>About access to your contacts</Text>
          </View>
          <Text style={styles.calloutText}>
            After you log in, the App asks for permission to access your device contacts. Granting
            this permission is optional. If you allow it, we upload your contacts (names, phone
            numbers, and email addresses) to our secure servers and use them for
            <Text style={styles.bold}> marketing purposes</Text> — for example, to inform you and
            people in your contact list about {COMPANY} projects, new launches, and offers — as well
            as to reach you regarding your property booking, payments, and service updates. We do
            <Text style={styles.bold}> not</Text> sell your contacts to third parties. You can
            decline, you can revoke access at any time from your device settings, and you can ask us
            to delete your uploaded contacts.
          </Text>
        </View>

        <Section title="1. Information We Collect">
          <Para>We collect the following categories of information:</Para>
          <Bullet>
            <Text style={styles.bold}>Account information</Text> — your name, email address, and
            mobile number, used to create and secure your account.
          </Bullet>
          <Bullet>
            <Text style={styles.bold}>Property &amp; booking information</Text> — details related to
            the flat assigned to you, registry (KYC) details you submit (such as address, Aadhaar,
            PAN), and your payment schedule.
          </Bullet>
          <Bullet>
            <Text style={styles.bold}>Contacts</Text> — if you grant permission, the names, phone
            numbers, and email addresses stored in your device&apos;s address book.
          </Bullet>
          <Bullet>
            <Text style={styles.bold}>Device &amp; usage data</Text> — basic technical information
            needed to operate the App reliably.
          </Bullet>
        </Section>

        <Section title="2. Why We Access Your Contacts">
          <Para>
            With your explicit permission, we collect your contacts to:
          </Para>
          <Bullet>
            <Text style={styles.bold}>Marketing and promotion</Text> — share information about{' '}
            {COMPANY} projects, new launches, offers, and events with you and with people in your
            contact list who may be interested in our properties.
          </Bullet>
          <Bullet>Contact you and your provided references about your booking and payments.</Bullet>
          <Bullet>Verify and support your registration and KYC process.</Bullet>
          <Bullet>Provide customer service and important account or construction updates.</Bullet>
          <Para>
            Contacts permission is requested after you log in, and your contact list is periodically
            re-synced while permission remains granted so our records stay up to date. Granting
            access is entirely your choice — the App functions for browsing your property and
            completing registration even if you decline.
          </Para>
        </Section>

        <Section title="3. How We Use Your Information">
          <Bullet>To provide, maintain, and improve the App and our services.</Bullet>
          <Bullet>To process your bookings, registry, and payment schedules.</Bullet>
          <Bullet>To communicate with you about your account and properties.</Bullet>
          <Bullet>
            To send marketing and promotional communications about {COMPANY} projects, launches,
            and offers — including to contacts you have shared with us — until you or they opt out.
          </Bullet>
          <Bullet>To comply with legal and regulatory obligations.</Bullet>
        </Section>

        <Section title="4. How We Store and Protect Your Data">
          <Para>
            Your information is stored on secured servers and transmitted over encrypted
            connections. Access is restricted to authorised {COMPANY} personnel who need it to serve
            you. While no system is perfectly secure, we take reasonable measures to protect your
            information against unauthorised access, alteration, or disclosure.
          </Para>
        </Section>

        <Section title="5. Sharing and Disclosure">
          <Para>
            We do not sell your personal information or your contacts. We may share information only:
          </Para>
          <Bullet>With service providers who help us operate the App, under confidentiality terms.</Bullet>
          <Bullet>When required by law, regulation, or valid legal process.</Bullet>
          <Bullet>To protect the rights, safety, and property of {COMPANY} and our users.</Bullet>
        </Section>

        <Section title="6. Data Retention">
          <Para>
            We keep your information for as long as your account is active or as needed to provide
            our services and meet legal obligations. You may request deletion of your data,
            including your uploaded contacts, as described below.
          </Para>
        </Section>

        <Section title="7. Your Choices and Rights">
          <Bullet>
            <Text style={styles.bold}>Revoke contacts access</Text> — turn off contacts permission
            for the App at any time in your device Settings.
          </Bullet>
          <Bullet>
            <Text style={styles.bold}>Access, correction, deletion</Text> — request a copy,
            correction, or deletion of your personal data and uploaded contacts by contacting us.
          </Bullet>
          <Bullet>
            <Text style={styles.bold}>Opt out of marketing</Text> — you (or anyone we contact from
            your shared contact list) can opt out of marketing communications at any time by
            contacting us at {SUPPORT_EMAIL} or using the opt-out option in the communication.
          </Bullet>
          <Bullet>
            <Text style={styles.bold}>Withdraw consent</Text> — you may withdraw consent for
            optional processing without affecting your ability to use core App features.
          </Bullet>
        </Section>

        <Section title="8. Children's Privacy">
          <Para>
            The App is not intended for use by children under 18. We do not knowingly collect
            personal information from children.
          </Para>
        </Section>

        <Section title="9. Changes to This Policy">
          <Para>
            We may update this Privacy Policy from time to time. Material changes will be reflected
            by updating the effective date above and, where appropriate, through in-app notice.
          </Para>
        </Section>

        <Section title="10. Contact Us">
          <Para>If you have questions or requests regarding this policy or your data, contact us:</Para>
          <View style={styles.contactBox}>
            <View style={styles.contactRow}>
              <Ionicons name="mail-outline" size={16} color={colors.textSecondary} />
              <Text style={styles.contactText}>{SUPPORT_EMAIL}</Text>
            </View>
            <View style={styles.contactRow}>
              <Ionicons name="business-outline" size={16} color={colors.textSecondary} />
              <Text style={styles.contactText}>{COMPANY_ADDRESS}</Text>
            </View>
          </View>
        </Section>

        <Text style={styles.footer}>
          © {new Date().getFullYear()} {COMPANY}. All rights reserved.
        </Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  scrollContent: { padding: spacing.lg, paddingBottom: spacing['4xl'] },
  effective: { fontSize: typography.caption, color: colors.textMuted, marginBottom: spacing.md },
  para: { fontSize: typography.body, color: colors.textSecondary, lineHeight: 22, marginBottom: spacing.sm },
  bold: { fontWeight: typography.weightSemibold, color: colors.text },

  callout: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    borderRadius: radius.lg,
    padding: spacing.lg,
    marginVertical: spacing.lg,
  },
  calloutHeader: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginBottom: spacing.sm },
  calloutTitle: { fontSize: typography.body, fontWeight: typography.weightSemibold, color: colors.text },
  calloutText: { fontSize: typography.body, color: colors.textSecondary, lineHeight: 22 },

  section: { marginTop: spacing.lg },
  sectionTitle: {
    fontSize: typography.h3,
    fontWeight: typography.weightSemibold,
    color: colors.text,
    marginBottom: spacing.sm,
  },
  bulletRow: { flexDirection: 'row', alignItems: 'flex-start', marginBottom: spacing.sm },
  bulletDot: {
    width: 6, height: 6, borderRadius: 3, backgroundColor: colors.textMuted,
    marginTop: 8, marginRight: spacing.md,
  },
  bulletText: { flex: 1, fontSize: typography.body, color: colors.textSecondary, lineHeight: 22 },

  contactBox: {
    backgroundColor: colors.surfaceAlt,
    borderRadius: radius.md,
    padding: spacing.md,
    marginTop: spacing.sm,
    gap: spacing.sm,
  },
  contactRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  contactText: { fontSize: typography.body, color: colors.text, fontWeight: typography.weightMedium },

  footer: { fontSize: typography.small, color: colors.textMuted, textAlign: 'center', marginTop: spacing['3xl'] },
});
