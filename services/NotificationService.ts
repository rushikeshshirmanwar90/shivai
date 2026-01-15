// NotificationService.ts
// Service for handling payment reminder notifications

export interface PaymentNotification {
  id: string;
  customerId: string;
  customerName: string;
  customerMobile: string;
  projectName: string;
  flatNumber: string;
  stageName: string;
  paymentDate: string; // ISO date string
  notificationDate: string; // ISO date string
  message: string;
  status: 'pending' | 'sent' | 'failed';
}

export interface PaymentScheduleData {
  customerName: string;
  customerMobile: string;
  projectName: string;
  flatNumber: string;
  paymentDates: { [stageId: string]: string }; // ISO date strings
}

export class NotificationService {
  private static instance: NotificationService;
  private notifications: PaymentNotification[] = [];

  private constructor() {}

  public static getInstance(): NotificationService {
    if (!NotificationService.instance) {
      NotificationService.instance = new NotificationService();
    }
    return NotificationService.instance;
  }

  /**
   * Create notification schedules for all payment stages
   */
  public schedulePaymentNotifications(bookingId: string, scheduleData: PaymentScheduleData): void {
    const stageNames: { [key: string]: string } = {
      'booking-token': 'Booking / Token Payment',
      'foundation-work': 'Foundation Work',
      'floor-slab': 'Selected Floor Slab Work',
      'brickwork-plumbing': 'Brickwork + Plumbing + Electrical + Plaster Work',
      'final-works': 'Final Works',
      'finishing-work': 'Finishing Work',
      'registry': 'Registry'
    };

    Object.entries(scheduleData.paymentDates).forEach(([stageId, paymentDateStr]) => {
      const paymentDate = new Date(paymentDateStr);
      const stageName = stageNames[stageId] || stageId;

      // Schedule notification 3 days before payment date
      const notificationDate = new Date(paymentDate);
      notificationDate.setDate(notificationDate.getDate() - 3);

      // Schedule notification 1 day before payment date
      const urgentNotificationDate = new Date(paymentDate);
      urgentNotificationDate.setDate(urgentNotificationDate.getDate() - 1);

      // Create 3-day reminder
      this.createNotification({
        id: `${bookingId}-${stageId}-3days`,
        customerId: bookingId,
        customerName: scheduleData.customerName,
        customerMobile: scheduleData.customerMobile,
        projectName: scheduleData.projectName,
        flatNumber: scheduleData.flatNumber,
        stageName,
        paymentDate: paymentDateStr,
        notificationDate: notificationDate.toISOString(),
        message: this.generateReminderMessage(scheduleData, stageName, paymentDate, 3),
        status: 'pending'
      });

      // Create 1-day urgent reminder
      this.createNotification({
        id: `${bookingId}-${stageId}-1day`,
        customerId: bookingId,
        customerName: scheduleData.customerName,
        customerMobile: scheduleData.customerMobile,
        projectName: scheduleData.projectName,
        flatNumber: scheduleData.flatNumber,
        stageName,
        paymentDate: paymentDateStr,
        notificationDate: urgentNotificationDate.toISOString(),
        message: this.generateReminderMessage(scheduleData, stageName, paymentDate, 1),
        status: 'pending'
      });
    });
  }

  /**
   * Create a single notification
   */
  private createNotification(notification: PaymentNotification): void {
    this.notifications.push(notification);
    console.log(`Notification scheduled: ${notification.id}`);
  }

  /**
   * Generate reminder message for payment
   */
  private generateReminderMessage(
    scheduleData: PaymentScheduleData,
    stageName: string,
    paymentDate: Date,
    daysRemaining: number
  ): string {
    const formattedDate = paymentDate.toLocaleDateString('en-GB');
    
    if (daysRemaining === 1) {
      return `Dear ${scheduleData.customerName}, 
      
URGENT REMINDER: Your payment for "${stageName}" is due TOMORROW (${formattedDate}) for ${scheduleData.projectName}, Flat ${scheduleData.flatNumber}.

Please ensure timely payment to avoid any delays in your booking process.

Thank you,
Shivai Properties`;
    } else {
      return `Dear ${scheduleData.customerName},

Payment Reminder: Your payment for "${stageName}" is due on ${formattedDate} for ${scheduleData.projectName}, Flat ${scheduleData.flatNumber}.

This is a friendly reminder to help you plan your payment in advance.

Thank you,
Shivai Properties`;
    }
  }

  /**
   * Get notifications due today
   */
  public getNotificationsDueToday(): PaymentNotification[] {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    return this.notifications.filter(notification => {
      const notificationDate = new Date(notification.notificationDate);
      return notificationDate >= today && 
             notificationDate < tomorrow && 
             notification.status === 'pending';
    });
  }

  /**
   * Send SMS notification (mock implementation)
   */
  public async sendSMSNotification(notification: PaymentNotification): Promise<boolean> {
    try {
      // Mock SMS service call
      console.log(`Sending SMS to ${notification.customerMobile}:`);
      console.log(notification.message);
      
      // In real implementation, integrate with SMS service like:
      // - Twilio
      // - AWS SNS
      // - Firebase Cloud Messaging
      // - Local SMS gateway
      
      // Update notification status
      notification.status = 'sent';
      
      return true;
    } catch (error) {
      console.error('Failed to send SMS:', error);
      notification.status = 'failed';
      return false;
    }
  }

  /**
   * Send email notification (mock implementation)
   */
  public async sendEmailNotification(notification: PaymentNotification, customerEmail: string): Promise<boolean> {
    try {
      // Mock email service call
      console.log(`Sending email to ${customerEmail}:`);
      console.log(`Subject: Payment Reminder - ${notification.stageName}`);
      console.log(notification.message);
      
      // In real implementation, integrate with email service like:
      // - SendGrid
      // - AWS SES
      // - Nodemailer
      // - Firebase Functions
      
      return true;
    } catch (error) {
      console.error('Failed to send email:', error);
      return false;
    }
  }

  /**
   * Process all pending notifications (to be called by cron job)
   */
  public async processPendingNotifications(): Promise<void> {
    const dueNotifications = this.getNotificationsDueToday();
    
    console.log(`Processing ${dueNotifications.length} notifications due today`);
    
    for (const notification of dueNotifications) {
      try {
        await this.sendSMSNotification(notification);
        // Optionally send email if email address is available
        // await this.sendEmailNotification(notification, customerEmail);
      } catch (error) {
        console.error(`Failed to process notification ${notification.id}:`, error);
      }
    }
  }

  /**
   * Get notification history for a customer
   */
  public getCustomerNotificationHistory(customerMobile: string): PaymentNotification[] {
    return this.notifications.filter(n => n.customerMobile === customerMobile);
  }

  /**
   * Get all notifications (for admin dashboard)
   */
  public getAllNotifications(): PaymentNotification[] {
    return this.notifications;
  }
}

// Usage example:
/*
const notificationService = NotificationService.getInstance();

// When payment schedule is submitted:
const paymentScheduleData = {
  customerName: "John Doe",
  customerMobile: "9876543210",
  projectName: "Shivai Heights - Phase 1",
  flatNumber: "A-101",
  paymentDates: {
    "booking-token": "2024-02-15T00:00:00.000Z",
    "foundation-work": "2024-04-01T00:00:00.000Z",
    "floor-slab": "2024-07-15T00:00:00.000Z",
    // ... other dates
  }
};

notificationService.schedulePaymentNotifications("booking-123", paymentScheduleData);

// Daily cron job to send notifications:
notificationService.processPendingNotifications();
*/