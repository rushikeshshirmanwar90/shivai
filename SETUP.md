# Shivai App Setup Guide

## 🚀 Getting Started

### Prerequisites
- Node.js 18+ installed
- npm or yarn package manager
- Expo CLI (will be installed with dependencies)
- iOS Simulator (for Mac) or Android Emulator

### Installation

1. **Install Dependencies**
```bash
cd shivai
npm install
# or
yarn install
```

2. **Install AsyncStorage**
The authentication system requires AsyncStorage for secure token storage:
```bash
npx expo install @react-native-async-storage/async-storage
```

3. **Start Development Server**
```bash
npm start
# or
yarn start
```

4. **Run on Device/Emulator**
```bash
# iOS
npm run ios

# Android
npm run android

# Web
npm run web
```

---

## 🔐 Authentication System

### Overview
The app now uses **real JWT-based authentication** instead of mock login.

### How It Works

1. **User Login**
   - User enters email and password
   - App sends credentials to backend API
   - Backend validates and returns JWT token
   - Token is stored securely in AsyncStorage
   - User is authenticated for future requests

2. **Token Storage**
   - Tokens are stored using `@react-native-async-storage/async-storage`
   - Tokens persist across app restarts
   - Tokens are automatically included in API requests

3. **Protected Routes**
   - Components check authentication status
   - Unauthenticated users are redirected to login
   - Client ID is retrieved from authenticated user

### Usage Example

```typescript
import { useAuth } from '@/contexts/AuthContext';

function MyComponent() {
  const { user, token, isAuthenticated, login, logout } = useAuth();

  const handleLogin = async () => {
    try {
      await login('user@example.com', 'password');
      // User is now authenticated
    } catch (error) {
      console.error('Login failed:', error);
    }
  };

  if (!isAuthenticated) {
    return <Text>Please login</Text>;
  }

  return <Text>Welcome, {user?.email}</Text>;
}
```

### Making Authenticated API Calls

```typescript
import { authenticatedFetch } from '@/lib/api';

// Automatically includes Authorization header
const response = await authenticatedFetch('api/projects', {
  method: 'GET',
});

const data = await response.json();
```

---

## 📝 Input Validation

The app now includes comprehensive input validation:

### Available Validators

```typescript
import { 
  isValidEmail, 
  isValidPhoneNumber, 
  isValidAadhaar, 
  isValidPAN,
  sanitizeInput 
} from '@/lib/api';

// Email validation
if (!isValidEmail(email)) {
  Alert.alert('Error', 'Invalid email format');
}

// Phone validation (10 digits)
if (!isValidPhoneNumber(phone)) {
  Alert.alert('Error', 'Invalid phone number');
}

// Aadhaar validation (12 digits)
if (!isValidAadhaar(aadhaar)) {
  Alert.alert('Error', 'Invalid Aadhaar number');
}

// PAN validation (ABCDE1234F format)
if (!isValidPAN(pan)) {
  Alert.alert('Error', 'Invalid PAN number');
}

// Sanitize user input
const cleanInput = sanitizeInput(userInput);
```

---

## 🏗️ Project Structure

```
shivai/
├── app/                      # Expo Router pages
│   ├── (tabs)/              # Tab navigation screens
│   ├── _layout.tsx          # Root layout with AuthProvider
│   ├── index.tsx            # Home/Landing page
│   ├── login.tsx            # Customer login
│   ├── admin-login.tsx      # Admin login
│   ├── book-flat.tsx        # Booking form
│   └── ...
├── components/              # Reusable components
│   ├── LoginScreen.tsx      # Login component
│   ├── AdminLoginScreen.tsx # Admin login component
│   ├── AddCustomerForm.tsx  # Customer form
│   └── booking/             # Booking components
├── contexts/                # React contexts
│   └── AuthContext.tsx      # Authentication context
├── lib/                     # Utilities
│   ├── api.ts              # API utilities & validation
│   └── domain.ts           # API domain configuration
├── assets/                  # Images, fonts, etc.
└── package.json
```

---

## 🔧 Configuration

### API Domain

Update the API domain in `lib/domain.ts`:

```typescript
// Production
export const domain = "https://real-estate-optimize-apis.vercel.app/";

// Development
// export const domain = "http://localhost:3000/";
```

---

## 🐛 Troubleshooting

### AsyncStorage Not Found
```bash
npx expo install @react-native-async-storage/async-storage
```

### Authentication Not Working
1. Check API domain is correct in `lib/domain.ts`
2. Verify backend is running
3. Check network connectivity
4. Clear AsyncStorage: 
```typescript
import AsyncStorage from '@react-native-async-storage/async-storage';
await AsyncStorage.clear();
```

### Token Expired
Tokens expire after 24 hours. User needs to login again.

### Client ID Not Found
Ensure user object from backend includes `clientId` or `id` field.

---

## 🔒 Security Features

### Implemented
✅ Real JWT authentication  
✅ Secure token storage (AsyncStorage)  
✅ Input validation and sanitization  
✅ Protected routes  
✅ Automatic token inclusion in requests  
✅ Client ID from authenticated user  

### Best Practices
- Never log sensitive data (tokens, passwords)
- Always validate user input
- Use HTTPS in production
- Implement token refresh mechanism
- Handle authentication errors gracefully

---

## 📱 Features

### Customer Portal
- Login with email/password
- View booking details
- Book new flats
- Payment schedule management

### Admin Portal
- Admin login
- Add customers
- Manage projects
- View analytics
- Staff management

---

## 🚀 Deployment

### Build for Production

```bash
# iOS
eas build --platform ios

# Android
eas build --platform android

# Both
eas build --platform all
```

### Environment Variables

For production builds, configure environment variables in `eas.json`:

```json
{
  "build": {
    "production": {
      "env": {
        "API_URL": "https://your-production-api.com"
      }
    }
  }
}
```

---

## 📚 Additional Resources

- [Expo Documentation](https://docs.expo.dev/)
- [React Native Documentation](https://reactnative.dev/)
- [Expo Router](https://docs.expo.dev/router/introduction/)
- [AsyncStorage](https://react-native-async-storage.github.io/async-storage/)

---

## 🆘 Support

For issues or questions:
1. Check this documentation
2. Review error logs
3. Check backend API status
4. Contact development team
