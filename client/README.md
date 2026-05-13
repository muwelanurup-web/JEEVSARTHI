# JEEVSARTHI Client - Web Application

Modern React-based web client for JEEVSARTHI livestock health management system.

## 📋 Overview

A responsive, multi-language web application built with React 18, Vite, and Tailwind CSS. Provides comprehensive dashboards and interfaces for farmers, veterinarians, regulators, lab technicians, and administrators.

## 🛠️ Technology Stack

- **Framework**: React 18
- **Build Tool**: Vite
- **Styling**: Tailwind CSS
- **Routing**: React Router v6
- **State Management**: React Context API
- **Forms**: React Hook Form
- **Charts**: Recharts
- **Icons**: Lucide React, React Icons
- **QR Codes**: React QR Code, HTML5 QR Code
- **Internationalization**: i18next, react-i18next
- **Maps**: React Simple Maps
- **Notifications**: React Hot Toast

## 📁 Directory Structure

```
client/
├── src/
│   ├── main.jsx           # Application entry point
│   ├── App.jsx            # Main App component
│   ├── index.css          # Global styles
│   ├── components/        # Reusable components
│   │   ├── admin/         # Admin-specific components
│   │   ├── treatment/     # Treatment-related components
│   │   └── ui/            # UI primitives
│   ├── pages/             # Page components
│   │   ├── admin/         # Admin pages
│   │   └── ...
│   ├── context/           # React contexts
│   │   ├── AuthContext.jsx
│   │   └── DarkModeContext.jsx
│   ├── services/          # API services
│   ├── utils/             # Utility functions
│   ├── router/            # Route configuration
│   └── layouts/           # Layout components
├── public/
└── package.json
```

## 🚀 Getting Started

### Installation

```bash
npm install
```

### Environment Variables

Create a `.env` file in the client directory:

```env
VITE_API_URL=http://localhost:5000/api
VITE_SOCKET_URL=http://localhost:5000
VITE_GOOGLE_CLIENT_ID=your_google_client_id
```

### Running the Application

**Development Mode:**
```bash
npm run dev
```

The app will be available at `http://localhost:5173`

**Production Build:**
```bash
npm run build
```

**Preview Production Build:**
```bash
npm run preview
```

## 📱 Features

### For Farmers
- Animal registration and management
- Treatment history tracking
- Alert notifications for withdrawal periods
- Video consultations with veterinarians
- QR code generation and scanning
- Lab test requests and results viewing
- Dashboard with animal health overview

### For Veterinarians
- Patient animal management
- Treatment prescriptions
- Lab test ordering
- Video consultations
- Prescription management
- Treatment history review

### For Lab Technicians
- Lab test order management
- Test result upload
- Test history tracking
- Dashboard for pending tests

### For Administrators
- National/State/District level analytics
- AMU pattern detection
- MRL compliance monitoring
- Veterinarian and lab management
- News and announcements
- Blockchain verification
- AI-powered insights

### For Regulators
- Compliance monitoring
- Regional analytics
- Violation tracking
- Reports and trends

## 🎨 UI Components

### Available UI Components
- Button
- Card
- Input
- Select
- Table
- Badge
- Textarea
- Label

### Custom Components
- AlertCard - Display system alerts
- QRScanner - Scan QR codes
- StatCard - Display statistics
- IndiaMap - Interactive map visualization
- LanguageSwitcher - Switch between languages
- Navbar - Navigation bar
- Sidebar - Side navigation

## 🌍 Internationalization

The app supports multiple languages:
- English (en)
- Hindi (hi)
- Marathi (mr)
- Gujarati (gu)

Translation files are located in `src/locales/` directory.

## 📊 Charts and Visualizations

Uses Recharts library for:
- Line charts
- Bar charts
- Pie charts
- Area charts
- Custom analytics dashboards

## 🔐 Authentication

- JWT-based authentication
- Google OAuth integration
- Role-based routing
- Protected routes
- Automatic token refresh

## 📱 Responsive Design

- Mobile-first approach
- Responsive layouts for all screen sizes
- Touch-friendly interfaces
- Optimized for tablets and desktops

## 🎯 Key Pages

### Public Pages
- Landing Page
- Login Page
- Register Page

### Protected Pages
- Dashboard (role-based)
- Animal Management
- Treatment Management
- Consultation Pages
- Prescription Pages
- Lab Test Pages
- Analytics Pages (admin/regulator)
- Settings Pages

## 🔄 State Management

Uses React Context API for:
- Authentication state
- Dark mode theme
- User preferences

## 📡 API Integration

- Centralized API service in `src/services/api.js`
- Axios for HTTP requests
- Socket.io client for real-time updates
- Error handling and retry logic

## 🎨 Styling

- Tailwind CSS for utility-first styling
- Custom CSS for specific components
- Dark mode support
- Consistent design system

## 🚀 Deployment

The client can be deployed on:
- Vercel (recommended)
- Netlify
- GitHub Pages
- Any static hosting service

Build command: `npm run build`
Output directory: `dist/`

## 🔧 Configuration

### Vite Configuration
Located in `vite.config.js` - configured for React with path aliases.

### Tailwind Configuration
Located in `tailwind.config.js` - custom theme and color palette.

### PostCSS Configuration
Located in `postcss.config.js` - PostCSS plugins setup.

---

**Note**: Ensure the backend server is running and accessible before starting the client application.

