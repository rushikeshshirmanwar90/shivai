import { StatusBar } from 'expo-status-bar';
import React from 'react';
import LoginScreen from '../components/LoginScreen';

export default function LoginPage() {
  return (
    <>
      <StatusBar style="light" />
      <LoginScreen />
    </>
  );
}