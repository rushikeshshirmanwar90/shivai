import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import React from 'react';
import {
    Dimensions,
    Image,
    ScrollView,
    StyleSheet,
    Text,
    TouchableOpacity,
    View
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

const { width, height } = Dimensions.get('window');

export default function Index() {
  const handleAdminLogin = () => {
    router.push('/admin-login');
  };

  const handleUserLogin = () => {
    router.push('/login');
  };

  return (
    <LinearGradient
      colors={['#F0F4FF', '#FAFBFF', '#FFFFFF']} // Light blue to white gradient
      style={styles.container}
    >
      <SafeAreaView style={styles.safeArea}>
        <ScrollView 
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          bounces={false}
        >
          {/* Logo Section */}
          <View style={styles.logoSection}>
            <View style={styles.logoContainer}>
              <Image 
                source={require('@/assets/logo.png')} 
                style={styles.logoImage}
                resizeMode="contain"
              />
            </View>
            
            {/* Welcome Text */}
            <View style={styles.welcomeContainer}>
              <Text style={styles.welcomeTitle}>Welcome to</Text>
              <Text style={styles.companyName}>SHIVAI Construction</Text>
              <Text style={styles.tagline}>Building Dreams Since 1999</Text>
            </View>
          </View>

          {/* Login Options */}
          <View style={styles.loginOptionsContainer}>
            <Text style={styles.selectText}>Choose Your Access</Text>
            
            {/* Admin Login Button */}
            <TouchableOpacity style={styles.loginButton} onPress={handleAdminLogin}>
              <LinearGradient
                colors={['#EC4899', '#F472B6']} // Pink gradient like Xsite
                style={styles.loginButtonGradient}
              >
                <View style={styles.loginButtonContent}>
                  <View style={styles.iconContainer}>
                    <Ionicons name="shield-checkmark-outline" size={32} color="white" />
                  </View>
                  <View style={styles.loginButtonTextContainer}>
                    <Text style={styles.loginButtonTitle}>Admin Portal</Text>
                    <Text style={styles.loginButtonSubtitle}>Management Dashboard</Text>
                  </View>
                  <Ionicons name="arrow-forward" size={24} color="white" />
                </View>
              </LinearGradient>
            </TouchableOpacity>

            {/* User Login Button */}
            <TouchableOpacity style={styles.loginButton} onPress={handleUserLogin}>
              <LinearGradient
                colors={['#14B8A6', '#2DD4BF']} // Teal gradient like Xsite
                style={styles.loginButtonGradient}
              >
                <View style={styles.loginButtonContent}>
                  <View style={styles.iconContainer}>
                    <Ionicons name="person-outline" size={32} color="white" />
                  </View>
                  <View style={styles.loginButtonTextContainer}>
                    <Text style={styles.loginButtonTitle}>Customer Portal</Text>
                    <Text style={styles.loginButtonSubtitle}>Your Booking Access</Text>
                  </View>
                  <Ionicons name="arrow-forward" size={24} color="white" />
                </View>
              </LinearGradient>
            </TouchableOpacity>
          </View>

          {/* Features Section */}
          <View style={styles.featuresSection}>
            <View style={styles.featureItem}>
              <View style={[styles.featureIcon, { backgroundColor: '#FDF2F8' }]}>
                <Ionicons name="home-outline" size={24} color="#EC4899" />
              </View>
              <Text style={styles.featureText}>Quality Homes</Text>
            </View>
            <View style={styles.featureItem}>
              <View style={[styles.featureIcon, { backgroundColor: '#F0FDFA' }]}>
                <Ionicons name="shield-checkmark-outline" size={24} color="#14B8A6" />
              </View>
              <Text style={styles.featureText}>Trusted Service</Text>
            </View>
            <View style={styles.featureItem}>
              <View style={[styles.featureIcon, { backgroundColor: '#F0FDF4' }]}>
                <Ionicons name="time-outline" size={24} color="#22C55E" />
              </View>
              <Text style={styles.featureText}>25+ Years</Text>
            </View>
          </View>

          {/* Footer */}
          <View style={styles.footer}>
            <Text style={styles.footerText}>Quality • Trust • Commitment</Text>
            <Text style={styles.footerSubtext}>Your Dream Home Awaits</Text>
          </View>
        </ScrollView>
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
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: 24,
    paddingBottom: 40,
  },
  logoSection: {
    alignItems: 'center',
    paddingTop: 60,
    paddingBottom: 40,
  },
  logoContainer: {
    marginBottom: 32,
    alignItems: 'center',
    backgroundColor: 'white',
    borderRadius: 20,
    paddingVertical: 24,
    paddingHorizontal: 32,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  logoImage: {
    width: width * 0.75,
    height: 100,
  },
  welcomeContainer: {
    alignItems: 'center',
  },
  welcomeTitle: {
    fontSize: 18,
    color: '#6B7280',
    fontWeight: '400',
    marginBottom: 8,
  },
  companyName: {
    fontSize: 26,
    color: '#1F2937',
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 8,
    letterSpacing: 1,
  },
  tagline: {
    fontSize: 16,
    color: '#6B7280',
    fontWeight: '400',
    textAlign: 'center',
  },
  loginOptionsContainer: {
    paddingVertical: 32,
  },
  selectText: {
    fontSize: 22,
    color: '#1F2937',
    fontWeight: '600',
    textAlign: 'center',
    marginBottom: 32,
    letterSpacing: 0.5,
  },
  loginButton: {
    marginBottom: 24,
    borderRadius: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 8,
  },
  loginButtonGradient: {
    borderRadius: 20,
    paddingVertical: 24,
    paddingHorizontal: 24,
  },
  loginButtonContent: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  iconContainer: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 20,
  },
  loginButtonTextContainer: {
    flex: 1,
  },
  loginButtonTitle: {
    fontSize: 20,
    color: 'white',
    fontWeight: 'bold',
    marginBottom: 6,
  },
  loginButtonSubtitle: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.9)',
    fontWeight: '400',
  },
  featuresSection: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingVertical: 32,
    marginTop: 20,
  },
  featureItem: {
    alignItems: 'center',
    flex: 1,
  },
  featureIcon: {
    width: 50,
    height: 50,
    borderRadius: 25,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
  },
  featureText: {
    fontSize: 14,
    color: '#4B5563',
    fontWeight: '500',
    textAlign: 'center',
  },
  footer: {
    alignItems: 'center',
    paddingTop: 32,
    paddingBottom: 20,
  },
  footerText: {
    fontSize: 16,
    color: '#4B5563',
    fontWeight: '500',
    textAlign: 'center',
    marginBottom: 8,
  },
  footerSubtext: {
    fontSize: 14,
    color: '#6B7280',
    textAlign: 'center',
  },
});