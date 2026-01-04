import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
} from 'react-native';

interface Props {
  onClose: () => void;
}

export default function TermsAndConditions({ onClose }: Props) {
  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Terms and Conditions</Text>
        <TouchableOpacity style={styles.closeButton} onPress={onClose}>
          <Text style={styles.closeButtonText}>✕</Text>
        </TouchableOpacity>
      </View>
      
      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Property Transfer & Ownership</Text>
          <Text style={styles.text}>
            • No Property/Flat Transfer Allowed During Construction{'\n'}
            • Full Ownership After Registration And Possession{'\n'}
            • Builder Retains Rights Until Then{'\n'}
            • Internal Changes Are Allowed Only In Brickwork Map
          </Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Amenities & Liability</Text>
          <Text style={styles.text}>
            • Non-refundable Amenities, As Per Brochure{'\n'}
            • The Company Is Not Liable For Delays Caused By Natural Disasters Or Legal Issues{'\n'}
            • Interior designer work will not be permitted before possession
          </Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Customer Responsibilities</Text>
          <Text style={styles.text}>
            • The Customer Is Responsible For Paying Registration Fees, Taxes, And Related Charges{'\n'}
            • Any Extra Costs Arising From Changes Must Be Borne By The Customer{'\n'}
            • All required loan documents must be submitted at the time of booking (if proceeding through home loan){'\n'}
            • If paying full amount through self contribution, all PDC cheques must be submitted at the time of booking
          </Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Cancellation & Refund Policy</Text>
          <Text style={styles.text}>
            • No Interest Will Be Paid On Cancellation{'\n'}
            • If Flat Booking Is Cancelled, Refund Will Be Issued Only After The Flat Is Resold{'\n'}
            • 10% Cancellation Deduction Charge + 1% GST will be applied{'\n'}
            • If Payment Is Delayed Beyond The Due Date, the Company Reserves The Right To Cancel Your Booking Without Prior Notice
          </Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Payment Terms</Text>
          <Text style={styles.text}>
            • All payments for each stage must be made in advance before commencement of the respective work{'\n'}
            • Payment delay beyond 31 days from due date may result in suspension of offers or discounts{'\n'}
            • 60% of the total cost will be covered through Bank Loan and 40% through Self Contribution{'\n'}
            • Bank Loan Amount May Vary; The Company Is Not Responsible
          </Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Important Notice</Text>
          <Text style={styles.importantText}>
            Booking Confirms Acceptance Of All Terms And Conditions
          </Text>
        </View>

        <View style={styles.footer}>
          <Text style={styles.footerText}>
            Please read all terms and conditions carefully before proceeding with your booking.
          </Text>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
    backgroundColor: '#f8f9fa',
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#333',
  },
  closeButton: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: '#dc3545',
    justifyContent: 'center',
    alignItems: 'center',
  },
  closeButtonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
  },
  content: {
    flex: 1,
    padding: 20,
  },
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#007AFF',
    marginBottom: 12,
  },
  text: {
    fontSize: 14,
    color: '#333',
    lineHeight: 22,
    textAlign: 'justify',
  },
  importantText: {
    fontSize: 16,
    color: '#dc3545',
    fontWeight: 'bold',
    textAlign: 'center',
    backgroundColor: '#fff3cd',
    padding: 12,
    borderRadius: 8,
  },
  footer: {
    marginTop: 20,
    padding: 16,
    backgroundColor: '#f8f9fa',
    borderRadius: 8,
    marginBottom: 20,
  },
  footerText: {
    fontSize: 14,
    color: '#666',
    textAlign: 'center',
    fontStyle: 'italic',
  },
});