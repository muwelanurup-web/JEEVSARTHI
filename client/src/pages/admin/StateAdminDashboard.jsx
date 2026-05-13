import { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { adminAPI } from '../../services/api';
import { toast } from 'react-hot-toast';
import { Search, Calendar, Bell, TrendingUp, TrendingDown, Download } from 'lucide-react';
import {
  BarChart,
  Bar,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts';
import { Card } from '../../components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../../components/ui/table';
import DistrictHeatMap from '../../components/admin/DistrictHeatMap';

const StateAdminDashboard = () => {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [isDarkMode, setIsDarkMode] = useState(false);
  const [timeRange, setTimeRange] = useState('Last 30 Days');
  const [searchQuery, setSearchQuery] = useState('');
  const [districtAMUData, setDistrictAMUData] = useState([]);
  const [districtMRLData, setDistrictMRLData] = useState([]);
  const [heatMapDateRange, setHeatMapDateRange] = useState('Last 30 Days');

  const [dashboardData, setDashboardData] = useState({
    kpis: {
      totalFarms: 12450,
      totalAnimals: 0,
      activeTreatments: 1230,
      vetCount: 2500,
      labCount: 450,
      trends: {
        totalFarms: { value: 5.1, type: 'increase' },
        totalAnimals: { value: 0, type: 'increase' },
        activeTreatments: { value: 8.0, type: 'increase' },
        vetCount: { value: 1.5, type: 'increase' },
        labCount: { value: 0.5, type: 'increase' },
      },
    },
    charts: {
      districtAMU: [
        { district: 'Agra', usage: 60 },
        { district: 'Lucknow', usage: 80 },
        { district: 'Varanasi', usage: 40 },
        { district: 'Kanpur', usage: 95 },
        { district: 'Meerut', usage: 55 },
        { district: 'Prayagraj', usage: 70 },
      ],
      mrlTrend: [
        { day: 'Day 1', alerts: 12 },
        { day: 'Day 2', alerts: 18 },
        { day: 'Day 3', alerts: 15 },
        { day: 'Day 4', alerts: 22 },
        { day: 'Day 5', alerts: 19 },
        { day: 'Day 6', alerts: 25 },
        { day: 'Today', alerts: 21 },
      ],
      consultations: {
        total: 350,
        open: 60,
        inProgress: 30,
        closed: 10,
      },
    },
    tables: {
      recentTreatments: [
        { id: '#T8452', district: 'Agra', vet: 'Dr. Anjali', status: 'Completed', statusColor: 'primary' },
        { id: '#T8451', district: 'Lucknow', vet: 'Dr. Singh', status: 'Pending', statusColor: 'yellow' },
        { id: '#T8450', district: 'Kanpur', vet: 'Dr. Verma', status: 'In-Progress', statusColor: 'blue' },
        { id: '#T8449', district: 'Varanasi', vet: 'Dr. Gupta', status: 'Completed', statusColor: 'primary' },
        { id: '#T8448', district: 'Meerut', vet: 'Dr. Patel', status: 'Failed', statusColor: 'red' },
      ],
      districtLeaderboard: [
        { rank: 1, district: 'Kanpur', healthScore: 98.2, scoreColor: 'primary' },
        { rank: 2, district: 'Lucknow', healthScore: 97.5, scoreColor: 'primary' },
        { rank: 3, district: 'Prayagraj', healthScore: 96.8, scoreColor: 'primary' },
        { rank: 4, district: 'Varanasi', healthScore: 94.1, scoreColor: 'yellow' },
        { rank: 5, district: 'Ghaziabad', healthScore: 92.3, scoreColor: 'yellow' },
      ],
    },
  });

  useEffect(() => {
    loadDashboard();
    loadDistrictHeatMapData();
    
    // Check if dark mode is active
    const checkDarkMode = () => {
      setIsDarkMode(document.documentElement.classList.contains('dark'));
    };
    
    checkDarkMode();
    
    // Watch for dark mode changes
    const observer = new MutationObserver(checkDarkMode);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['class'],
    });
    
    return () => observer.disconnect();
  }, [timeRange, heatMapDateRange]); // Reload when timeRange or heatMapDateRange changes

  const loadDashboard = async () => {
    setLoading(true);
    try {
      console.log('Loading State Admin Dashboard with dateRange:', timeRange);
      const response = await adminAPI.getStateAdminDashboard(timeRange);
      console.log('Dashboard API Response:', response.data);
      
      if (response.data.success && response.data.data) {
        const data = response.data.data;
        
        // Process and set dashboard data with proper defaults
        setDashboardData({
          kpis: {
            totalFarms: data.kpis?.totalFarms || 0,
            totalAnimals: data.kpis?.totalAnimals || 0,
            activeTreatments: data.kpis?.activeTreatments || 0,
            vetCount: data.kpis?.vetCount || 0,
            labCount: data.kpis?.labCount || 0,
            trends: {
              totalFarms: data.kpis?.trends?.totalFarms || { value: 0, type: 'increase' },
              totalAnimals: data.kpis?.trends?.totalAnimals || { value: 0, type: 'increase' },
              activeTreatments: data.kpis?.trends?.activeTreatments || { value: 0, type: 'increase' },
              vetCount: data.kpis?.trends?.vetCount || { value: 0, type: 'increase' },
              labCount: data.kpis?.trends?.labCount || { value: 0, type: 'increase' },
            },
          },
          charts: {
            districtAMU: (data.charts?.districtAMU || []).map(item => ({
              district: item.district || 'Unknown',
              usage: item.usage || 0, // This is already in mg (dosage * days)
            })),
            mrlTrend: (data.charts?.mrlTrend || []).map(item => ({
              day: item.day || 'Unknown',
              alerts: item.alerts || 0,
            })),
            consultations: {
              total: data.charts?.consultations?.total || 0,
              open: data.charts?.consultations?.open || 0,
              inProgress: data.charts?.consultations?.inProgress || 0,
              closed: data.charts?.consultations?.closed || 0,
            },
          },
          tables: {
            recentTreatments: (data.tables?.recentTreatments || []).map(treatment => ({
              id: treatment.id || 'N/A',
              district: treatment.district || 'Unknown',
              vet: treatment.vet || 'N/A',
              status: treatment.status || 'Unknown',
              statusColor: treatment.statusColor || 'primary',
            })),
            districtLeaderboard: (data.tables?.districtLeaderboard || []).map(district => ({
              rank: district.rank || 0,
              district: district.district || 'Unknown',
              healthScore: district.healthScore || 0,
              scoreColor: district.scoreColor || 'primary',
            })),
          },
        });
        
        console.log('Dashboard data set successfully');
      } else {
        console.error('API returned success:false', response.data);
        toast.error(response.data?.message || 'Failed to load dashboard data');
      }
    } catch (error) {
      console.error('Error loading dashboard:', error);
      console.error('Error details:', error.response?.data);
      
      const errorMessage = error.response?.data?.message || error.message || 'Failed to load dashboard data';
      toast.error(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  const loadDistrictHeatMapData = async () => {
    try {
      console.log('Loading district heat map data for range:', heatMapDateRange);
      
      // Load AMU data
      const amuResponse = await adminAPI.getStateDistrictWiseAMU(heatMapDateRange);
      if (amuResponse.data.success) {
        const districts = amuResponse.data.data.districts || [];
        console.log('District AMU data loaded:', districts.length);
        
        // Ensure data is properly formatted for DistrictHeatMap component
        const formattedAMUData = districts.map(item => ({
          district: item.district || 'Unknown',
          totalCount: item.totalCount || item.prescriptionCount || 0,
          usageScore: item.usageScore || item.totalDosage || 0,
          usagePercentage: item.usagePercentage || 0,
          prescriptionCount: item.prescriptionCount || 0,
          treatmentCount: item.treatmentCount || 0,
          totalDosageMg: item.totalDosage || item.totalDosageMg || 0,
        }));
        
        setDistrictAMUData(formattedAMUData);
      } else {
        console.error('AMU API returned success:false', amuResponse.data);
        setDistrictAMUData([]);
      }

      // Load MRL data
      const mrlResponse = await adminAPI.getStateDistrictWiseMRL(heatMapDateRange);
      if (mrlResponse.data.success) {
        const districts = mrlResponse.data.data.districts || [];
        console.log('District MRL data loaded:', districts.length);
        
        // Ensure data is properly formatted for DistrictHeatMap component
        const formattedMRLData = districts.map(item => ({
          district: item.district || 'Unknown',
          violations: item.violations || item.failedTests || 0,
          violationRate: item.violationRate || 0,
          violationPercentage: item.violationRate || 0,
          totalTests: item.totalTests || 0,
          passedTests: item.passedTests || 0,
          failedTests: item.failedTests || 0,
          complianceRate: item.complianceRate || 100,
        }));
        
        setDistrictMRLData(formattedMRLData);
      } else {
        console.error('MRL API returned success:false', mrlResponse.data);
        setDistrictMRLData([]);
      }
    } catch (error) {
      console.error('Error loading district heat map data:', error);
      console.error('Error details:', error.response?.data);
      // Set empty arrays on error
      setDistrictAMUData([]);
      setDistrictMRLData([]);
    }
  };

  const getStatusBadgeClass = (statusColor) => {
    const classes = {
      primary: 'bg-[#2E7D32]/10 text-[#2E7D32] dark:bg-[#2E7D32]/20 dark:text-[#2E7D32]',
      yellow: 'bg-[#FFC107]/10 text-[#FFC107] dark:bg-[#FFC107]/20 dark:text-[#FFC107]',
      blue: 'bg-[#1976D2]/10 text-[#1976D2] dark:bg-[#1976D2]/20 dark:text-[#1976D2]',
      red: 'bg-[#D32F2F]/10 text-[#D32F2F] dark:bg-[#D32F2F]/20 dark:text-[#D32F2F]',
    };
    return classes[statusColor] || classes.primary;
  };

  const getScoreColor = (scoreColor) => {
    const classes = {
      primary: 'text-[#2E7D32] dark:text-[#2E7D32]',
      yellow: 'text-[#FFC107] dark:text-[#FFC107]',
    };
    return classes[scoreColor] || classes.primary;
  };

  // Function to download dashboard report as CSV
  const handleDownloadReport = () => {
    try {
      const csvData = [];
      const timestamp = new Date().toISOString().split('T')[0];
      
      // 1. Header Section
      csvData.push('=== STATE ADMIN DASHBOARD REPORT ===');
      csvData.push(`State: ${user?.state || 'N/A'}`);
      csvData.push(`Generated on: ${new Date().toLocaleString()}`);
      csvData.push(`Date Range: ${timeRange}`);
      csvData.push('');
      
      // 2. Key Performance Indicators (KPIs)
      csvData.push('--- KEY PERFORMANCE INDICATORS (KPIs) ---');
      csvData.push('Metric,Value,Trend');
      csvData.push(`Total Farms,${dashboardData.kpis.totalFarms.toLocaleString()},${dashboardData.kpis.trends.totalFarms.type === 'increase' ? '+' : '-'}${parseFloat(dashboardData.kpis.trends.totalFarms.value).toFixed(1)}%`);
      csvData.push(`Total Animals,${dashboardData.kpis.totalAnimals?.toLocaleString() || 0},${dashboardData.kpis.trends.totalAnimals?.type === 'increase' ? '+' : '-'}${parseFloat(dashboardData.kpis.trends.totalAnimals?.value || 0).toFixed(1)}%`);
      csvData.push(`Vet Count,${dashboardData.kpis.vetCount.toLocaleString()},${dashboardData.kpis.trends.vetCount.type === 'increase' ? '+' : '-'}${parseFloat(dashboardData.kpis.trends.vetCount.value).toFixed(1)}%`);
      csvData.push(`Lab Count,${dashboardData.kpis.labCount},${dashboardData.kpis.trends.labCount.type === 'increase' ? '+' : '-'}${parseFloat(dashboardData.kpis.trends.labCount.value).toFixed(1)}%`);
      csvData.push('');
      
      // 3. District-wise AMU Usage
      if (dashboardData.charts.districtAMU && dashboardData.charts.districtAMU.length > 0) {
        csvData.push('--- DISTRICT-WISE AMU USAGE ---');
        csvData.push('District,Total Dosage (mg)');
        dashboardData.charts.districtAMU.forEach(item => {
          csvData.push(`${item.district || 'N/A'},${item.usage || 0}`);
        });
        csvData.push('');
      }
      
      // 4. MRL Alerts Trend
      if (dashboardData.charts.mrlTrend && dashboardData.charts.mrlTrend.length > 0) {
        csvData.push('--- 7-DAY MRL ALERTS TREND ---');
        csvData.push('Day,Alerts');
        dashboardData.charts.mrlTrend.forEach(item => {
          csvData.push(`${item.day || 'N/A'},${item.alerts || 0}`);
        });
        csvData.push('');
      }
      
      // 5. District-wise AMU Heat Map Data
      if (districtAMUData && districtAMUData.length > 0) {
        csvData.push(`--- DISTRICT-WISE AMU HEAT MAP DATA (${heatMapDateRange}) ---`);
        csvData.push('District,Total Usage,Prescription Count,Treatment Count,Usage Percentage');
        districtAMUData.forEach(item => {
          csvData.push(`${item.district || 'N/A'},${item.totalCount || item.usageScore || 0},${item.prescriptionCount || 0},${item.treatmentCount || 0},${item.usagePercentage || 0}%`);
        });
        csvData.push('');
      }
      
      // 6. District-wise MRL Heat Map Data
      if (districtMRLData && districtMRLData.length > 0) {
        csvData.push(`--- DISTRICT-WISE MRL COMPLIANCE DATA (${heatMapDateRange}) ---`);
        csvData.push('District,Total Tests,Passed Tests,Failed Tests,Compliance Rate (%),Violation Rate (%)');
        districtMRLData.forEach(item => {
          csvData.push(`${item.district || 'N/A'},${item.totalTests || 0},${item.passedTests || 0},${item.failedTests || 0},${item.complianceRate?.toFixed(1) || 100}%,${item.violationRate?.toFixed(1) || 0}%`);
        });
        csvData.push('');
      }
      
      // 7. Recent Treatments
      if (dashboardData.tables.recentTreatments && dashboardData.tables.recentTreatments.length > 0) {
        csvData.push('--- RECENT TREATMENTS ---');
        csvData.push('ID,District,Vet,Status');
        dashboardData.tables.recentTreatments.forEach(treatment => {
          csvData.push(`${treatment.id || 'N/A'},${treatment.district || 'N/A'},${treatment.vet || 'N/A'},${treatment.status || 'N/A'}`);
        });
        csvData.push('');
      }
      
      // 8. District Leaderboard
      if (dashboardData.tables.districtLeaderboard && dashboardData.tables.districtLeaderboard.length > 0) {
        csvData.push('--- DISTRICT LEADERBOARD ---');
        csvData.push('Rank,District,Health Score (%)');
        dashboardData.tables.districtLeaderboard.forEach(district => {
          csvData.push(`${district.rank || 0},${district.district || 'N/A'},${district.healthScore || 0}%`);
        });
        csvData.push('');
      }
      
      // Convert to CSV string
      const csvContent = csvData.join('\n');
      
      // Create blob and download
      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
      const link = document.createElement('a');
      const url = URL.createObjectURL(blob);
      link.setAttribute('href', url);
      link.setAttribute('download', `state-admin-dashboard-report-${user?.state || 'state'}-${timestamp}.csv`);
      link.style.visibility = 'hidden';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      
      toast.success('Dashboard report downloaded successfully!');
    } catch (error) {
      console.error('Error downloading report:', error);
      toast.error('Failed to download dashboard report');
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-[#F9FAFB] dark:bg-[#141e15]">
        <div className="text-lg text-slate-900 dark:text-slate-200">Loading...</div>
      </div>
    );
  }


  return (
    <div className="min-h-screen bg-[#F9FAFB] dark:bg-[#141e15] text-slate-800 dark:text-slate-200">
      <main className="flex-1 p-8 overflow-y-auto">
        <div className="max-w-7xl mx-auto">
          {/* Header */}
          <header className="flex flex-wrap justify-between items-center gap-4 mb-8">
            <div className="flex flex-col gap-1">
              <h1 className="text-slate-900 dark:text-white text-3xl font-bold font-['Poppins']">
                State Admin Dashboard
                {user?.state && (
                  <span className="text-xl font-normal text-slate-600 dark:text-slate-400 ml-2">
                    - {user.state}
                  </span>
                )}
              </h1>
              <p className="text-slate-500 dark:text-slate-400 text-base font-normal leading-normal">
                Overview of livestock health metrics and activities across the state.
              </p>
            </div>
            <div className="flex items-center gap-4">
              {/* Search Bar */}
              <label className="flex flex-col min-w-72 h-11">
                <div className="flex w-full flex-1 items-stretch rounded-lg h-full">
                  <div className="text-slate-500 dark:text-slate-400 flex bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 items-center justify-center pl-3.5 rounded-l-lg border-r-0">
                    <Search className="w-5 h-5" />
                  </div>
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="flex w-full min-w-0 flex-1 resize-none overflow-hidden rounded-lg text-slate-900 dark:text-white focus:outline-0 focus:ring-2 focus:ring-[#2E7D32]/50 border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 h-full placeholder:text-slate-400 dark:placeholder:text-slate-500 px-4 rounded-l-none border-l-0 pl-2 text-sm"
                    placeholder="Search..."
                  />
                </div>
              </label>

              {/* Time Range Selector */}
              <div className="relative">
                <select
                  value={timeRange}
                  onChange={(e) => setTimeRange(e.target.value)}
                  className="flex items-center justify-center rounded-lg h-11 px-4 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 text-sm font-medium gap-2 appearance-none cursor-pointer pr-10 focus:outline-none focus:ring-2 focus:ring-[#2E7D32]/50"
                >
                  <option value="Last 7 Days">Last 7 Days</option>
                  <option value="Last 30 Days">Last 30 Days</option>
                  <option value="Last 90 Days">Last 90 Days</option>
                  <option value="Last 6 Months">Last 6 Months</option>
                  <option value="Last Year">Last Year</option>
                </select>
                <div className="absolute inset-y-0 right-0 flex items-center pr-3 pointer-events-none">
                  <Calendar className="w-5 h-5 text-slate-500 dark:text-slate-400" />
                </div>
              </div>

              {/* Notification Bell */}
              <button className="relative flex items-center justify-center rounded-lg size-11 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400">
                <Bell className="w-6 h-6" />
                <span className="absolute top-1.5 right-1.5 h-2.5 w-2.5 rounded-full bg-[#D32F2F] border-2 border-white dark:border-slate-800"></span>
              </button>

              {/* Download Report Button */}
              <button
                onClick={handleDownloadReport}
                className="flex items-center gap-2 px-4 py-2 bg-[#2E7D32] hover:bg-[#2E7D32]/90 text-white rounded-lg transition-colors font-medium shadow-md h-11"
                title="Download Dashboard Report as CSV"
              >
                <Download className="w-5 h-5" />
                <span className="hidden sm:inline">Download Report</span>
              </button>
            </div>
          </header>

          {/* Stats Grid - 4 KPI Cards */}
          <div className="grid grid-cols-2 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
            {/* Total Farms */}
            <Card className="flex flex-col gap-2 rounded-xl p-5 bg-white dark:bg-slate-900 shadow-[0_4px_6px_-1px_rgba(0,0,0,0.05),0_2px_4px_-2px_rgba(0,0,0,0.05)] border border-slate-200 dark:border-slate-800">
              <p className="text-slate-600 dark:text-slate-400 text-sm font-medium leading-normal">Total Farms</p>
              <p className="text-slate-900 dark:text-white tracking-tight text-3xl font-bold">
                {dashboardData.kpis.totalFarms.toLocaleString()}
              </p>
              <p className={`text-sm font-medium leading-normal flex items-center gap-1 ${
                dashboardData.kpis.trends.totalFarms.type === 'increase' ? 'text-[#2E7D32]' : 'text-[#D32F2F]'
              }`}>
                {dashboardData.kpis.trends.totalFarms.type === 'increase' ? (
                  <TrendingUp className="w-4 h-4" />
                ) : (
                  <TrendingDown className="w-4 h-4" />
                )}
                {dashboardData.kpis.trends.totalFarms.type === 'increase' ? '+' : '-'}{parseFloat(dashboardData.kpis.trends.totalFarms.value).toFixed(1)}%
              </p>
            </Card>

            {/* Total Animals */}
            <Card className="flex flex-col gap-2 rounded-xl p-5 bg-white dark:bg-slate-900 shadow-[0_4px_6px_-1px_rgba(0,0,0,0.05),0_2px_4px_-2px_rgba(0,0,0,0.05)] border border-slate-200 dark:border-slate-800">
              <p className="text-slate-600 dark:text-slate-400 text-sm font-medium leading-normal">Total Animals</p>
              <p className="text-slate-900 dark:text-white tracking-tight text-3xl font-bold">
                {dashboardData.kpis.totalAnimals?.toLocaleString() || 0}
              </p>
              <p className={`text-sm font-medium leading-normal flex items-center gap-1 ${
                dashboardData.kpis.trends.totalAnimals?.type === 'increase' ? 'text-[#2E7D32]' : 'text-[#D32F2F]'
              }`}>
                {dashboardData.kpis.trends.totalAnimals?.type === 'increase' ? (
                  <TrendingUp className="w-4 h-4" />
                ) : (
                  <TrendingDown className="w-4 h-4" />
                )}
                {dashboardData.kpis.trends.totalAnimals?.type === 'increase' ? '+' : '-'}{parseFloat(dashboardData.kpis.trends.totalAnimals?.value || 0).toFixed(1)}%
              </p>
            </Card>

            {/* Vet Count */}
            <Card className="flex flex-col gap-2 rounded-xl p-5 bg-white dark:bg-slate-900 shadow-[0_4px_6px_-1px_rgba(0,0,0,0.05),0_2px_4px_-2px_rgba(0,0,0,0.05)] border border-slate-200 dark:border-slate-800">
              <p className="text-slate-600 dark:text-slate-400 text-sm font-medium leading-normal">Vet Count</p>
              <p className="text-slate-900 dark:text-white tracking-tight text-3xl font-bold">
                {dashboardData.kpis.vetCount.toLocaleString()}
              </p>
              <p className={`text-sm font-medium leading-normal flex items-center gap-1 ${
                dashboardData.kpis.trends.vetCount.type === 'increase' ? 'text-[#2E7D32]' : 'text-[#D32F2F]'
              }`}>
                {dashboardData.kpis.trends.vetCount.type === 'increase' ? (
                  <TrendingUp className="w-4 h-4" />
                ) : (
                  <TrendingDown className="w-4 h-4" />
                )}
                {dashboardData.kpis.trends.vetCount.type === 'increase' ? '+' : '-'}{parseFloat(dashboardData.kpis.trends.vetCount.value).toFixed(1)}%
              </p>
            </Card>

            {/* Lab Count */}
            <Card className="flex flex-col gap-2 rounded-xl p-5 bg-white dark:bg-slate-900 shadow-[0_4px_6px_-1px_rgba(0,0,0,0.05),0_2px_4px_-2px_rgba(0,0,0,0.05)] border border-slate-200 dark:border-slate-800">
              <p className="text-slate-600 dark:text-slate-400 text-sm font-medium leading-normal">Lab Count</p>
              <p className="text-slate-900 dark:text-white tracking-tight text-3xl font-bold">
                {dashboardData.kpis.labCount}
              </p>
              <p className={`text-sm font-medium leading-normal flex items-center gap-1 ${
                dashboardData.kpis.trends.labCount.type === 'increase' ? 'text-[#2E7D32]' : 'text-[#D32F2F]'
              }`}>
                {dashboardData.kpis.trends.labCount.type === 'increase' ? (
                  <TrendingUp className="w-4 h-4" />
                ) : (
                  <TrendingDown className="w-4 h-4" />
                )}
                {dashboardData.kpis.trends.labCount.type === 'increase' ? '+' : '-'}{parseFloat(dashboardData.kpis.trends.labCount.value).toFixed(1)}%
              </p>
            </Card>
          </div>

          {/* Charts Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
            {/* District-wise AMU Usage */}
            <Card className="flex flex-col gap-4 rounded-xl border border-slate-200 dark:border-slate-800 p-6 bg-white dark:bg-slate-900 shadow-[0_4px_6px_-1px_rgba(0,0,0,0.05),0_2px_4px_-2px_rgba(0,0,0,0.05)]">
              <p className="text-slate-800 dark:text-slate-200 text-base font-semibold leading-normal">
                District-wise AMU Usage
              </p>
              <div className="min-h-[220px]">
                {dashboardData.charts.districtAMU && dashboardData.charts.districtAMU.length > 0 ? (
                  <ResponsiveContainer width="100%" height={220}>
                    <BarChart data={dashboardData.charts.districtAMU}>
                      <CartesianGrid 
                        strokeDasharray="3 3" 
                        stroke={isDarkMode ? '#374151' : '#e5e7eb'}
                      />
                      <XAxis 
                        dataKey="district" 
                        stroke={isDarkMode ? '#9ca3af' : '#6b7280'}
                        tick={{ fill: isDarkMode ? '#9ca3af' : '#6b7280', fontSize: 12 }}
                        angle={-45}
                        textAnchor="end"
                        height={80}
                      />
                      <YAxis 
                        stroke={isDarkMode ? '#9ca3af' : '#6b7280'}
                        tick={{ fill: isDarkMode ? '#9ca3af' : '#6b7280', fontSize: 12 }}
                        label={{ value: 'Total Dosage (mg)', angle: -90, position: 'insideLeft', style: { textAnchor: 'middle', fontSize: '12px' } }}
                      />
                      <Tooltip 
                        contentStyle={{ 
                          backgroundColor: isDarkMode ? '#1f2937' : '#ffffff', 
                          border: isDarkMode ? '1px solid #374151' : '1px solid #e5e7eb',
                          borderRadius: '8px',
                          color: isDarkMode ? '#f3f4f6' : '#111827',
                        }}
                        formatter={(value) => [`${value.toLocaleString()} mg`, 'AMU Usage']}
                      />
                      <Bar 
                        dataKey="usage" 
                        fill="#2E7D32"
                        radius={[4, 4, 0, 0]}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="flex items-center justify-center h-[220px] text-gray-500 dark:text-gray-400">
                    <div className="text-center">
                      <p className="text-sm">No district AMU data available</p>
                      <p className="text-xs mt-1">Data will appear once prescriptions are recorded</p>
                    </div>
                  </div>
                )}
              </div>
            </Card>

            {/* 7-Day MRL Alerts Trend */}
            <Card className="flex flex-col gap-4 rounded-xl border border-slate-200 dark:border-slate-800 p-6 bg-white dark:bg-slate-900 shadow-[0_4px_6px_-1px_rgba(0,0,0,0.05),0_2px_4px_-2px_rgba(0,0,0,0.05)]">
              <p className="text-slate-800 dark:text-slate-200 text-base font-semibold leading-normal">
                7-Day MRL Alerts Trend
              </p>
              <div className="flex-1 flex flex-col justify-end min-h-[220px]">
                {dashboardData.charts.mrlTrend && dashboardData.charts.mrlTrend.length > 0 ? (
                  <ResponsiveContainer width="100%" height={220}>
                    <AreaChart data={dashboardData.charts.mrlTrend}>
                      <defs>
                        <linearGradient id="colorAlerts" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#D32F2F" stopOpacity={0.2} />
                          <stop offset="95%" stopColor="#D32F2F" stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid 
                        strokeDasharray="3 3" 
                        stroke={isDarkMode ? '#374151' : '#e5e7eb'}
                      />
                      <XAxis 
                        dataKey="day" 
                        stroke={isDarkMode ? '#9ca3af' : '#6b7280'}
                        tick={{ fill: isDarkMode ? '#9ca3af' : '#6b7280', fontSize: 12 }}
                      />
                      <YAxis 
                        stroke={isDarkMode ? '#9ca3af' : '#6b7280'}
                        tick={{ fill: isDarkMode ? '#9ca3af' : '#6b7280', fontSize: 12 }}
                      />
                      <Tooltip 
                        contentStyle={{ 
                          backgroundColor: isDarkMode ? '#1f2937' : '#ffffff', 
                          border: isDarkMode ? '1px solid #374151' : '1px solid #e5e7eb',
                          borderRadius: '8px',
                          color: isDarkMode ? '#f3f4f6' : '#111827',
                        }}
                        formatter={(value) => [`${value} alerts`, 'MRL Violations']}
                      />
                      <Area
                        type="monotone"
                        dataKey="alerts"
                        stroke="#D32F2F"
                        strokeWidth={3}
                        fill="url(#colorAlerts)"
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="flex items-center justify-center h-[220px] text-gray-500 dark:text-gray-400">
                    <div className="text-center">
                      <p className="text-sm">No MRL alert data available</p>
                      <p className="text-xs mt-1">Data will appear once violations are recorded</p>
                    </div>
                  </div>
                )}
              </div>
            </Card>
          </div>

          {/* Tables Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Recent Treatments Table */}
            <Card className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-[0_4px_6px_-1px_rgba(0,0,0,0.05),0_2px_4px_-2px_rgba(0,0,0,0.05)] overflow-hidden">
              <div className="p-6">
                <h3 className="text-slate-800 dark:text-slate-200 text-base font-semibold">Recent Treatments</h3>
              </div>
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow className="bg-slate-50 dark:bg-slate-800">
                      <TableHead className="text-xs text-slate-500 dark:text-slate-400 uppercase px-6 py-3">ID</TableHead>
                      <TableHead className="text-xs text-slate-500 dark:text-slate-400 uppercase px-6 py-3">District</TableHead>
                      <TableHead className="text-xs text-slate-500 dark:text-slate-400 uppercase px-6 py-3">Vet</TableHead>
                      <TableHead className="text-xs text-slate-500 dark:text-slate-400 uppercase px-6 py-3">Status</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {dashboardData.tables.recentTreatments && dashboardData.tables.recentTreatments.length > 0 ? (
                      dashboardData.tables.recentTreatments.map((treatment, index) => (
                        <TableRow 
                          key={index} 
                          className="border-b dark:border-slate-800"
                        >
                          <TableCell className="px-6 py-4 font-medium text-slate-900 dark:text-white">
                            {treatment.id}
                          </TableCell>
                          <TableCell className="px-6 py-4 text-slate-900 dark:text-white">
                            {treatment.district}
                          </TableCell>
                          <TableCell className="px-6 py-4 text-slate-900 dark:text-white">
                            {treatment.vet}
                          </TableCell>
                          <TableCell className="px-6 py-4">
                            <span className={`text-xs font-medium px-2.5 py-0.5 rounded-full ${getStatusBadgeClass(treatment.statusColor)}`}>
                              {treatment.status}
                            </span>
                          </TableCell>
                        </TableRow>
                      ))
                    ) : (
                      <TableRow>
                        <TableCell colSpan={4} className="px-6 py-8 text-center text-slate-500 dark:text-slate-400">
                          No recent treatments found
                        </TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              </div>
            </Card>

            {/* District Leaderboard Table */}
            <Card className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-[0_4px_6px_-1px_rgba(0,0,0,0.05),0_2px_4px_-2px_rgba(0,0,0,0.05)] overflow-hidden">
              <div className="p-6">
                <h3 className="text-slate-800 dark:text-slate-200 text-base font-semibold">District Leaderboard</h3>
              </div>
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow className="bg-slate-50 dark:bg-slate-800">
                      <TableHead className="text-xs text-slate-500 dark:text-slate-400 uppercase px-6 py-3">Rank</TableHead>
                      <TableHead className="text-xs text-slate-500 dark:text-slate-400 uppercase px-6 py-3">District</TableHead>
                      <TableHead className="text-xs text-slate-500 dark:text-slate-400 uppercase px-6 py-3">Health Score</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {dashboardData.tables.districtLeaderboard && dashboardData.tables.districtLeaderboard.length > 0 ? (
                      dashboardData.tables.districtLeaderboard.map((district, index) => (
                        <TableRow 
                          key={index} 
                          className={index === dashboardData.tables.districtLeaderboard.length - 1 ? '' : 'border-b dark:border-slate-800'}
                        >
                          <TableCell className="px-6 py-4 font-medium text-slate-900 dark:text-white">
                            {district.rank}
                          </TableCell>
                          <TableCell className="px-6 py-4 text-slate-900 dark:text-white">
                            {district.district}
                          </TableCell>
                          <TableCell className={`px-6 py-4 font-semibold ${getScoreColor(district.scoreColor)}`}>
                            {district.healthScore}%
                          </TableCell>
                        </TableRow>
                      ))
                    ) : (
                      <TableRow>
                        <TableCell colSpan={3} className="px-6 py-8 text-center text-slate-500 dark:text-slate-400">
                          No district data available
                        </TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              </div>
            </Card>
          </div>

          {/* District Heat Maps Section */}
          <div className="grid grid-cols-1 gap-6 mb-8">
            {/* AMU Heat Map */}
            <Card className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-[0_4px_6px_-1px_rgba(0,0,0,0.05),0_2px_4px_-2px_rgba(0,0,0,0.05)] overflow-hidden">
              <div className="p-6">
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <h3 className="text-slate-800 dark:text-slate-200 text-base font-semibold">
                      District-wise AMU Usage Heat Map
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                      Visual representation of AMU usage intensity across districts in {user?.state || 'your state'}
                    </p>
                  </div>
                  <select
                    value={heatMapDateRange}
                    onChange={(e) => setHeatMapDateRange(e.target.value)}
                    className="px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 text-sm focus:outline-none focus:ring-2 focus:ring-primary-green"
                  >
                    <option value="Daily">Daily</option>
                    <option value="Last 7 Days">Last 7 Days</option>
                    <option value="Last 30 Days">Last 30 Days</option>
                    <option value="Last 90 Days">Last 90 Days</option>
                    <option value="Last Year">Last Year</option>
                  </select>
                </div>
                {districtAMUData && districtAMUData.length > 0 ? (
                  <DistrictHeatMap
                    districtData={districtAMUData}
                    type="amu"
                    dateRange={heatMapDateRange}
                    stateName={user?.state || ''}
                  />
                ) : (
                  <div className="flex items-center justify-center h-[400px] text-gray-500 dark:text-gray-400 border border-gray-200 dark:border-gray-700 rounded-lg">
                    <div className="text-center">
                      <p className="text-lg font-semibold">No District AMU Data Available</p>
                      <p className="text-sm mt-2">
                        District-wise AMU usage data will appear here once prescriptions are recorded for {heatMapDateRange}
                      </p>
                    </div>
                  </div>
                )}
              </div>
            </Card>

            {/* MRL Heat Map */}
            <Card className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-[0_4px_6px_-1px_rgba(0,0,0,0.05),0_2px_4px_-2px_rgba(0,0,0,0.05)] overflow-hidden">
              <div className="p-6">
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <h3 className="text-slate-800 dark:text-slate-200 text-base font-semibold">
                      District-wise MRL Compliance Heat Map
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                      Visual representation of MRL compliance and violation rates across districts in {user?.state || 'your state'}
                    </p>
                  </div>
                  <select
                    value={heatMapDateRange}
                    onChange={(e) => setHeatMapDateRange(e.target.value)}
                    className="px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 text-sm focus:outline-none focus:ring-2 focus:ring-primary-green"
                  >
                    <option value="Daily">Daily</option>
                    <option value="Last 7 Days">Last 7 Days</option>
                    <option value="Last 30 Days">Last 30 Days</option>
                    <option value="Last 90 Days">Last 90 Days</option>
                    <option value="Last Year">Last Year</option>
                  </select>
                </div>
                {districtMRLData && districtMRLData.length > 0 ? (
                  <DistrictHeatMap
                    districtData={districtMRLData}
                    type="mrl"
                    dateRange={heatMapDateRange}
                    stateName={user?.state || ''}
                  />
                ) : (
                  <div className="flex items-center justify-center h-[400px] text-gray-500 dark:text-gray-400 border border-gray-200 dark:border-gray-700 rounded-lg">
                    <div className="text-center">
                      <p className="text-lg font-semibold">No District MRL Data Available</p>
                      <p className="text-sm mt-2">
                        District-wise MRL compliance data will appear here once lab tests are conducted for {heatMapDateRange}
                      </p>
                    </div>
                  </div>
                )}
              </div>
            </Card>
          </div>
        </div>
      </main>
    </div>
  );
};

export default StateAdminDashboard;
