import { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { adminAPI } from '../../services/api';
import { toast } from 'react-hot-toast';
import { Stethoscope, Search, Filter, Eye, FileText, Award, X, User, Phone, Mail, MapPin, Calendar, Pill, AlertCircle, CheckCircle, XCircle, BarChart3, Download } from 'lucide-react';
import { Card } from '../../components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../../components/ui/table';
import { Badge } from '../../components/ui/badge';
import { Button } from '../../components/ui/button';
import {
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts';
import { DISTRICTS_BY_STATE } from './CreateDistrictAdmin';

const VeterinarianPrescriptionMonitoring = () => {
  const { user } = useAuth();
  const [prescriptionsLoading, setPrescriptionsLoading] = useState(false);
  const [prescriptionsData, setPrescriptionsData] = useState({
    prescriptions: [],
    pagination: { page: 1, limit: 50, total: 0, pages: 1 },
    statistics: { totalPrescriptions: 0, pendingPrescriptions: 0, dispensedPrescriptions: 0, totalVeterinarians: 0, totalAMUUsage: 0, totalDrugCategories: 0 },
    topVets: [],
    medicineHistogram: [],
    retailerAnalytics: {
      kpis: {
        totalFeedSales: 0,
        highRiskFeedSales: 0,
        totalFeedQuantity: 0,
        avgRiskScore: 0,
      },
      feedSalesTrend: [],
      feedTypeDistribution: [],
      riskDistribution: [],
      amrImpactDistribution: [],
      feedSourceDistribution: [],
    },
  });
  const [prescriptionFilters, setPrescriptionFilters] = useState({
    search: '',
    status: '',
    dateRange: 'month',
    page: 1,
    state: '',
    district: '',
    species: '',
  });
  const [histogramDateRange, setHistogramDateRange] = useState('all');
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [selectedPrescription, setSelectedPrescription] = useState(null);
  const [states, setStates] = useState([]);
  const [districts, setDistricts] = useState([]);
  const [species] = useState(['cow', 'buffalo', 'goat']); // Only Cow, Buffalo, Goat as requested

  useEffect(() => {
    if (user?.role === 'state_admin' && user?.state) {
      // For state_admin, auto-set their state and load districts
      setPrescriptionFilters(prev => ({
        ...prev,
        state: user.state,
      }));
      loadDistrictsForState(user.state);
    } else if (user?.role !== 'state_admin') {
      loadStates();
    }
  }, [user]);

  useEffect(() => {
    if (user?.role === 'state_admin' && user?.state) {
      loadDistrictsForState(user.state);
    } else if (user?.role !== 'state_admin') {
      loadDistricts();
    }
  }, [prescriptionFilters.state, user]);

  useEffect(() => {
    // Only load prescriptions after state is set for state_admin
    if (user?.role === 'state_admin') {
      if (user?.state && prescriptionFilters.state === user.state) {
        loadVeterinarianPrescriptions();
      }
    } else {
      loadVeterinarianPrescriptions();
    }
  }, [prescriptionFilters, user]);

  useEffect(() => {
    // Only load histogram after state is set for state_admin
    if (user?.role === 'state_admin') {
      if (user?.state && prescriptionFilters.state === user.state) {
        loadHistogramData();
      }
    } else {
      loadHistogramData();
    }
  }, [histogramDateRange, prescriptionFilters.state, prescriptionFilters.district, prescriptionFilters.species, user]);

  const loadStates = () => {
    // Get all Indian states from DISTRICTS_BY_STATE
    const allStates = Object.keys(DISTRICTS_BY_STATE).sort();
    setStates(allStates);
  };

  const loadDistricts = () => {
    if (prescriptionFilters.state && DISTRICTS_BY_STATE[prescriptionFilters.state]) {
      const stateDistricts = DISTRICTS_BY_STATE[prescriptionFilters.state].sort();
      setDistricts(stateDistricts);
    } else {
      setDistricts([]);
    }
  };

  const loadDistrictsForState = (stateName) => {
    if (stateName && DISTRICTS_BY_STATE[stateName]) {
      const stateDistricts = DISTRICTS_BY_STATE[stateName].sort();
      setDistricts(stateDistricts);
    } else {
      setDistricts([]);
    }
  };

  const loadVeterinarianPrescriptions = async () => {
    try {
      setPrescriptionsLoading(true);
      // For state_admin, backend automatically filters by state, but we pass it for consistency
      const filters = {
        ...prescriptionFilters,
        limit: 20,
      };
      
      // Only include state/district/species if they have values (or for state_admin, always include state)
      if (user?.role === 'state_admin' && user?.state) {
        // State is already filtered by backend based on role, but include for clarity
        filters.state = user.state;
      } else if (prescriptionFilters.state) {
        filters.state = prescriptionFilters.state;
      }
      
      if (prescriptionFilters.district) {
        filters.district = prescriptionFilters.district;
      }
      
      if (prescriptionFilters.species) {
        filters.species = prescriptionFilters.species;
      }
      
      const response = await adminAPI.getAllVeterinarianPrescriptions(filters);
      if (response.data.success) {
        const data = response.data.data;
        setPrescriptionsData({
          ...data,
          retailerAnalytics: data.retailerAnalytics || {
            kpis: {
              totalFeedSales: 0,
              highRiskFeedSales: 0,
              totalFeedQuantity: 0,
              avgRiskScore: 0,
            },
            feedSalesTrend: [],
            feedTypeDistribution: [],
            riskDistribution: [],
            amrImpactDistribution: [],
            feedSourceDistribution: [],
          },
        });
      } else {
        toast.error(response.data.message || 'Failed to load prescriptions');
      }
    } catch (error) {
      console.error('Error loading prescriptions:', error);
      toast.error('Failed to load veterinarian prescriptions');
    } finally {
      setPrescriptionsLoading(false);
    }
  };

  const loadHistogramData = async () => {
    try {
      // For state_admin, backend automatically filters by state
      const filters = {
        dateRange: histogramDateRange,
        limit: 1, // We only need the histogram data
      };
      
      // Include state/district/species filters
      if (user?.role === 'state_admin' && user?.state) {
        filters.state = user.state;
      } else if (prescriptionFilters.state) {
        filters.state = prescriptionFilters.state;
      }
      
      if (prescriptionFilters.district) {
        filters.district = prescriptionFilters.district;
      }
      
      if (prescriptionFilters.species) {
        filters.species = prescriptionFilters.species;
      }
      
      const response = await adminAPI.getAllVeterinarianPrescriptions(filters);
      if (response.data.success && response.data.data.medicineHistogram) {
        setPrescriptionsData((prev) => ({
          ...prev,
          medicineHistogram: response.data.data.medicineHistogram,
        }));
      }
    } catch (error) {
      console.error('Error loading histogram data:', error);
    }
  };

  const handleDownloadHistogram = () => {
    try {
      const data = prescriptionsData.medicineHistogram || [];
      if (data.length === 0) {
        toast.error('No data available to download');
        return;
      }

      // Create CSV content
      let csvContent = 'Medicine Name,Total Dosage (mg),Prescription Count\n';
      data.forEach((item) => {
        csvContent += `"${item.name}",${item.count || item.totalDosageMg || 0},${item.prescriptionCount || 0}\n`;
      });

      // Create blob and download
      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
      const link = document.createElement('a');
      const url = URL.createObjectURL(blob);
      link.setAttribute('href', url);
      link.setAttribute(
        'download',
        `Medicine_Usage_Histogram_${histogramDateRange}_${new Date().toISOString().split('T')[0]}.csv`
      );
      link.style.visibility = 'hidden';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      toast.success('Histogram data downloaded successfully');
    } catch (error) {
      console.error('Error downloading histogram:', error);
      toast.error('Failed to download histogram data');
    }
  };

  const handleDownloadOverallData = async () => {
    try {
      toast.loading('Downloading overall data...', { id: 'download-overall' });
      
      // Fetch all prescriptions with current filters
      const response = await adminAPI.getAllVeterinarianPrescriptions({
        ...prescriptionFilters,
        limit: 10000,
        page: 1,
        state: prescriptionFilters.state || undefined,
        district: prescriptionFilters.district || undefined,
        species: prescriptionFilters.species || undefined,
      });

      if (!response.data.success) {
        toast.error('Failed to fetch data', { id: 'download-overall' });
        return;
      }

      const data = response.data.data;
      const allPrescriptions = data.prescriptions || [];
      const statistics = data.statistics || {};
      const medicineHistogram = data.medicineHistogram || [];
      const topVets = data.topVets || [];

      // Create comprehensive CSV content with multiple sheets/sections
      let csvContent = '=== VETERINARIAN PRESCRIPTION MONITORING - OVERALL DATA ===\n\n';
      
      // Section 1: Statistics Summary
      csvContent += '=== STATISTICS SUMMARY ===\n';
      csvContent += 'Metric,Value\n';
      csvContent += `Total Veterinarians,${statistics.totalVeterinarians || 0}\n`;
      csvContent += `Total Prescriptions,${statistics.totalPrescriptions || 0}\n`;
      csvContent += `AMU Usage (mg),${statistics.totalAMUUsage || 0}\n`;
      csvContent += `Drug Category,${statistics.totalDrugCategories || 0}\n`;
      csvContent += `Pending Prescriptions,${statistics.pendingPrescriptions || 0}\n`;
      csvContent += `Dispensed Prescriptions,${statistics.dispensedPrescriptions || 0}\n\n`;

      // Section 2: Medicine Usage Histogram
      csvContent += '=== MEDICINE USAGE HISTOGRAM ===\n';
      csvContent += 'Medicine Name,Total Dosage (mg),Prescription Count\n';
      medicineHistogram.forEach((item) => {
        csvContent += `"${item.name}",${item.count || item.totalDosageMg || 0},${item.prescriptionCount || 0}\n`;
      });
      csvContent += '\n';

      // Section 3: Top Prescribing Veterinarians
      csvContent += '=== TOP PRESCRIBING VETERINARIANS ===\n';
      csvContent += 'Rank,Veterinarian Name,Email,State,District,Prescription Count\n';
      topVets.forEach((vet, index) => {
        csvContent += `${index + 1},"${vet.vetName || 'N/A'}","${vet.vetEmail || 'N/A'}","${vet.state || 'N/A'}","${vet.district || 'N/A'}",${vet.prescriptionCount || 0}\n`;
      });
      csvContent += '\n';

      // Section 4: All Prescriptions
      csvContent += '=== ALL PRESCRIPTIONS ===\n';
      csvContent += 'Prescription ID,Date,Veterinarian Name,Veterinarian Email,Veterinarian Phone,Veterinarian State,Veterinarian District,Farmer Name,Farmer Email,Animal Name,Animal Pashu Aadhaar ID,Animal Species,Animal Breed,Disease,Symptoms,Diagnosis,Medicines,Status,Dispensed By,Dispensed At,Notes\n';

      allPrescriptions.forEach((prescription) => {
        const date = prescription.createdAt ? formatDate(prescription.createdAt) : 'N/A';
        const vetName = prescription.vetId?.name || 'N/A';
        const vetEmail = prescription.vetId?.email || 'N/A';
        const vetPhone = prescription.vetId?.phone || 'N/A';
        const vetState = prescription.vetId?.state || 'N/A';
        const vetDistrict = prescription.vetId?.district || 'N/A';
        const farmerName = prescription.farmerId?.name || 'N/A';
        const farmerEmail = prescription.farmerId?.email || 'N/A';
        const animalName = prescription.animalId?.name || 'N/A';
        const animalPashuAadhaar = prescription.animalId?.pashuAadhaarId || prescription.animalId?.tagId || 'N/A';
        const animalSpecies = prescription.animalId?.species || 'N/A';
        const animalBreed = prescription.animalId?.breed || 'N/A';
        const disease = prescription.disease || 'N/A';
        const symptoms = prescription.symptoms ? prescription.symptoms.join('; ') : 'N/A';
        const diagnosis = prescription.diagnosis || 'N/A';
        const medicines = prescription.medicines 
          ? prescription.medicines.map(m => `${m.name} (${m.dosage}, ${m.frequency}, ${m.days} days)`).join('; ')
          : 'N/A';
        const status = prescription.status || 'N/A';
        const dispensedBy = prescription.dispensedBy?.name || 'N/A';
        const dispensedAt = prescription.dispensedAt ? formatDate(prescription.dispensedAt) : 'N/A';
        const notes = prescription.notes || 'N/A';

        csvContent += `"${prescription._id}","${date}","${vetName}","${vetEmail}","${vetPhone}","${vetState}","${vetDistrict}","${farmerName}","${farmerEmail}","${animalName}","${animalPashuAadhaar}","${animalSpecies}","${animalBreed}","${disease}","${symptoms}","${diagnosis}","${medicines}","${status}","${dispensedBy}","${dispensedAt}","${notes}"\n`;
      });

      // Create blob and download
      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
      const link = document.createElement('a');
      const url = URL.createObjectURL(blob);
      link.setAttribute('href', url);
      const dateStr = new Date().toISOString().split('T')[0];
      const filterStr = [
        prescriptionFilters.state ? prescriptionFilters.state : '',
        prescriptionFilters.district ? prescriptionFilters.district : '',
        prescriptionFilters.species ? prescriptionFilters.species : '',
        prescriptionFilters.dateRange ? prescriptionFilters.dateRange : '',
      ].filter(Boolean).join('_') || 'all';
      link.setAttribute(
        'download',
        `Veterinarian_Prescription_Monitoring_Overall_${filterStr}_${dateStr}.csv`
      );
      link.style.visibility = 'hidden';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      toast.success(`Downloaded overall data successfully (${allPrescriptions.length} prescriptions)`, { id: 'download-overall' });
    } catch (error) {
      console.error('Error downloading overall data:', error);
      toast.error('Failed to download overall data', { id: 'download-overall' });
    }
  };

  const handleDownloadAllPrescriptions = async () => {
    try {
      toast.loading('Downloading all prescriptions data...', { id: 'download-all' });
      
      // Fetch all prescriptions with current filters (no pagination limit)
      const response = await adminAPI.getAllVeterinarianPrescriptions({
        ...prescriptionFilters,
        limit: 10000, // Large limit to get all data
        page: 1,
        state: prescriptionFilters.state || undefined,
        district: prescriptionFilters.district || undefined,
        species: prescriptionFilters.species || undefined,
      });

      if (!response.data.success) {
        toast.error('Failed to fetch prescriptions data', { id: 'download-all' });
        return;
      }

      const allPrescriptions = response.data.data.prescriptions || [];
      
      if (allPrescriptions.length === 0) {
        toast.error('No prescriptions data available to download', { id: 'download-all' });
        return;
      }

      // Create CSV content
      let csvContent = 'Prescription ID,Date,Veterinarian Name,Veterinarian Email,Veterinarian Phone,Veterinarian State,Veterinarian District,Farmer Name,Farmer Email,Animal Name,Animal Pashu Aadhaar ID,Animal Species,Animal Breed,Disease,Symptoms,Diagnosis,Medicines,Status,Dispensed By,Dispensed At,Notes\n';

      allPrescriptions.forEach((prescription) => {
        const date = prescription.createdAt ? formatDate(prescription.createdAt) : 'N/A';
        const vetName = prescription.vetId?.name || 'N/A';
        const vetEmail = prescription.vetId?.email || 'N/A';
        const vetPhone = prescription.vetId?.phone || 'N/A';
        const vetState = prescription.vetId?.state || 'N/A';
        const vetDistrict = prescription.vetId?.district || 'N/A';
        const farmerName = prescription.farmerId?.name || 'N/A';
        const farmerEmail = prescription.farmerId?.email || 'N/A';
        const animalName = prescription.animalId?.name || 'N/A';
        const animalPashuAadhaar = prescription.animalId?.pashuAadhaarId || prescription.animalId?.tagId || 'N/A';
        const animalSpecies = prescription.animalId?.species || 'N/A';
        const animalBreed = prescription.animalId?.breed || 'N/A';
        const disease = prescription.disease || 'N/A';
        const symptoms = prescription.symptoms ? prescription.symptoms.join('; ') : 'N/A';
        const diagnosis = prescription.diagnosis || 'N/A';
        const medicines = prescription.medicines 
          ? prescription.medicines.map(m => `${m.name} (${m.dosage}, ${m.frequency}, ${m.days} days)`).join('; ')
          : 'N/A';
        const status = prescription.status || 'N/A';
        const dispensedBy = prescription.dispensedBy?.name || 'N/A';
        const dispensedAt = prescription.dispensedAt ? formatDate(prescription.dispensedAt) : 'N/A';
        const notes = prescription.notes || 'N/A';

        csvContent += `"${prescription._id}","${date}","${vetName}","${vetEmail}","${vetPhone}","${vetState}","${vetDistrict}","${farmerName}","${farmerEmail}","${animalName}","${animalPashuAadhaar}","${animalSpecies}","${animalBreed}","${disease}","${symptoms}","${diagnosis}","${medicines}","${status}","${dispensedBy}","${dispensedAt}","${notes}"\n`;
      });

      // Create blob and download
      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
      const link = document.createElement('a');
      const url = URL.createObjectURL(blob);
      link.setAttribute('href', url);
      const dateStr = new Date().toISOString().split('T')[0];
      const filterStr = [
        prescriptionFilters.state ? prescriptionFilters.state : '',
        prescriptionFilters.district ? prescriptionFilters.district : '',
        prescriptionFilters.species ? prescriptionFilters.species : '',
        prescriptionFilters.dateRange ? prescriptionFilters.dateRange : '',
      ].filter(Boolean).join('_') || 'all';
      link.setAttribute(
        'download',
        `All_Prescriptions_${filterStr}_${dateStr}.csv`
      );
      link.style.visibility = 'hidden';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      toast.success(`Downloaded ${allPrescriptions.length} prescriptions successfully`, { id: 'download-all' });
    } catch (error) {
      console.error('Error downloading all prescriptions:', error);
      toast.error('Failed to download prescriptions data', { id: 'download-all' });
    }
  };

  const handlePrescriptionFilterChange = (key, value) => {
    setPrescriptionFilters((prev) => ({
      ...prev,
      [key]: value,
      page: key === 'page' ? value : 1, // Reset to page 1 when other filters change
    }));
  };

  const formatDate = (dateString) => {
    if (!dateString) return 'N/A';
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', { 
      year: 'numeric', 
      month: 'short', 
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const handleViewPrescription = (prescription) => {
    setSelectedPrescription(prescription);
    setShowDetailsModal(true);
  };

  const closeModal = () => {
    setShowDetailsModal(false);
    setSelectedPrescription(null);
  };

  return (
    <div className="space-y-6 p-6 bg-bg-light dark:bg-gray-900 min-h-screen">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white">AMU Monitoring</h1>
          <p className="text-gray-600 dark:text-gray-400 mt-1">
            {user?.role === 'state_admin' 
              ? `Monitor Antimicrobial Usage (AMU) for ${user?.state || 'your state'}`
              : 'Monitor Antimicrobial Usage (AMU) across the platform'}
          </p>
        </div>
        <button
          onClick={handleDownloadOverallData}
          className="flex items-center gap-2 px-4 py-2 bg-primary-green hover:bg-primary-green/90 text-white rounded-lg transition-colors text-sm font-medium shadow-md"
          title="Download Overall Data (Statistics, Histogram, and All Prescriptions) as CSV"
        >
          <Download className="w-5 h-5" />
          Download Overall Data (CSV)
        </button>
      </div>

      {/* Statistics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card className="p-6 bg-gradient-to-br from-green-50 to-green-100 dark:from-green-900/20 dark:to-green-800/20 rounded-xl shadow-md">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600 dark:text-gray-400 font-medium">AMU Usage</p>
              <p className="text-3xl font-bold text-green-600 dark:text-green-400 mt-2">
                {prescriptionsData.statistics.totalAMUUsage || 0}
              </p>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                mg (dosage × duration)
              </p>
            </div>
            <BarChart3 className="w-12 h-12 text-green-600 dark:text-green-400" />
          </div>
        </Card>

        <Card className="p-6 bg-gradient-to-br from-orange-50 to-orange-100 dark:from-orange-900/20 dark:to-orange-800/20 rounded-xl shadow-md">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600 dark:text-gray-400 font-medium">Drug Category</p>
              <p className="text-3xl font-bold text-orange-600 dark:text-orange-400 mt-2">
                {prescriptionsData.statistics.totalDrugCategories || 0}
              </p>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                Unique categories
              </p>
            </div>
            <Pill className="w-12 h-12 text-orange-600 dark:text-orange-400" />
          </div>
        </Card>

        <Card className="p-6 bg-gradient-to-br from-purple-50 to-purple-100 dark:from-purple-900/20 dark:to-purple-800/20 rounded-xl shadow-md">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600 dark:text-gray-400 font-medium">Total Veterinarians</p>
              <p className="text-3xl font-bold text-purple-600 dark:text-purple-400 mt-2">
                {prescriptionsData.statistics.totalVeterinarians || 0}
              </p>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                Active prescribers
              </p>
            </div>
            <User className="w-12 h-12 text-purple-600 dark:text-purple-400" />
          </div>
        </Card>

        <Card className="p-6 bg-gradient-to-br from-blue-50 to-blue-100 dark:from-blue-900/20 dark:to-blue-800/20 rounded-xl shadow-md">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600 dark:text-gray-400 font-medium">Total Prescriptions</p>
              <p className="text-3xl font-bold text-blue-600 dark:text-blue-400 mt-2">
                {prescriptionsData.statistics.totalPrescriptions}
              </p>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                All prescriptions
              </p>
            </div>
            <FileText className="w-12 h-12 text-blue-600 dark:text-blue-400" />
          </div>
        </Card>
      </div>

      {/* Filters Row */}
      <Card className="p-4 bg-white dark:bg-gray-800 rounded-xl shadow-md">
        <div className={`grid grid-cols-1 md:grid-cols-5 gap-4`}>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
            <input
              type="text"
              placeholder="Search Vet Name / ID..."
              value={prescriptionFilters.search}
              onChange={(e) => handlePrescriptionFilterChange('search', e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-gray-300 dark:border-gray-600 rounded-xl bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-primary-green text-sm"
            />
          </div>
          
          {user?.role !== 'state_admin' && (
            <select
              value={prescriptionFilters.state}
              onChange={(e) => {
                handlePrescriptionFilterChange('state', e.target.value);
                handlePrescriptionFilterChange('district', ''); // Reset district when state changes
              }}
              className="flex h-10 w-full rounded-xl border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-green"
            >
              <option value="">All States</option>
              {states.map((state) => (
                <option key={state} value={state}>
                  {state}
                </option>
              ))}
            </select>
          )}
          {user?.role === 'state_admin' && (
            <div className="flex h-10 w-full items-center rounded-xl border border-gray-300 dark:border-gray-600 bg-gray-50 dark:bg-gray-700 text-gray-700 dark:text-gray-300 px-3 py-2 text-sm">
              <span className="font-medium">{user?.state || 'State'}</span>
            </div>
          )}

          <select
            value={prescriptionFilters.district}
            onChange={(e) => handlePrescriptionFilterChange('district', e.target.value)}
            disabled={!prescriptionFilters.state}
            className="flex h-10 w-full rounded-xl border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-green disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <option value="">All Districts</option>
            {districts.map((district) => (
              <option key={district} value={district}>
                {district}
              </option>
            ))}
          </select>

          <select
            value={prescriptionFilters.species}
            onChange={(e) => handlePrescriptionFilterChange('species', e.target.value)}
            className="flex h-10 w-full rounded-xl border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-green"
          >
            <option value="">All Species</option>
            {species.map((spec) => (
              <option key={spec} value={spec}>
                {spec === 'cow' ? 'Cow' : spec === 'buffalo' ? 'Buffalo' : 'Goat'}
              </option>
            ))}
          </select>

          <select
            value={prescriptionFilters.dateRange}
            onChange={(e) => handlePrescriptionFilterChange('dateRange', e.target.value)}
            className="flex h-10 w-full rounded-xl border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-green"
          >
            <option value="all">All Time</option>
            <option value="today">Today</option>
            <option value="week">Last 7 Days</option>
            <option value="month">This Month</option>
            <option value="quarter">Last 90 Days</option>
            <option value="year">This Year</option>
          </select>
        </div>
      </Card>

      {/* Medicine Usage Histogram */}
      <Card className="p-6 bg-white dark:bg-gray-800 rounded-xl shadow-md">
        <div className="flex items-center justify-between mb-6">
          <h3 className="text-xl font-semibold dark:text-white flex items-center gap-2">
            <BarChart3 className="w-5 h-5 text-primary-green" />
            Histogram of Medicines Used
          </h3>
        </div>
        
        <div className="flex flex-col md:flex-row gap-6">
          {/* Left Side - Filters */}
          <div className="flex flex-col gap-4 md:w-64">
            <div className="bg-gray-50 dark:bg-gray-700/50 p-4 rounded-lg border border-gray-200 dark:border-gray-600">
              <h4 className="text-sm font-semibold text-gray-900 dark:text-white mb-3 flex items-center gap-2">
                <Filter className="w-4 h-4 text-gray-500 dark:text-gray-400" />
                Filter Options
              </h4>
              
              {/* Date Range Filter */}
              <div className="space-y-2">
                <label className="text-xs text-gray-600 dark:text-gray-400 font-medium">
                  Date Range
                </label>
                <select
                  value={histogramDateRange}
                  onChange={(e) => setHistogramDateRange(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-primary-green text-sm"
                >
                  <option value="all">All Time</option>
                  <option value="today">Today</option>
                  <option value="week">Last 7 Days</option>
                  <option value="month">Last 30 Days</option>
                  <option value="quarter">Last 90 Days</option>
                </select>
              </div>

              {/* Download Button */}
              <button
                onClick={handleDownloadHistogram}
                className="w-full mt-4 flex items-center justify-center gap-2 px-4 py-2 bg-primary-green hover:bg-primary-green/90 text-white rounded-lg transition-colors text-sm font-medium"
                title="Download Histogram Data as CSV"
              >
                <Download className="w-4 h-4" />
                Download CSV
              </button>
            </div>
          </div>

          {/* Right Side - Chart */}
          <div className="flex-1">
            {prescriptionsData.medicineHistogram && prescriptionsData.medicineHistogram.length > 0 ? (
              <ResponsiveContainer width="100%" height={400}>
            <BarChart
              data={prescriptionsData.medicineHistogram}
              margin={{ top: 20, right: 30, left: 20, bottom: 80 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#e0e0e0" />
              <XAxis
                dataKey="name"
                angle={-45}
                textAnchor="end"
                height={100}
                interval={0}
                tick={{ fill: 'currentColor', fontSize: 11 }}
                stroke="#666"
              />
              <YAxis
                label={{ value: 'Total Dosage (mg)', angle: -90, position: 'insideLeft' }}
                tick={{ fill: 'currentColor' }}
                stroke="#666"
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: 'rgba(255, 255, 255, 0.95)',
                  border: '1px solid #ccc',
                  borderRadius: '8px',
                }}
                formatter={(value, name, props) => {
                  const prescriptionCount = props.payload.prescriptionCount || 0;
                  return [`${value} mg`, `Total Dosage (${prescriptionCount} prescription${prescriptionCount !== 1 ? 's' : ''})`];
                }}
                labelFormatter={(label) => `Medicine: ${label}`}
              />
              <Legend />
              <Bar
                dataKey="count"
                fill="#2E7D32"
                name="Total Dosage (mg)"
                radius={[8, 8, 0, 0]}
              />
              </BarChart>
            </ResponsiveContainer>
            ) : (
              <div className="flex items-center justify-center h-[400px] text-gray-500 dark:text-gray-400">
                <div className="text-center">
                  <BarChart3 className="w-16 h-16 mx-auto mb-4 text-gray-400" />
                  <p>No medicine usage data available</p>
                  <p className="text-sm mt-2">Medicine statistics will appear here once prescriptions are recorded</p>
                </div>
              </div>
            )}
          </div>
        </div>
      </Card>

      {/* Retailer Analytics Section */}
      <Card className="p-6 bg-white dark:bg-gray-800 rounded-xl shadow-md">
        <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-6 flex items-center gap-2">
          <BarChart3 className="w-6 h-6 text-primary-green" />
          Retailer Feed Sales Analytics
        </h2>
        
        {/* Retailer KPI Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-6">
          <Card className="p-4 bg-gradient-to-br from-blue-50 to-blue-100 dark:from-blue-900/20 dark:to-blue-800/20 rounded-xl">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600 dark:text-gray-400 font-medium">Total Feed Sales</p>
                <p className="text-3xl font-bold text-blue-600 dark:text-blue-400 mt-2">
                  {prescriptionsData.retailerAnalytics.kpis.totalFeedSales.toLocaleString()}
                </p>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                  Based on current filters
                </p>
              </div>
              <BarChart3 className="w-12 h-12 text-blue-600 dark:text-blue-400" />
            </div>
          </Card>

          <Card className="p-4 bg-gradient-to-br from-red-50 to-red-100 dark:from-red-900/20 dark:to-red-800/20 rounded-xl">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600 dark:text-gray-400 font-medium">High Risk Feed Sales</p>
                <p className="text-3xl font-bold text-red-600 dark:text-red-400 mt-2">
                  {prescriptionsData.retailerAnalytics.kpis.highRiskFeedSales.toLocaleString()}
                </p>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                  Risk score ≥ 6
                </p>
              </div>
              <AlertCircle className="w-12 h-12 text-red-600 dark:text-red-400" />
            </div>
          </Card>

          <Card className="p-4 bg-gradient-to-br from-green-50 to-green-100 dark:from-green-900/20 dark:to-green-800/20 rounded-xl">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600 dark:text-gray-400 font-medium">Total Feed Quantity (kg)</p>
                <p className="text-3xl font-bold text-green-600 dark:text-green-400 mt-2">
                  {prescriptionsData.retailerAnalytics.kpis.totalFeedQuantity.toLocaleString()}
                </p>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                  Sold quantity
                </p>
              </div>
              <Pill className="w-12 h-12 text-green-600 dark:text-green-400" />
            </div>
          </Card>

          <Card className="p-4 bg-gradient-to-br from-orange-50 to-orange-100 dark:from-orange-900/20 dark:to-orange-800/20 rounded-xl">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600 dark:text-gray-400 font-medium">Average Risk Score</p>
                <p className="text-3xl font-bold text-orange-600 dark:text-orange-400 mt-2">
                  {prescriptionsData.retailerAnalytics.kpis.avgRiskScore.toFixed(1)}
                </p>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                  Out of 10
                </p>
              </div>
              <AlertCircle className="w-12 h-12 text-orange-600 dark:text-orange-400" />
            </div>
          </Card>
        </div>

        {/* Retailer Charts */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Feed Sales Trend */}
          <Card className="p-4 bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700">
            <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-4">
              Feed Sales Trend
            </h3>
            {prescriptionsData.retailerAnalytics.feedSalesTrend && prescriptionsData.retailerAnalytics.feedSalesTrend.length > 0 ? (
              <ResponsiveContainer width="100%" height={300}>
                <LineChart data={prescriptionsData.retailerAnalytics.feedSalesTrend}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                  <XAxis 
                    dataKey="date" 
                    stroke="#6b7280"
                    tick={{ fill: '#6b7280', fontSize: 12 }}
                    angle={-45}
                    textAnchor="end"
                    height={80}
                  />
                  <YAxis 
                    stroke="#6b7280"
                    tick={{ fill: '#6b7280', fontSize: 12 }}
                  />
                  <Tooltip 
                    contentStyle={{ 
                      backgroundColor: '#ffffff', 
                      border: '1px solid #e5e7eb',
                      borderRadius: '8px',
                    }}
                  />
                  <Legend />
                  <Line
                    type="monotone"
                    dataKey="sales"
                    stroke="#3b82f6"
                    strokeWidth={2}
                    name="Sales Count"
                    dot={{ fill: '#3b82f6', r: 4 }}
                  />
                  <Line
                    type="monotone"
                    dataKey="avgRiskScore"
                    stroke="#ef4444"
                    strokeWidth={2}
                    name="Avg Risk Score"
                    dot={{ fill: '#ef4444', r: 4 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex items-center justify-center h-[300px] text-gray-500 dark:text-gray-400">
                <p>No feed sales data available</p>
              </div>
            )}
          </Card>

          {/* Feed Type Distribution */}
          <Card className="p-4 bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700">
            <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-4">
              Feed Type Distribution
            </h3>
            {prescriptionsData.retailerAnalytics.feedTypeDistribution && prescriptionsData.retailerAnalytics.feedTypeDistribution.length > 0 ? (
              <ResponsiveContainer width="100%" height={300}>
                <PieChart>
                  <Pie
                    data={prescriptionsData.retailerAnalytics.feedTypeDistribution}
                    cx="50%"
                    cy="50%"
                    labelLine={false}
                    label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                    outerRadius={80}
                    fill="#8884d8"
                    dataKey="value"
                  >
                    {prescriptionsData.retailerAnalytics.feedTypeDistribution.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6'][index % 5]} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex items-center justify-center h-[300px] text-gray-500 dark:text-gray-400">
                <p>No feed type data available</p>
              </div>
            )}
          </Card>

          {/* Risk Score Distribution */}
          <Card className="p-4 bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700">
            <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-4">
              Risk Score Distribution
            </h3>
            {prescriptionsData.retailerAnalytics.riskDistribution && prescriptionsData.retailerAnalytics.riskDistribution.length > 0 ? (
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={prescriptionsData.retailerAnalytics.riskDistribution}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                  <XAxis 
                    dataKey="name" 
                    stroke="#6b7280"
                    tick={{ fill: '#6b7280', fontSize: 12 }}
                  />
                  <YAxis 
                    stroke="#6b7280"
                    tick={{ fill: '#6b7280', fontSize: 12 }}
                  />
                  <Tooltip 
                    contentStyle={{ 
                      backgroundColor: '#ffffff', 
                      border: '1px solid #e5e7eb',
                      borderRadius: '8px',
                    }}
                  />
                  <Legend />
                  <Bar dataKey="value" radius={[8, 8, 0, 0]}>
                    {prescriptionsData.retailerAnalytics.riskDistribution.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.fill} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex items-center justify-center h-[300px] text-gray-500 dark:text-gray-400">
                <p>No risk distribution data available</p>
              </div>
            )}
          </Card>

          {/* AMR Impact Distribution */}
          <Card className="p-4 bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700">
            <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-4">
              AMR Impact Distribution
            </h3>
            {prescriptionsData.retailerAnalytics.amrImpactDistribution && prescriptionsData.retailerAnalytics.amrImpactDistribution.length > 0 ? (
              <ResponsiveContainer width="100%" height={300}>
                <PieChart>
                  <Pie
                    data={prescriptionsData.retailerAnalytics.amrImpactDistribution}
                    cx="50%"
                    cy="50%"
                    labelLine={false}
                    label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                    outerRadius={80}
                    fill="#8884d8"
                    dataKey="value"
                  >
                    {prescriptionsData.retailerAnalytics.amrImpactDistribution.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.fill} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex items-center justify-center h-[300px] text-gray-500 dark:text-gray-400">
                <p>No AMR impact data available</p>
              </div>
            )}
          </Card>

          {/* Feed Source Distribution */}
          <Card className="p-4 bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 lg:col-span-2">
            <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-4">
              Feed Source Distribution
            </h3>
            {prescriptionsData.retailerAnalytics.feedSourceDistribution && prescriptionsData.retailerAnalytics.feedSourceDistribution.length > 0 ? (
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={prescriptionsData.retailerAnalytics.feedSourceDistribution}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                  <XAxis 
                    dataKey="name" 
                    stroke="#6b7280"
                    tick={{ fill: '#6b7280', fontSize: 12 }}
                  />
                  <YAxis 
                    stroke="#6b7280"
                    tick={{ fill: '#6b7280', fontSize: 12 }}
                  />
                  <Tooltip 
                    contentStyle={{ 
                      backgroundColor: '#ffffff', 
                      border: '1px solid #e5e7eb',
                      borderRadius: '8px',
                    }}
                  />
                  <Legend />
                  <Bar dataKey="value" fill="#3b82f6" radius={[8, 8, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex items-center justify-center h-[300px] text-gray-500 dark:text-gray-400">
                <p>No feed source data available</p>
              </div>
            )}
          </Card>
        </div>
      </Card>

      {/* Main Content Card */}
      <Card className="p-6 bg-white dark:bg-gray-800 rounded-xl shadow-md">
        <div className="flex items-center justify-between mb-6">
          <h3 className="text-xl font-semibold dark:text-white flex items-center gap-2">
            <Stethoscope className="w-5 h-5 text-primary-green" />
            All Prescriptions
          </h3>
          <div className="flex items-center gap-4">
            <button
              onClick={handleDownloadAllPrescriptions}
              className="flex items-center gap-2 px-4 py-2 bg-primary-green hover:bg-primary-green/90 text-white rounded-lg transition-colors text-sm font-medium"
              title="Download All Prescriptions as CSV"
            >
              <Download className="w-4 h-4" />
              Download All Data (CSV)
            </button>
            <div className="flex items-center gap-2">
              <Filter className="w-5 h-5 text-gray-400" />
              <span className="text-sm text-gray-600 dark:text-gray-400">
                {prescriptionsData.pagination.total} total prescriptions
              </span>
            </div>
          </div>
        </div>

        {/* Prescriptions Table */}
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Date</TableHead>
                <TableHead>Veterinarian</TableHead>
                <TableHead>Farmer</TableHead>
                <TableHead>Animal</TableHead>
                <TableHead>Disease</TableHead>
                <TableHead>Medicines</TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {prescriptionsLoading ? (
                <TableRow>
                  <TableCell colSpan={7} className="text-center py-8">
                    <div className="flex items-center justify-center">
                      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-green"></div>
                      <span className="ml-2 text-gray-600 dark:text-gray-400">Loading prescriptions...</span>
                    </div>
                  </TableCell>
                </TableRow>
              ) : prescriptionsData.prescriptions && prescriptionsData.prescriptions.length > 0 ? (
                prescriptionsData.prescriptions.map((prescription) => (
                  <TableRow key={prescription._id}>
                    <TableCell className="text-sm">
                      {formatDate(prescription.createdAt)}
                    </TableCell>
                    <TableCell>
                      <div>
                        <p className="font-medium text-gray-900 dark:text-white">
                          {prescription.vetId?.name || 'Unknown Vet'}
                        </p>
                        <p className="text-xs text-gray-500 dark:text-gray-400">
                          {prescription.vetId?.email || 'N/A'}
                        </p>
                        {prescription.vetId?.state && (
                          <p className="text-xs text-gray-500 dark:text-gray-400">
                            {prescription.vetId?.state}
                            {prescription.vetId?.district && `, ${prescription.vetId.district}`}
                          </p>
                        )}
                      </div>
                    </TableCell>
                    <TableCell>
                      <div>
                        <p className="font-medium text-gray-900 dark:text-white">
                          {prescription.farmerId?.name || 'Unknown Farmer'}
                        </p>
                        <p className="text-xs text-gray-500 dark:text-gray-400">
                          {prescription.farmerId?.email || 'N/A'}
                        </p>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div>
                        <p className="font-medium text-gray-900 dark:text-white">
                          {prescription.animalId?.name || 'Unknown Animal'}
                        </p>
                        <p className="text-xs text-gray-500 dark:text-gray-400">
                          {prescription.animalId?.pashuAadhaarId || prescription.animalId?.tagId || 'N/A'}
                        </p>
                        <p className="text-xs text-gray-500 dark:text-gray-400">
                          {prescription.animalId?.species || 'N/A'} - {prescription.animalId?.breed || 'N/A'}
                        </p>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div>
                        <p className="font-medium text-gray-900 dark:text-white">
                          {prescription.disease || 'N/A'}
                        </p>
                        {prescription.symptoms && prescription.symptoms.length > 0 && (
                          <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                            Symptoms: {prescription.symptoms.slice(0, 2).join(', ')}
                            {prescription.symptoms.length > 2 && '...'}
                          </p>
                        )}
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="max-w-xs">
                        {prescription.medicines && prescription.medicines.length > 0 ? (
                          <div className="space-y-1">
                            {prescription.medicines.slice(0, 2).map((med, idx) => (
                              <div key={idx} className="text-sm">
                                <p className="font-medium text-gray-900 dark:text-white">
                                  {med.name}
                                </p>
                                <p className="text-xs text-gray-500 dark:text-gray-400">
                                  {med.dosage} - {med.frequency} - {med.days} days
                                </p>
                              </div>
                            ))}
                            {prescription.medicines.length > 2 && (
                              <p className="text-xs text-gray-500 dark:text-gray-400">
                                +{prescription.medicines.length - 2} more
                              </p>
                            )}
                          </div>
                        ) : (
                          <span className="text-gray-500 dark:text-gray-400">No medicines</span>
                        )}
                      </div>
                    </TableCell>
                    <TableCell>
                      <button
                        onClick={() => handleViewPrescription(prescription)}
                        className="p-2 text-primary-green hover:bg-green-50 dark:hover:bg-green-900/20 rounded-lg transition-colors"
                        title="View Details"
                      >
                        <Eye className="w-4 h-4" />
                      </button>
                    </TableCell>
                  </TableRow>
                ))
              ) : (
                <TableRow>
                  <TableCell colSpan={7} className="text-center text-gray-500 dark:text-gray-400 py-8">
                    No prescriptions found
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>

        {/* Pagination */}
        {prescriptionsData.pagination.pages > 1 && (
          <div className="flex items-center justify-between mt-6">
            <div className="text-sm text-gray-600 dark:text-gray-400">
              Showing page {prescriptionsData.pagination.page} of {prescriptionsData.pagination.pages}
            </div>
            <div className="flex gap-2">
              <button
                onClick={() => handlePrescriptionFilterChange('page', prescriptionFilters.page - 1)}
                disabled={prescriptionFilters.page === 1}
                className="px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50 dark:hover:bg-gray-600"
              >
                Previous
              </button>
              <button
                onClick={() => handlePrescriptionFilterChange('page', prescriptionFilters.page + 1)}
                disabled={prescriptionFilters.page >= prescriptionsData.pagination.pages}
                className="px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50 dark:hover:bg-gray-600"
              >
                Next
              </button>
            </div>
          </div>
        )}

        {/* Top Prescribing Veterinarians */}
        {prescriptionsData.topVets && prescriptionsData.topVets.length > 0 && (
          <div className="mt-6 pt-6 border-t border-gray-200 dark:border-gray-700">
            <h4 className="text-lg font-semibold mb-4 dark:text-white flex items-center gap-2">
              <Award className="w-5 h-5 text-accent-yellow" />
              Top Prescribing Veterinarians
            </h4>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {prescriptionsData.topVets.slice(0, 6).map((vet, index) => (
                <Card key={vet._id} className="p-4 bg-gray-50 dark:bg-gray-700/50 rounded-lg">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="font-medium text-gray-900 dark:text-white">
                        #{index + 1} {vet.vetName}
                      </p>
                      <p className="text-sm text-gray-500 dark:text-gray-400">
                        {vet.vetEmail}
                      </p>
                      <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                        {vet.state} {vet.district && `- ${vet.district}`}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-2xl font-bold text-primary-green">
                        {vet.prescriptionCount}
                      </p>
                      <p className="text-xs text-gray-500 dark:text-gray-400">Prescriptions</p>
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          </div>
        )}
      </Card>

      {/* Prescription Details Modal */}
      {showDetailsModal && selectedPrescription && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <Card className="p-6 max-w-4xl w-full max-h-[90vh] overflow-y-auto rounded-2xl bg-white dark:bg-gray-800">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-2xl font-semibold text-gray-900 dark:text-white flex items-center gap-2">
                <Stethoscope className="w-6 h-6 text-primary-green" />
                Prescription Details
              </h2>
              <button
                onClick={closeModal}
                className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 transition-colors"
              >
                <X className="w-6 h-6" />
              </button>
            </div>

            <div className="space-y-6">
              {/* Prescription Status & ID */}
              <div className="bg-gradient-to-r from-primary-green/10 to-primary-green/5 p-4 rounded-xl border border-primary-green/20">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-600 dark:text-gray-400 mb-1">Prescription ID</p>
                    <p className="font-mono text-sm font-semibold text-gray-900 dark:text-white">
                      {selectedPrescription._id}
                    </p>
                  </div>
                  <Badge
                    className={
                      selectedPrescription.status === 'DISPENSED'
                        ? 'bg-green-500 text-white text-sm px-4 py-2'
                        : 'bg-yellow-500 text-white text-sm px-4 py-2'
                    }
                  >
                    {selectedPrescription.status}
                  </Badge>
                </div>
                <div className="grid grid-cols-2 gap-4 mt-4">
                  <div>
                    <p className="text-sm text-gray-600 dark:text-gray-400 mb-1">Created At</p>
                    <p className="text-sm font-medium text-gray-900 dark:text-white">
                      {formatDate(selectedPrescription.createdAt)}
                    </p>
                  </div>
                  {selectedPrescription.dispensedAt && (
                    <div>
                      <p className="text-sm text-gray-600 dark:text-gray-400 mb-1">Dispensed At</p>
                      <p className="text-sm font-medium text-gray-900 dark:text-white">
                        {formatDate(selectedPrescription.dispensedAt)}
                      </p>
                    </div>
                  )}
                </div>
              </div>

              {/* Veterinarian Information */}
              <div className="bg-blue-50 dark:bg-blue-900/20 p-4 rounded-xl border border-blue-200 dark:border-blue-800">
                <h3 className="font-semibold text-gray-900 dark:text-white mb-3 flex items-center gap-2">
                  <User className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                  Veterinarian Information
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <p className="text-xs text-gray-600 dark:text-gray-400 mb-1">Name</p>
                    <p className="font-medium text-gray-900 dark:text-white">
                      {selectedPrescription.vetId?.name || 'Unknown'}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-600 dark:text-gray-400 mb-1 flex items-center gap-1">
                      <Mail className="w-3 h-3" />
                      Email
                    </p>
                    <p className="font-medium text-gray-900 dark:text-white">
                      {selectedPrescription.vetId?.email || 'N/A'}
                    </p>
                  </div>
                  {selectedPrescription.vetId?.phone && (
                    <div>
                      <p className="text-xs text-gray-600 dark:text-gray-400 mb-1 flex items-center gap-1">
                        <Phone className="w-3 h-3" />
                        Phone
                      </p>
                      <p className="font-medium text-gray-900 dark:text-white">
                        {selectedPrescription.vetId.phone}
                      </p>
                    </div>
                  )}
                  {(selectedPrescription.vetId?.state || selectedPrescription.vetId?.district) && (
                    <div>
                      <p className="text-xs text-gray-600 dark:text-gray-400 mb-1 flex items-center gap-1">
                        <MapPin className="w-3 h-3" />
                        Location
                      </p>
                      <p className="font-medium text-gray-900 dark:text-white">
                        {selectedPrescription.vetId?.district && `${selectedPrescription.vetId.district}, `}
                        {selectedPrescription.vetId?.state || 'N/A'}
                      </p>
                    </div>
                  )}
                </div>
              </div>

              {/* Farmer Information */}
              <div className="bg-green-50 dark:bg-green-900/20 p-4 rounded-xl border border-green-200 dark:border-green-800">
                <h3 className="font-semibold text-gray-900 dark:text-white mb-3 flex items-center gap-2">
                  <User className="w-5 h-5 text-green-600 dark:text-green-400" />
                  Farmer Information
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <p className="text-xs text-gray-600 dark:text-gray-400 mb-1">Name</p>
                    <p className="font-medium text-gray-900 dark:text-white">
                      {selectedPrescription.farmerId?.name || 'Unknown'}
                    </p>
                  </div>
                  {selectedPrescription.farmerId?.email && (
                    <div>
                      <p className="text-xs text-gray-600 dark:text-gray-400 mb-1 flex items-center gap-1">
                        <Mail className="w-3 h-3" />
                        Email
                      </p>
                      <p className="font-medium text-gray-900 dark:text-white">
                        {selectedPrescription.farmerId.email}
                      </p>
                    </div>
                  )}
                  {selectedPrescription.farmerId?.phone && (
                    <div>
                      <p className="text-xs text-gray-600 dark:text-gray-400 mb-1 flex items-center gap-1">
                        <Phone className="w-3 h-3" />
                        Phone
                      </p>
                      <p className="font-medium text-gray-900 dark:text-white">
                        {selectedPrescription.farmerId.phone}
                      </p>
                    </div>
                  )}
                </div>
              </div>

              {/* Animal Information */}
              <div className="bg-purple-50 dark:bg-purple-900/20 p-4 rounded-xl border border-purple-200 dark:border-purple-800">
                <h3 className="font-semibold text-gray-900 dark:text-white mb-3 flex items-center gap-2">
                  <FileText className="w-5 h-5 text-purple-600 dark:text-purple-400" />
                  Animal Information
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <p className="text-xs text-gray-600 dark:text-gray-400 mb-1">Name</p>
                    <p className="font-medium text-gray-900 dark:text-white">
                      {selectedPrescription.animalId?.name || 'Unknown'}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-600 dark:text-gray-400 mb-1">Pashu Aadhaar ID</p>
                    <p className="font-medium text-gray-900 dark:text-white">
                      {selectedPrescription.animalId?.pashuAadhaarId || selectedPrescription.animalId?.tagId || 'N/A'}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-600 dark:text-gray-400 mb-1">Species</p>
                    <p className="font-medium text-gray-900 dark:text-white capitalize">
                      {selectedPrescription.animalId?.species || 'N/A'}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-600 dark:text-gray-400 mb-1">Breed</p>
                    <p className="font-medium text-gray-900 dark:text-white">
                      {selectedPrescription.animalId?.breed || 'N/A'}
                    </p>
                  </div>
                </div>
              </div>

              {/* Disease & Symptoms */}
              <div className="bg-orange-50 dark:bg-orange-900/20 p-4 rounded-xl border border-orange-200 dark:border-orange-800">
                <h3 className="font-semibold text-gray-900 dark:text-white mb-3 flex items-center gap-2">
                  <AlertCircle className="w-5 h-5 text-orange-600 dark:text-orange-400" />
                  Disease & Symptoms
                </h3>
                <div className="space-y-3">
                  <div>
                    <p className="text-xs text-gray-600 dark:text-gray-400 mb-1">Disease</p>
                    <p className="font-medium text-lg text-gray-900 dark:text-white">
                      {selectedPrescription.disease || 'N/A'}
                    </p>
                  </div>
                  {selectedPrescription.symptoms && selectedPrescription.symptoms.length > 0 && (
                    <div>
                      <p className="text-xs text-gray-600 dark:text-gray-400 mb-2">Symptoms</p>
                      <div className="flex flex-wrap gap-2">
                        {selectedPrescription.symptoms.map((symptom, idx) => (
                          <Badge key={idx} className="bg-orange-200 dark:bg-orange-800 text-orange-800 dark:text-orange-200">
                            {symptom}
                          </Badge>
                        ))}
                      </div>
                    </div>
                  )}
                  {selectedPrescription.diagnosis && (
                    <div>
                      <p className="text-xs text-gray-600 dark:text-gray-400 mb-1">Diagnosis</p>
                      <p className="text-sm text-gray-900 dark:text-white">
                        {selectedPrescription.diagnosis}
                      </p>
                    </div>
                  )}
                </div>
              </div>

              {/* Medicines */}
              <div className="bg-indigo-50 dark:bg-indigo-900/20 p-4 rounded-xl border border-indigo-200 dark:border-indigo-800">
                <h3 className="font-semibold text-gray-900 dark:text-white mb-3 flex items-center gap-2">
                  <Pill className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
                  Prescribed Medicines ({selectedPrescription.medicines?.length || 0})
                </h3>
                {selectedPrescription.medicines && selectedPrescription.medicines.length > 0 ? (
                  <div className="space-y-3">
                    {selectedPrescription.medicines.map((medicine, idx) => (
                      <div key={idx} className="bg-white dark:bg-gray-700 p-4 rounded-lg border border-indigo-200 dark:border-indigo-700">
                        <div className="flex items-start justify-between mb-2">
                          <p className="font-semibold text-gray-900 dark:text-white text-lg">
                            {idx + 1}. {medicine.name}
                          </p>
                        </div>
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mt-3">
                          <div>
                            <p className="text-xs text-gray-600 dark:text-gray-400 mb-1">Dosage</p>
                            <p className="text-sm font-medium text-gray-900 dark:text-white">
                              {medicine.dosage || 'N/A'}
                            </p>
                          </div>
                          <div>
                            <p className="text-xs text-gray-600 dark:text-gray-400 mb-1">Quantity</p>
                            <p className="text-sm font-medium text-gray-900 dark:text-white">
                              {medicine.quantity || 'N/A'}
                            </p>
                          </div>
                          <div>
                            <p className="text-xs text-gray-600 dark:text-gray-400 mb-1">Frequency</p>
                            <p className="text-sm font-medium text-gray-900 dark:text-white capitalize">
                              {medicine.frequency || 'N/A'}
                            </p>
                          </div>
                          <div>
                            <p className="text-xs text-gray-600 dark:text-gray-400 mb-1">Duration</p>
                            <p className="text-sm font-medium text-gray-900 dark:text-white">
                              {medicine.days || 'N/A'} days
                            </p>
                          </div>
                        </div>
                        {medicine.notes && (
                          <div className="mt-3 pt-3 border-t border-gray-200 dark:border-gray-600">
                            <p className="text-xs text-gray-600 dark:text-gray-400 mb-1">Notes</p>
                            <p className="text-sm text-gray-900 dark:text-white">
                              {medicine.notes}
                            </p>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-gray-500 dark:text-gray-400">No medicines prescribed</p>
                )}
              </div>

              {/* Additional Notes */}
              {selectedPrescription.notes && (
                <div className="bg-gray-50 dark:bg-gray-700/50 p-4 rounded-xl border border-gray-200 dark:border-gray-600">
                  <h3 className="font-semibold text-gray-900 dark:text-white mb-2 flex items-center gap-2">
                    <FileText className="w-5 h-5 text-gray-600 dark:text-gray-400" />
                    Additional Notes
                  </h3>
                  <p className="text-sm text-gray-900 dark:text-white whitespace-pre-wrap">
                    {selectedPrescription.notes}
                  </p>
                </div>
              )}

              {/* Dispensing Information */}
              {selectedPrescription.status === 'DISPENSED' && (
                <div className="bg-green-50 dark:bg-green-900/20 p-4 rounded-xl border border-green-200 dark:border-green-800">
                  <h3 className="font-semibold text-gray-900 dark:text-white mb-3 flex items-center gap-2">
                    <CheckCircle className="w-5 h-5 text-green-600 dark:text-green-400" />
                    Dispensing Information
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {selectedPrescription.dispensedBy && (
                      <div>
                        <p className="text-xs text-gray-600 dark:text-gray-400 mb-1">Dispensed By</p>
                        <p className="font-medium text-gray-900 dark:text-white">
                          {selectedPrescription.dispensedBy?.name || 'N/A'}
                        </p>
                      </div>
                    )}
                    {selectedPrescription.dispensedAt && (
                      <div>
                        <p className="text-xs text-gray-600 dark:text-gray-400 mb-1 flex items-center gap-1">
                          <Calendar className="w-3 h-3" />
                          Dispensed At
                        </p>
                        <p className="font-medium text-gray-900 dark:text-white">
                          {formatDate(selectedPrescription.dispensedAt)}
                        </p>
                      </div>
                    )}
                    <div>
                      <p className="text-xs text-gray-600 dark:text-gray-400 mb-1">Chemist Status</p>
                      <Badge className={selectedPrescription.chemistStatus === 'DONE' ? 'bg-green-500 text-white' : 'bg-yellow-500 text-white'}>
                        {selectedPrescription.chemistStatus || 'NOT_DONE'}
                      </Badge>
                    </div>
                    <div>
                      <p className="text-xs text-gray-600 dark:text-gray-400 mb-1">Farmer Status</p>
                      <Badge className={selectedPrescription.farmerStatus === 'DONE' ? 'bg-green-500 text-white' : 'bg-yellow-500 text-white'}>
                        {selectedPrescription.farmerStatus || 'NOT_DONE'}
                      </Badge>
                    </div>
                  </div>
                </div>
              )}
            </div>

            <div className="mt-6 flex justify-end">
              <Button onClick={closeModal} className="bg-primary-green hover:bg-primary-green/90 text-white">
                Close
              </Button>
            </div>
          </Card>
        </div>
      )}
    </div>
  );
};

export default VeterinarianPrescriptionMonitoring;

