import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import React from 'react';
import {
    Dimensions,
    ScrollView,
    StyleSheet,
    Text,
    TouchableOpacity,
    View
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

const { width, height } = Dimensions.get('window');

export default function HomeScreen() {
  // Sample flat data - replace with actual data from API
  const myFlats = [
    {
      id: 1,
      name: 'A-101',
      bhk: '2 BHK',
      carpetArea: '850 sq.ft',
      project: 'Shivai Heights - Phase 1'
    },
    {
      id: 2,
      name: 'B-205',
      bhk: '3 BHK',
      carpetArea: '1200 sq.ft',
      project: 'Shivai Residency'
    }
  ];

  const handleFlatPress = (flat: any) => {
    // Navigate to flat details with flat data
    router.push({
      pathname: '/flat-details',
      params: {
        flatName: flat.name,
        bhk: flat.bhk,
        carpetArea: flat.carpetArea,
        project: flat.project,
      }
    });
  };

  return (
    <LinearGradient
      colors={['#F0F4FF', '#FAFBFF']}
      style={styles.container}
    >
      <SafeAreaView style={styles.safeArea}>
        <ScrollView 
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          bounces={false}
        >
          {/* Welcome Text at Top */}
          <View style={styles.welcomeContainer}>
            <Text style={styles.welcomeTitle}>Welcome Back!</Text>
            <Text style={styles.welcomeSubtitle}>
              Your trusted construction partner since 1999
            </Text>
          </View>

          {/* My Flats Section */}
          <View style={styles.flatsContainer}>
            <Text style={styles.sectionTitle}>My Flats</Text>
            
            {myFlats.map((flat) => (
              <TouchableOpacity 
                key={flat.id} 
                style={styles.flatCard}
                onPress={() => handleFlatPress(flat)}
              >
                <View style={styles.flatCardHeader}>
                  <View style={styles.flatIconContainer}>
                    <Ionicons name="home" size={28} color="#14B8A6" />
                  </View>
                  <View style={styles.flatInfo}>
                    <Text style={styles.flatName}>{flat.name}</Text>
                    <Text style={styles.flatProject}>{flat.project}</Text>
                  </View>
                  <Ionicons name="chevron-forward" size={24} color="#9CA3AF" />
                </View>
                
                <View style={styles.flatDetails}>
                  <View style={styles.detailItem}>
                    <Ionicons name="bed-outline" size={18} color="#6B7280" />
                    <Text style={styles.detailText}>{flat.bhk}</Text>
                  </View>
                  <View style={styles.detailDivider} />
                  <View style={styles.detailItem}>
                    <Ionicons name="resize-outline" size={18} color="#6B7280" />
                    <Text style={styles.detailText}>{flat.carpetArea}</Text>
                  </View>
                </View>
              </TouchableOpacity>
            ))}
          </View>

          {/* Footer */}
          <View style={styles.footer}>
            <Text style={styles.footerText}>Quality • Trust • Commitment</Text>
            <Text style={styles.footerSubtext}>Building Dreams, Creating Homes</Text>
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
  welcomeContainer: {
    alignItems: 'center',
    paddingVertical: 40,
    paddingTop: 60,
  },
  welcomeTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#1F2937',
    textAlign: 'center',
    marginBottom: 8,
  },
  welcomeSubtitle: {
    fontSize: 16,
    color: '#6B7280',
    textAlign: 'center',
  },
  flatsContainer: {
    paddingVertical: 32,
  },
  sectionTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#1F2937',
    marginBottom: 20,
    paddingHorizontal: 4,
  },
  flatCard: {
    backgroundColor: 'white',
    borderRadius: 16,
    padding: 20,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  flatCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  flatIconContainer: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#F0FDFA',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  flatInfo: {
    flex: 1,
  },
  flatName: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#1F2937',
    marginBottom: 4,
  },
  flatProject: {
    fontSize: 14,
    color: '#6B7280',
  },
  flatDetails: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F9FAFB',
    borderRadius: 12,
    padding: 16,
  },
  detailItem: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  detailDivider: {
    width: 1,
    height: 24,
    backgroundColor: '#E5E7EB',
    marginHorizontal: 12,
  },
  detailText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#374151',
  },
  footer: {
    alignItems: 'center',
    paddingTop: 32,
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