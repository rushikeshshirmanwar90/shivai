import { StyleSheet, TouchableOpacity, View } from 'react-native';
import { router } from 'expo-router';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';

export default function HomeScreen() {
  const handleBookFlat = () => {
    router.push('/book-flat');
  };

  return (
    <ThemedView style={styles.container}>
      <View style={styles.centerContent}>
        <TouchableOpacity style={styles.bookButton} onPress={handleBookFlat}>
          <ThemedText style={styles.bookButtonText}>Book My Flat</ThemedText>
        </TouchableOpacity>
      </View>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  centerContent: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 40,
  },
  bookButton: {
    backgroundColor: '#007AFF',
    paddingVertical: 20,
    paddingHorizontal: 60,
    borderRadius: 16,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 4,
    },
    shadowOpacity: 0.3,
    shadowRadius: 6,
    elevation: 8,
    minWidth: 200,
  },
  bookButtonText: {
    color: '#FFFFFF',
    fontSize: 24,
    fontWeight: 'bold',
  },
});