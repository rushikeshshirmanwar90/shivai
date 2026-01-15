# Database Schema for Payment Notifications

## Payment Schedule Table

This table stores payment schedule information for sending notifications to customers.

```sql
CREATE TABLE payment_schedules (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  booking_id INTEGER NOT NULL,
  customer_name VARCHAR(255) NOT NULL,
  customer_mobile VARCHAR(15) NOT NULL,
  project_name VARCHAR(255) NOT NULL,
  flat_number VARCHAR(50) NOT NULL,
  
  -- Payment Stage Dates (ISO format)
  booking_token_date DATETIME,
  foundation_work_date DATETIME,
  floor_slab_date DATETIME,
  brickwork_plumbing_date DATETIME,
  final_works_date DATETIME,
  finishing_work_date DATETIME,
  registry_date DATETIME,
  
  -- Payment Stage Details
  booking_token_percentage INTEGER DEFAULT 25,
  foundation_work_percentage INTEGER DEFAULT 5,
  floor_slab_percentage INTEGER DEFAULT 25,
  brickwork_plumbing_percentage INTEGER DEFAULT 25,
  final_works_percentage INTEGER DEFAULT 10,
  finishing_work_percentage INTEGER DEFAULT 5,
  registry_percentage INTEGER DEFAULT 5,
  
  -- Notification Status
  booking_token_notified BOOLEAN DEFAULT FALSE,
  foundation_work_notified BOOLEAN DEFAULT FALSE,
  floor_slab_notified BOOLEAN DEFAULT FALSE,
  brickwork_plumbing_notified BOOLEAN DEFAULT FALSE,
  final_works_notified BOOLEAN DEFAULT FALSE,
  finishing_work_notified BOOLEAN DEFAULT FALSE,
  registry_notified BOOLEAN DEFAULT FALSE,
  
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  
  FOREIGN KEY (booking_id) REFERENCES bookings(id)
);
```

## Notification Queue Table

This table manages the notification queue for payment reminders.

```sql
CREATE TABLE notification_queue (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  payment_schedule_id INTEGER NOT NULL,
  stage_name VARCHAR(100) NOT NULL,
  customer_name VARCHAR(255) NOT NULL,
  customer_mobile VARCHAR(15) NOT NULL,
  payment_date DATETIME NOT NULL,
  notification_date DATETIME NOT NULL, -- When to send notification (e.g., 3 days before)
  message TEXT NOT NULL,
  status ENUM('pending', 'sent', 'failed') DEFAULT 'pending',
  sent_at DATETIME NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  
  FOREIGN KEY (payment_schedule_id) REFERENCES payment_schedules(id)
);
```

## Sample Data Structure

When form is submitted, the data will be structured like this:

```json
{
  "customerName": "John Doe",
  "customerMobile": "9876543210",
  "projectName": "Shivai Heights - Phase 1",
  "flatNumber": "A-101",
  "paymentDates": {
    "booking-token": "2024-02-15T00:00:00.000Z",
    "foundation-work": "2024-04-01T00:00:00.000Z",
    "floor-slab": "2024-07-15T00:00:00.000Z",
    "brickwork-plumbing": "2024-10-30T00:00:00.000Z",
    "final-works": "2025-01-15T00:00:00.000Z",
    "finishing-work": "2025-03-28T00:00:00.000Z",
    "registry": "2025-04-30T00:00:00.000Z"
  },
  "homeLoanPercentage": "60",
  "selfContributionPercentage": "40",
  "remarks": "Customer prefers SMS notifications",
  "termsAccepted": true
}
```

## Notification Logic

1. **Automatic Notification Scheduling**: When payment schedule is saved, create notification entries 3-7 days before each payment date
2. **Daily Cron Job**: Check notification_queue for pending notifications due today
3. **SMS/Email Service**: Send notifications via SMS/Email service
4. **Status Tracking**: Update notification status and payment schedule notification flags

## API Endpoints

### Save Payment Schedule
```
POST /api/payment-schedules
Body: PaymentScheduleData
```

### Get Upcoming Payments
```
GET /api/payment-schedules/upcoming?days=7
Response: List of payments due in next 7 days
```

### Send Manual Notification
```
POST /api/notifications/send
Body: { payment_schedule_id, stage_name }
```

### Get Notification History
```
GET /api/notifications/history/:customer_mobile
Response: List of sent notifications for customer
```