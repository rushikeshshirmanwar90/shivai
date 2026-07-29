import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import React, { useEffect } from 'react';
import { Dimensions, Image, StyleSheet, Text, View } from 'react-native';

const { width, height } = Dimensions.get('window');

export default function SplashScreen() {
  useEffect(() => {
    // Auto-navigate to home screen after 3 seconds
    const timer = setTimeout(() => {
      router.replace('/home');
    }, 3000);

    return () => clearTimeout(timer);
  }, []);

  return (
    <LinearGradient
      colors={['#F8FAFC', '#F8FAFC']}
      style={styles.container}
    >
      {/* Logo Section */}
      <View style={styles.logoContainer}>
        <Image 
          source={require('@/assets/logo.png')} 
          style={styles.logoImage}
          resizeMode="contain"
        />
      </View>

      {/* Tagline Section */}
      <View style={styles.taglineContainer}>
        <Text style={styles.taglineText}>Where our Story Begins,</Text>
        <View style={styles.taglineSecondLine}>
          <Text style={styles.taglineText}>Homes Built with Love From </Text>
          <Text style={styles.yearText}>1999</Text>
        </View>
      </View>

      {/* Loading indicator */}
      <View style={styles.loadingContainer}>
        <View style={styles.loadingDot} />
        <View style={[styles.loadingDot, styles.loadingDotDelay1]} />
        <View style={[styles.loadingDot, styles.loadingDotDelay2]} />
      </View>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 40,
  },
  logoContainer: {
    alignItems: 'center',
    marginBottom: height * 0.15,
  },
  logoImage: {
    width: width * 0.85,
    height: 150,
  },
  taglineContainer: {
    alignItems: 'center',
    paddingHorizontal: 20,
  },
  taglineText: {
    fontSize: 18,
    color: '#1F2937',
    fontWeight: '300',
    textAlign: 'center',
    lineHeight: 28,
  },
  taglineSecondLine: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    justifyContent: 'center',
  },
  yearText: {
    fontSize: 18,
    color: '#1E3A5F',
    fontWeight: '600',
    textAlign: 'center',
  },
  loadingContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 60,
    gap: 8,
  },
  loadingDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: 'rgba(31, 41, 55, 0.6)',
  },
  loadingDotDelay1: {
    backgroundColor: 'rgba(31, 41, 55, 0.8)',
  },
  loadingDotDelay2: {
    backgroundColor: '#1F2937',
  },
});