import { StatusBar } from 'expo-status-bar';
import React from 'react';
import RegisterScreen from '../components/RegisterScreen';

export default function RegisterPage() {
  return (
    <>
      <StatusBar style="dark" />
      <RegisterScreen />
    </>
  );
}
