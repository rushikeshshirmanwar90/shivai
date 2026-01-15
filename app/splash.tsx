import { StatusBar } from 'expo-status-bar';
import React from 'react';
import SplashScreen from '../components/SplashScreen';

export default function SplashScreenPage() {
  return (
    <>
      <StatusBar style="light" />
      <SplashScreen />
    </>
  );
}