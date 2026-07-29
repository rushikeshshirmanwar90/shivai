import { StatusBar } from 'expo-status-bar';
import React from 'react';
import AdminScanBooking from '../components/AdminScanBooking';

export default function ScanBookingPage() {
  return (
    <>
      <StatusBar style="dark" />
      <AdminScanBooking />
    </>
  );
}
