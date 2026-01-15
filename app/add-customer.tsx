import { StatusBar } from 'expo-status-bar';
import React from 'react';
import AddCustomerForm from '../components/AddCustomerForm';

export default function AddCustomerPage() {
  return (
    <>
      <StatusBar style="light" />
      <AddCustomerForm />
    </>
  );
}