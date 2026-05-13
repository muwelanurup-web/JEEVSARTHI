import { createBrowserRouter, Navigate, RouterProvider } from 'react-router-dom';
import Layout from '../layouts/Layout';
import LandingPage from '../pages/LandingPage';
import LoginPage from '../pages/LoginPage';
import RegisterPage from '../pages/RegisterPage';
import FarmerDashboard from '../pages/FarmerDashboard';
import FarmerProfile from '../pages/FarmerProfile';
import AddAnimal from '../pages/AddAnimal';
import AnimalsPage from '../pages/AnimalsPage';
import VetDashboard from '../pages/VetDashboard';
import LabDashboard from '../pages/LabDashboard';
import RegulatorDashboard from '../pages/RegulatorDashboard';
import AlertsPage from '../pages/AlertsPage';
import QRVerifyPage from '../pages/QRVerifyPage';
import ConsultationRequestPage from '../pages/ConsultationRequestPage';
import VetConsultationPage from '../pages/VetConsultationPage';
import FarmerConsultationPage from '../pages/FarmerConsultationPage';
import ConsultationChatPage from '../pages/ConsultationChatPage';
import ConsultationVideoPage from '../pages/ConsultationVideoPage';
import AddTreatment from '../pages/AddTreatment';
import MRLUsageOverview from '../pages/MRLUsageOverview';
import ScanQRAddAnimal from '../pages/ScanQRAddAnimal';
import VetProfile from '../pages/VetProfile';
import VetPrescriptionPage from '../pages/VetPrescriptionPage';
import TreatmentHistory from '../pages/TreatmentHistory';
import AnimalDetails from '../pages/AnimalDetails';
import AddLabReport from '../pages/AddLabReport';
import VetOrderLabTest from '../pages/VetOrderLabTest';
import LabTechDashboard from '../pages/LabTechDashboard';
import LabTechTestResult from '../pages/LabTechTestResult';
import TestHistory from '../pages/TestHistory';
import MRLDashboard from '../pages/MRLDashboard';
import { useAuth } from '../context/AuthContext';

// Admin Pages
import SuperAdminDashboard from '../pages/admin/SuperAdminDashboard';
import NationalAnalytics from '../pages/admin/NationalAnalytics';
import MRLComplianceOverview from '../pages/admin/MRLComplianceOverview';
import LiveAMUMonitoring from '../pages/admin/LiveAMUMonitoring';
import TrendsAndReports from '../pages/admin/TrendsAndReports';
import CreateStateAdmin from '../pages/admin/CreateStateAdmin';
import ManageStateAdmins from '../pages/admin/ManageStateAdmins';
import AddNews from '../pages/admin/AddNews';
import NewsHistory from '../pages/admin/NewsHistory';
import StateAdminDashboard from '../pages/admin/StateAdminDashboard';
import StateAnalytics from '../pages/admin/StateAnalytics';
import DistrictAnalytics from '../pages/admin/DistrictAnalytics';
import CreateDistrictAdmin from '../pages/admin/CreateDistrictAdmin';
import DistrictAdminDashboard from '../pages/admin/DistrictAdminDashboard';
import FarmList from '../pages/admin/FarmList';
import StateAdminFarms from '../pages/admin/StateAdminFarms';
import VeterinariansList from '../pages/admin/VeterinariansList';
import LabsList from '../pages/admin/LabsList';
import AIAlerts from '../pages/admin/AIAlerts';
import BlockchainLogs from '../pages/admin/BlockchainLogs';
import BlockchainVerificationMonitor from '../pages/admin/BlockchainVerificationMonitor';
import FarmAnimalRegistry from '../pages/admin/FarmAnimalRegistry';
import VeterinarianPrescriptionMonitoring from '../pages/admin/VeterinarianPrescriptionMonitoring';
import AdminSettings from '../pages/admin/AdminSettings';
import ManageDistrictAdmins from '../pages/admin/ManageDistrictAdmins';
import AIDashboardInsights from '../pages/admin/AIDashboardInsights';
import RetailerDashboard from '../pages/RetailerDashboard';

// Dashboard Redirect Component
const DashboardRedirect = () => {
  const { user } = useAuth();
  
  if (!user) {
    return <Navigate to="/login" replace />;
  }
  
  // Redirect based on user role
  switch (user.role) {
    case 'super_admin':
      return <Navigate to="/dashboard/admin/super-admin/dashboard" replace />;
    case 'state_admin':
      return <Navigate to="/dashboard/admin/state-admin/dashboard" replace />;
    case 'district_admin':
      return <Navigate to="/dashboard/admin/district-admin/dashboard" replace />;
    case 'regulator':
      return <Navigate to="/dashboard/regulator" replace />;
    case 'vet':
      return <Navigate to="/dashboard/vet" replace />;
    case 'lab':
      return <Navigate to="/dashboard/lab" replace />;
    case 'retailer':
      return <Navigate to="/dashboard/retailer" replace />;
    case 'farmer':
    default:
      return <Navigate to="/dashboard/farmer" replace />;
  }
};

// Protected Route Component
const ProtectedRoute = ({ children, allowedRoles }) => {
  const { isAuthenticated, user, loading } = useAuth();

  if (loading) {
    return <div className="flex items-center justify-center min-h-screen">Loading...</div>;
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user?.role)) {
    return <Navigate to="/" replace />;
  }

  return children;
};

// Public Route Component (redirect if authenticated)
const PublicRoute = ({ children }) => {
  const { isAuthenticated, loading } = useAuth();

  if (loading) {
    return <div className="flex items-center justify-center min-h-screen">Loading...</div>;
  }

  if (isAuthenticated) {
    return <Navigate to="/dashboard" replace />;
  }

  return children;
};

// Create router inside a component that has access to AuthProvider
const RouterContent = () => {
  const router = createBrowserRouter([
  {
    path: '/',
    element: <LandingPage />,
  },
  {
    path: '/login',
    element: (
      <PublicRoute>
        <LoginPage />
      </PublicRoute>
    ),
  },
  {
    path: '/register',
    element: (
      <PublicRoute>
        <RegisterPage />
      </PublicRoute>
    ),
  },
  {
    path: '/dashboard',
    element: (
      <ProtectedRoute>
        <Layout />
      </ProtectedRoute>
    ),
    children: [
      {
        index: true,
        element: <DashboardRedirect />,
      },
      {
        path: 'farmer',
        element: (
          <ProtectedRoute allowedRoles={['farmer']}>
            <FarmerDashboard />
          </ProtectedRoute>
        ),
      },
      {
        path: 'farmer/profile',
        element: (
          <ProtectedRoute allowedRoles={['farmer']}>
            <FarmerProfile />
          </ProtectedRoute>
        ),
      },
      {
        path: 'farmer/animals',
        element: (
          <ProtectedRoute allowedRoles={['farmer']}>
            <AnimalsPage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'farmer/animals/add',
        element: (
          <ProtectedRoute allowedRoles={['farmer']}>
            <AddAnimal />
          </ProtectedRoute>
        ),
      },
      {
        path: 'farmer/scan-qr',
        element: (
          <ProtectedRoute allowedRoles={['farmer']}>
            <ScanQRAddAnimal />
          </ProtectedRoute>
        ),
      },
      {
        path: 'farmer/animals/:id',
        element: (
          <ProtectedRoute allowedRoles={['farmer']}>
            <AnimalDetails />
          </ProtectedRoute>
        ),
      },
      {
        path: 'vet',
        element: (
          <ProtectedRoute allowedRoles={['vet']}>
            <VetDashboard />
          </ProtectedRoute>
        ),
      },
      {
        path: 'vet/profile',
        element: (
          <ProtectedRoute allowedRoles={['vet']}>
            <VetProfile />
          </ProtectedRoute>
        ),
      },
      {
        path: 'lab',
        element: (
          <ProtectedRoute allowedRoles={['lab']}>
            <LabDashboard />
          </ProtectedRoute>
        ),
      },
      {
        path: 'lab/report/add',
        element: (
          <ProtectedRoute allowedRoles={['lab']}>
            <AddLabReport />
          </ProtectedRoute>
        ),
      },
      {
        path: 'lab/tests',
        element: (
          <ProtectedRoute allowedRoles={['lab']}>
            <LabTechDashboard />
          </ProtectedRoute>
        ),
      },
      {
        path: 'regulator',
        element: (
          <ProtectedRoute allowedRoles={['regulator']}>
            <RegulatorDashboard />
          </ProtectedRoute>
        ),
      },
      {
        path: 'retailer',
        element: (
          <ProtectedRoute allowedRoles={['retailer']}>
            <RetailerDashboard />
          </ProtectedRoute>
        ),
      },
      {
        path: 'alerts',
        element: <AlertsPage />,
      },
      {
        path: 'consultation/request',
        element: (
          <ProtectedRoute allowedRoles={['farmer']}>
            <ConsultationRequestPage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'consultation/vet',
        element: (
          <ProtectedRoute allowedRoles={['vet']}>
            <VetConsultationPage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'consultation/farmer',
        element: (
          <ProtectedRoute allowedRoles={['farmer']}>
            <FarmerConsultationPage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'consultation/:id/chat',
        element: (
          <ProtectedRoute allowedRoles={['farmer', 'vet']}>
            <ConsultationChatPage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'consultation/:id/video',
        element: (
          <ProtectedRoute allowedRoles={['farmer', 'vet']}>
            <ConsultationVideoPage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'treatment/add',
        element: (
          <ProtectedRoute allowedRoles={['farmer', 'vet']}>
            <AddTreatment />
          </ProtectedRoute>
        ),
      },
      {
        path: 'treatment/history',
        element: (
          <ProtectedRoute allowedRoles={['farmer', 'vet']}>
            <TreatmentHistory />
          </ProtectedRoute>
        ),
      },
      {
        path: 'vet/prescription',
        element: (
          <ProtectedRoute allowedRoles={['vet']}>
            <VetPrescriptionPage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'vet/order-lab-test',
        element: (
          <ProtectedRoute allowedRoles={['vet']}>
            <VetOrderLabTest />
          </ProtectedRoute>
        ),
      },
      {
        path: 'mrl-usage',
        element: (
          <ProtectedRoute allowedRoles={['farmer']}>
            <MRLUsageOverview />
          </ProtectedRoute>
        ),
      },
      // Lab Technician Routes
      {
        path: 'lab/lab-tech',
        element: (
          <ProtectedRoute allowedRoles={['lab']}>
            <LabTechDashboard />
          </ProtectedRoute>
        ),
      },
      {
        path: 'lab/lab-tech/test/:id/result',
        element: (
          <ProtectedRoute allowedRoles={['lab']}>
            <LabTechTestResult />
          </ProtectedRoute>
        ),
      },
      {
        path: 'lab/lab-tech/test/:id',
        element: (
          <ProtectedRoute allowedRoles={['lab']}>
            <LabTechTestResult />
          </ProtectedRoute>
        ),
      },
      // Test History
      {
        path: 'lab/test-history',
        element: (
          <ProtectedRoute allowedRoles={['vet', 'farmer', 'lab']}>
            <TestHistory />
          </ProtectedRoute>
        ),
      },
      {
        path: 'lab/test-history/:id',
        element: (
          <ProtectedRoute allowedRoles={['vet', 'farmer', 'lab']}>
            <TestHistory />
          </ProtectedRoute>
        ),
      },
      // Admin MRL Dashboard
      {
        path: 'admin/super-admin/mrl-dashboard',
        element: (
          <ProtectedRoute allowedRoles={['super_admin', 'regulator']}>
            <MRLDashboard />
          </ProtectedRoute>
        ),
      },
      // Super Admin Routes
      {
        path: 'admin/super-admin/dashboard',
        element: (
          <ProtectedRoute allowedRoles={['super_admin']}>
            <SuperAdminDashboard />
          </ProtectedRoute>
        ),
      },
      {
        path: 'admin/super-admin/create-state-admin',
        element: (
          <ProtectedRoute allowedRoles={['super_admin']}>
            <CreateStateAdmin />
          </ProtectedRoute>
        ),
      },
      {
        path: 'admin/super-admin/manage-state-admins',
        element: (
          <ProtectedRoute allowedRoles={['super_admin']}>
            <ManageStateAdmins />
          </ProtectedRoute>
        ),
      },
      {
        path: 'admin/super-admin/national-analytics',
        element: (
          <ProtectedRoute allowedRoles={['super_admin']}>
            <NationalAnalytics />
          </ProtectedRoute>
        ),
      },
      {
        path: 'admin/super-admin/mrl-compliance',
        element: (
          <ProtectedRoute allowedRoles={['super_admin']}>
            <MRLComplianceOverview />
          </ProtectedRoute>
        ),
      },
      {
        path: 'admin/super-admin/live-amu-monitoring',
        element: (
          <ProtectedRoute allowedRoles={['super_admin']}>
            <LiveAMUMonitoring />
          </ProtectedRoute>
        ),
      },
      {
        path: 'admin/super-admin/trends-reports',
        element: (
          <ProtectedRoute allowedRoles={['super_admin']}>
            <TrendsAndReports />
          </ProtectedRoute>
        ),
      },
      {
        path: 'admin/super-admin/ai-dashboard-insights',
        element: (
          <ProtectedRoute allowedRoles={['super_admin']}>
            <AIDashboardInsights />
          </ProtectedRoute>
        ),
      },
      {
        path: 'admin/super-admin/add-news',
        element: (
          <ProtectedRoute allowedRoles={['super_admin']}>
            <AddNews />
          </ProtectedRoute>
        ),
      },
      {
        path: 'admin/super-admin/news-history',
        element: (
          <ProtectedRoute allowedRoles={['super_admin']}>
            <NewsHistory />
          </ProtectedRoute>
        ),
      },
      {
        path: 'admin/super-admin/edit-news/:newsId',
        element: (
          <ProtectedRoute allowedRoles={['super_admin']}>
            <AddNews />
          </ProtectedRoute>
        ),
      },
      // State Admin Routes
      {
        path: 'admin/state-admin/dashboard',
        element: (
          <ProtectedRoute allowedRoles={['state_admin']}>
            <StateAdminDashboard />
          </ProtectedRoute>
        ),
      },
      {
        path: 'admin/state-admin/create-district-admin',
        element: (
          <ProtectedRoute allowedRoles={['state_admin']}>
            <CreateDistrictAdmin />
          </ProtectedRoute>
        ),
      },
      {
        path: 'admin/state-admin/manage-district-admins',
        element: (
          <ProtectedRoute allowedRoles={['state_admin']}>
            <ManageDistrictAdmins />
          </ProtectedRoute>
        ),
      },
      {
        path: 'admin/state-admin/analytics',
        element: (
          <ProtectedRoute allowedRoles={['state_admin']}>
            <StateAnalytics />
          </ProtectedRoute>
        ),
      },
      {
        path: 'admin/state-admin/amu-monitoring',
        element: (
          <ProtectedRoute allowedRoles={['state_admin']}>
            <VeterinarianPrescriptionMonitoring />
          </ProtectedRoute>
        ),
      },
      {
        path: 'admin/state-admin/farms',
        element: (
          <ProtectedRoute allowedRoles={['state_admin']}>
            <StateAdminFarms />
          </ProtectedRoute>
        ),
      },
      // District Admin Routes
      {
        path: 'admin/district-admin/dashboard',
        element: (
          <ProtectedRoute allowedRoles={['district_admin']}>
            <DistrictAdminDashboard />
          </ProtectedRoute>
        ),
      },
      {
        path: 'admin/district-admin/analytics',
        element: (
          <ProtectedRoute allowedRoles={['district_admin']}>
            <DistrictAnalytics />
          </ProtectedRoute>
        ),
      },
      {
        path: 'admin/district-admin/treatment-logs',
        element: (
          <ProtectedRoute allowedRoles={['district_admin']}>
            <TreatmentHistory />
          </ProtectedRoute>
        ),
      },
      // Shared Admin Routes
      {
        path: 'admin/farms',
        element: (
          <ProtectedRoute allowedRoles={['super_admin', 'state_admin', 'district_admin']}>
            <FarmList />
          </ProtectedRoute>
        ),
      },
      {
        path: 'admin/farm-animal-registry',
        element: (
          <ProtectedRoute allowedRoles={['super_admin', 'state_admin', 'district_admin']}>
            <FarmAnimalRegistry />
          </ProtectedRoute>
        ),
      },
      {
        path: 'admin/veterinarian-prescription-monitoring',
        element: (
          <ProtectedRoute allowedRoles={['super_admin', 'state_admin', 'district_admin']}>
            <VeterinarianPrescriptionMonitoring />
          </ProtectedRoute>
        ),
      },
      {
        path: 'admin/veterinarians',
        element: (
          <ProtectedRoute allowedRoles={['super_admin', 'state_admin', 'district_admin']}>
            <VeterinariansList />
          </ProtectedRoute>
        ),
      },
      {
        path: 'admin/labs',
        element: (
          <ProtectedRoute allowedRoles={['super_admin', 'state_admin', 'district_admin']}>
            <LabsList />
          </ProtectedRoute>
        ),
      },
      {
        path: 'admin/alerts',
        element: (
          <ProtectedRoute allowedRoles={['super_admin', 'state_admin', 'district_admin']}>
            <AIAlerts />
          </ProtectedRoute>
        ),
      },
      {
        path: 'admin/blockchain-logs',
        element: (
          <ProtectedRoute allowedRoles={['super_admin', 'state_admin', 'district_admin']}>
            <BlockchainLogs />
          </ProtectedRoute>
        ),
      },
      {
        path: 'admin/blockchain-verification-monitor',
        element: (
          <ProtectedRoute allowedRoles={['super_admin', 'state_admin', 'district_admin']}>
            <BlockchainVerificationMonitor />
          </ProtectedRoute>
        ),
      },
      {
        path: 'admin/settings',
        element: (
          <ProtectedRoute allowedRoles={['super_admin', 'state_admin', 'district_admin']}>
            <AdminSettings />
          </ProtectedRoute>
        ),
      },
      ],
    },
    {
      path: '/verify/:hash',
      element: <QRVerifyPage />,
    },
  ],
  {
    future: {
      v7_startTransition: true,
    },
  }
  );

  return <RouterProvider router={router} />;
};

export { RouterContent };

