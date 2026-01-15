import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import React from 'react';
import { Dimensions, Image, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';

const { width, height } = Dimensions.get('window');

export default function AboutUs() {
  const handleBack = () => {
    router.back();
  };

  const handleBookFlat = () => {
    router.push('/book-flat');
  };

  return (
    <LinearGradient
      colors={['#F0F4FF', '#FAFBFF']}
      style={styles.container}
    >
      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
        {/* Header Section */}
        <View style={styles.header}>
          <TouchableOpacity style={styles.backButton} onPress={handleBack}>
            <Ionicons name="arrow-back" size={24} color="#1F2937" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>About Shivai</Text>
          <View style={styles.placeholder} />
        </View>

        {/* Logo Section */}
        <View style={styles.logoSection}>
          <Image 
            source={require('@/assets/logo.png')} 
            style={styles.logoImage}
            resizeMode="contain"
          />
        </View>

        {/* Main Content */}
        <View style={styles.content}>
          {/* Hero Section with 25 Years */}
          <View style={styles.heroSection}>
            <View style={styles.yearsBadge}>
              <Text style={styles.yearsNumber}>25</Text>
              <Text style={styles.yearsText}>YEARS</Text>
            </View>
            <Text style={styles.trustText}>OF TRUST & EXCELLENCE</Text>
            <Text style={styles.sinceText}>Since 1999</Text>
          </View>

          {/* About Us Content */}
          <View style={styles.aboutContent}>
            <Text style={styles.aboutTitle}>Our Journey</Text>
            
            <Text style={styles.description}>
              Our construction journey began in 1999, founded by Ashok Vitthalrao Shrimanwar in Nanded. 
              It wasn't a legacy business from a wealthy family, but a humble beginning that started in a 
              small room—while studying and working as a hotel waiter.
            </Text>
            
            <Text style={styles.description}>
              Today, our business stands strong on three core pillars: Quality, Trust, and Commitment. 
              These values have guided us with integrity every step of the way.
            </Text>
          </View>

          {/* Core Values Section */}
          <View style={styles.valuesSection}>
            <Text style={styles.valuesTitle}>Our Core Values</Text>
            <View style={styles.valuesList}>
              <View style={styles.valueItem}>
                <LinearGradient
                  colors={['#3B82F6', '#60A5FA']}
                  style={styles.valueIconContainer}
                >
                  <Ionicons name="diamond" size={24} color="white" />
                </LinearGradient>
                <Text style={styles.valueText}>Quality</Text>
                <Text style={styles.valueSubtext}>Excellence in every detail</Text>
              </View>
              
              <View style={styles.valueItem}>
                <LinearGradient
                  colors={['#10B981', '#34D399']}
                  style={styles.valueIconContainer}
                >
                  <Ionicons name="shield-checkmark" size={24} color="white" />
                </LinearGradient>
                <Text style={styles.valueText}>Trust</Text>
                <Text style={styles.valueSubtext}>Reliable partnerships</Text>
              </View>
              
              <View style={styles.valueItem}>
                <LinearGradient
                  colors={['#F59E0B', '#FBBF24']}
                  style={styles.valueIconContainer}
                >
                  <Ionicons name="heart" size={24} color="white" />
                </LinearGradient>
                <Text style={styles.valueText}>Commitment</Text>
                <Text style={styles.valueSubtext}>Dedicated service</Text>
              </View>
            </View>
          </View>

          {/* Stats Section */}
          <View style={styles.statsSection}>
            <View style={styles.statItem}>
              <Text style={styles.statNumber}>1000+</Text>
              <Text style={styles.statLabel}>Happy Families</Text>
            </View>
            <View style={styles.statItem}>
              <Text style={styles.statNumber}>50+</Text>
              <Text style={styles.statLabel}>Completed Projects</Text>
            </View>
            <View style={styles.statItem}>
              <Text style={styles.statNumber}>25+</Text>
              <Text style={styles.statLabel}>Years Experience</Text>
            </View>
          </View>

          {/* Call to Action */}
          <TouchableOpacity style={styles.ctaButton} onPress={handleBookFlat}>
            <LinearGradient
              colors={['#10B981', '#34D399']}
              style={styles.ctaButtonGradient}
            >
              <Ionicons name="home" size={20} color="white" />
              <Text style={styles.ctaButtonText}>Book Your Dream Home</Text>
            </LinearGradient>
          </TouchableOpacity>

          {/* Footer */}
          <View style={styles.footer}>
            <Text style={styles.footerText}>Quality • Trust • Commitment</Text>
            <Text style={styles.footerSubtext}>Building Dreams, Creating Homes</Text>
          </View>
        </View>
      </ScrollView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollView: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 60,
    paddingBottom: 20,
    paddingHorizontal: 24,
  },
  backButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'white',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#1F2937',
  },
  placeholder: {
    width: 44,
  },
  logoSection: {
    alignItems: 'center',
    paddingVertical: 20,
  },
  logoImage: {
    width: width * 0.7,
    height: 80,
  },
  content: {
    paddingHorizontal: 24,
    paddingBottom: 40,
  },
  heroSection: {
    alignItems: 'center',
    marginBottom: 40,
    paddingVertical: 30,
    backgroundColor: 'white',
    borderRadius: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 5,
  },
  yearsBadge: {
    alignItems: 'center',
    marginBottom: 16,
  },
  yearsNumber: {
    fontSize: 64,
    fontWeight: 'bold',
    color: '#3B82F6',
    lineHeight: 64,
  },
  yearsText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#3B82F6',
    letterSpacing: 2,
  },
  trustText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1F2937',
    textAlign: 'center',
    marginBottom: 8,
    letterSpacing: 1,
  },
  sinceText: {
    fontSize: 14,
    color: '#6B7280',
    textAlign: 'center',
  },
  aboutContent: {
    marginBottom: 40,
  },
  aboutTitle: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#1F2937',
    marginBottom: 20,
    textAlign: 'center',
  },
  description: {
    fontSize: 16,
    color: '#4B5563',
    lineHeight: 24,
    marginBottom: 16,
    textAlign: 'justify',
  },
  valuesSection: {
    marginBottom: 40,
  },
  valuesTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#1F2937',
    marginBottom: 24,
    textAlign: 'center',
  },
  valuesList: {
    gap: 20,
  },
  valueItem: {
    alignItems: 'center',
    backgroundColor: 'white',
    borderRadius: 16,
    paddingVertical: 24,
    paddingHorizontal: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  valueIconContainer: {
    width: 60,
    height: 60,
    borderRadius: 30,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
  },
  valueText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1F2937',
    marginBottom: 4,
  },
  valueSubtext: {
    fontSize: 14,
    color: '#6B7280',
    textAlign: 'center',
  },
  statsSection: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 40,
    gap: 12,
  },
  statItem: {
    flex: 1,
    alignItems: 'center',
    backgroundColor: 'white',
    borderRadius: 12,
    paddingVertical: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  statNumber: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#3B82F6',
    marginBottom: 4,
  },
  statLabel: {
    fontSize: 12,
    color: '#6B7280',
    textAlign: 'center',
  },
  ctaButton: {
    borderRadius: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 6,
    elevation: 6,
    marginBottom: 40,
  },
  ctaButtonGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 18,
    paddingHorizontal: 30,
    borderRadius: 16,
    gap: 8,
  },
  ctaButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: 'bold',
  },
  footer: {
    alignItems: 'center',
  },
  footerText: {
    fontSize: 16,
    color: '#4B5563',
    fontWeight: '500',
    textAlign: 'center',
    marginBottom: 4,
  },
  footerSubtext: {
    fontSize: 12,
    color: '#6B7280',
    textAlign: 'center',
  },
});