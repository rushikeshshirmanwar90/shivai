import { StatusBar } from 'expo-status-bar';
import React from 'react';
import AdminLoginScreen from '../components/AdminLoginScreen';

export default function AdminLoginPage() {
  return (
    <>
      <StatusBar style="light" />
      <AdminLoginScreen />
    </>
  );
}