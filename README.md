# RFID Tire Management - Mobile App Demo

A professional demo mobile application for the RFID Tire Management System, built with React Native and Expo.

## Features

### 🔐 Authentication
- Beautiful login screen with demo access
- Quick access as technician role

### 📊 Dashboard
- Real-time KPI cards showing:
  - Active Vehicles (487)
  - Scan Success Rate (98.5%)
  - Daily Exceptions (23)
  - Work Orders (142)
- High-priority alert banner
- Quick action buttons
- Recent activity feed

### 🚗 Vehicle Management
- Complete vehicle listing with search
- Status filters (Active, Warning, Locked, Maintenance)
- Vehicle cards showing:
  - License plate and type
  - Depot location
  - Tire count
  - Last scan time
  - Exception alerts

### 📡 RFID Scanning
- Interactive tire scanning simulation
- Visual truck layout with 22 tire positions
- Real-time scan progress (0-100%)
- Animated scanning indicators
- Scanned tire list with RFID tag data
- RSSI signal strength display
- Automatic completion alert

### 🔧 Work Orders
- Work order management with filters
- Priority badges (High, Medium, Low)
- Status tracking (Pending, In Progress, Completed)
- Quick action buttons (Start Work, Complete)
- Detailed work order information
- FAB for creating new work orders

### 👤 Profile
- User profile with avatar
- Performance statistics
- Account settings
- App configuration
- Theme settings
- Help & support
- Logout functionality

## Tech Stack

- **Framework**: React Native with Expo SDK 54
- **Navigation**: Expo Router v6
- **Language**: TypeScript
- **UI**: SF Symbols icons (IconSymbol component)
- **Animations**: React Native Animated API

## Getting Started

### Prerequisites
- Node.js 18+ installed
- Expo CLI installed globally
- iOS Simulator (Mac) or Android Emulator

### Installation

1. Install dependencies:
```bash
npm install
```

2. Start the development server:
```bash
npm start
```

3. Run on iOS:
```bash
npm run ios
```

4. Run on Android:
```bash
npm run android
```

5. Run on Web:
```bash
npm run web
```

## Demo Credentials

For the demo, simply click the "Continue as Technician" button on the login screen, or use any email/password combination.

## Screen Structure

```
app/
├── _layout.tsx                 # Root layout
├── login.tsx                   # Login screen
└── (tabs)/
    ├── _layout.tsx             # Tab navigation
    ├── index.tsx               # Dashboard
    ├── vehicles.tsx            # Vehicle list
    ├── scan.tsx                # RFID scanner
    ├── work-orders.tsx         # Work orders
    └── profile.tsx             # User profile
```

## Key Features Demonstrated

1. **Professional UI/UX**
   - Clean, modern design
   - Smooth animations
   - Intuitive navigation
   - Responsive layouts

2. **RFID Simulation**
   - 22 tire positions
   - Real-time scanning animation
   - Progress tracking
   - Signal strength display

3. **Fleet Management**
   - Vehicle status monitoring
   - Exception detection
   - Maintenance tracking

4. **Work Order System**
   - Priority management
   - Status workflow
   - Quick actions

## Demo Data

The app uses realistic dummy data including:
- 6 vehicles with various statuses
- 5 work orders with different priorities
- Real-time activity logs
- Performance metrics

## Future Enhancements

- Real API integration with Laravel backend
- Offline mode with local storage
- Push notifications
- Bluetooth RFID reader integration
- Photo upload for work orders
- Digital signatures
- Multi-language support

## License

© 2024 RFID Tire Management System. All Rights Reserved.

## Contact 

For demo questions or feedback, please contact the development team.
