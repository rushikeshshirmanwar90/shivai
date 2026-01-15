import React from 'react';
import { SafeAreaView } from 'react-native';
import AboutUs from '../components/AboutUs';

export default function AboutUsScreen() {
  return (
    <SafeAreaView style={{ flex: 1 }}>
      <AboutUs />
    </SafeAreaView>
  );
}