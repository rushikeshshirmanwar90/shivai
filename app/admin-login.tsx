import { StatusBar } from 'expo-status-bar';
import React from 'react';
import LoginScreen from '../components/LoginScreen';

// Admin and customer logins are merged into one unified form.
export default function AdminLoginPage() {
  return (
    <>
      <StatusBar style="dark" />
      <LoginScreen />
    </>
  );
}
