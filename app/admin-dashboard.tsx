import { StatusBar } from 'expo-status-bar';
import React from 'react';
import AdminDashboard from '../components/AdminDashboard';

export default function AdminDashboardPage() {
  return (
    <>
      <StatusBar style="light" />
      <AdminDashboard />
    </>
  );
}