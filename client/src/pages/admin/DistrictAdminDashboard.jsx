import { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { adminAPI } from '../../services/api';
import { toast } from 'react-hot-toast';
import { Bell, TrendingUp, TrendingDown, Eye, ChevronLeft, ChevronRight } from 'lucide-react';
import {
  LineChart,
  Line,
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

const DistrictAdminDashboard = () => {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [isDarkMode, setIsDarkMode] = useState(false);
  const [activeTab, setActiveTab] = useState('treatments');
  const [timeRange, setTimeRange] = useState('Last 30 Days');
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 4;

  const [dashboardData, setDashboardData] = useState({
    kpis: {
      totalFarms: 1204,
      totalAnimals: 15789,
      activeConsultations: 87,
      highRiskFarms: 23,
    },
    charts: {
      amrRiskScore: [
        { week: 'WEEK 1', score: 72 },
        { week: 'WEEK 2', score: 75 },
        { week: 'WEEK 3', score: 73 },
        { week: 'WEEK 4', score: 76 },
      ],
      trend: { value: 1.5, type: 'increase' },
    },
    tables: {
      recentTreatments: [
        { id: '#A-5821', farmName: 'Green Valley Farms', treatmentDate: '2023-10-25', drug: 'Amoxicillin', status: 'Completed', statusColor: 'green' },
        { id: '#C-9012', farmName: 'Sunrise Dairy', treatmentDate: '2023-10-24', drug: 'Tetracycline', status: 'In Progress', statusColor: 'yellow' },
        { id: '#B-4338', farmName: 'Oakwood Ranch', treatmentDate: '2023-10-22', drug: 'Penicillin G', status: 'Completed', statusColor: 'green' },
        { id: '#D-7854', farmName: 'Riverbend Livestock', treatmentDate: '2023-10-21', drug: 'Ivermectin', status: 'Completed', statusColor: 'green' },
        { id: '#E-1234', farmName: 'Meadow View Farm', treatmentDate: '2023-10-20', drug: 'Oxytetracycline', status: 'Completed', statusColor: 'green' },
        { id: '#F-5678', farmName: 'Hilltop Ranch', treatmentDate: '2023-10-19', drug: 'Streptomycin', status: 'Pending', statusColor: 'yellow' },
        { id: '#G-9012', farmName: 'Valley Farm', treatmentDate: '2023-10-18', drug: 'Chloramphenicol', status: 'Completed', statusColor: 'green' },
        { id: '#H-3456', farmName: 'Prairie Farm', treatmentDate: '2023-10-17', drug: 'Neomycin', status: 'Failed', statusColor: 'red' },
      ],
      violations: [
        { id: '#V-001', farmName: 'Sunrise Dairy', violationDate: '2023-10-24', type: 'MRL Violation', severity: 'High', statusColor: 'red' },
        { id: '#V-002', farmName: 'Hilltop Ranch', violationDate: '2023-10-22', type: 'Overdose', severity: 'Medium', statusColor: 'yellow' },
        { id: '#V-003', farmName: 'Valley Farm', violationDate: '2023-10-20', type: 'MRL Violation', severity: 'High', statusColor: 'red' },
        { id: '#V-004', farmName: 'Prairie Farm', violationDate: '2023-10-18', type: 'Withdrawal Period', severity: 'Low', statusColor: 'green' },
      ],
      pendingWithdrawals: [
        { id: '#W-001', farmName: 'Green Valley Farms', animalId: '#A-5821', withdrawalDate: '2023-11-05', status: 'Pending', statusColor: 'yellow' },
        { id: '#W-002', farmName: 'Sunrise Dairy', animalId: '#C-9012', withdrawalDate: '2023-11-08', status: 'Pending', statusColor: 'yellow' },
        { id: '#W-003', farmName: 'Oakwood Ranch', animalId: '#B-4338', withdrawalDate: '2023-11-02', status: 'Pending', statusColor: 'yellow' },
        { id: '#W-004', farmName: 'Meadow View Farm', animalId: '#E-1234', withdrawalDate: '2023-11-10', status: 'Pending', statusColor: 'yellow' },
      ],
    },
  });

  useEffect(() => {
    loadDashboard();
    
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
  }, []);

  const loadDashboard = async () => {
    setLoading(true);
    try {
      console.log('Loading District Admin Dashboard...');
      const response = await adminAPI.getDistrictAdminDashboard();
      console.log('Dashboard API Response:', response.data);
      
      if (response.data.success && response.data.data) {
        const data = response.data.data;
        
        // Transform data to match frontend format
        setDashboardData({
          kpis: {
            totalFarms: data.kpis?.totalFarms || 0,
            totalAnimals: data.kpis?.totalAnimals || 0,
            activeConsultations: data.kpis?.activeConsultations || 0,
            highRiskFarms: data.kpis?.highRiskFarms || 0,
          },
          charts: {
            amrRiskScore: data.charts?.amrRiskScore || [],
            trend: data.charts?.trend || { value: 0, type: 'increase' },
          },
          tables: {
            recentTreatments: data.tables?.recentTreatments || [],
            violations: data.tables?.violations || [],
            pendingWithdrawals: data.tables?.pendingWithdrawals || [],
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
      
      // Keep default/mock data on error for development
      if (process.env.NODE_ENV === 'development') {
        console.warn('Using default data due to error');
      }
    } finally {
      setLoading(false);
    }
  };

  const getStatusBadgeClass = (statusColor) => {
    const classes = {
      green: 'bg-[#0bda5e]/10 text-[#0bda5e] dark:bg-[#0bda5e]/20 dark:text-[#0bda5e]',
      yellow: 'bg-[#FFC107]/10 text-[#FFC107] dark:bg-[#FFC107]/20 dark:text-[#FFC107]',
      red: 'bg-[#fa6238]/10 text-[#fa6238] dark:bg-[#fa6238]/20 dark:text-[#fa6238]',
    };
    return classes[statusColor] || classes.green;
  };

  const getTableData = () => {
    switch (activeTab) {
      case 'treatments':
        return dashboardData.tables.recentTreatments;
      case 'violations':
        return dashboardData.tables.violations;
      case 'withdrawals':
        return dashboardData.tables.pendingWithdrawals;
      default:
        return [];
    }
  };

  const getTableHeaders = () => {
    switch (activeTab) {
      case 'treatments':
        return ['Animal ID', 'Farm Name', 'Treatment Date', 'Administered Drug', 'Status', 'Actions'];
      case 'violations':
        return ['ID', 'Farm Name', 'Violation Date', 'Type', 'Severity', 'Actions'];
      case 'withdrawals':
        return ['ID', 'Farm Name', 'Animal ID', 'Withdrawal Date', 'Status', 'Actions'];
      default:
        return [];
    }
  };

  const paginatedData = getTableData().slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );
  const totalPages = Math.ceil(getTableData().length / itemsPerPage);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-[#f6f6f8] dark:bg-[#101622]">
        <div className="text-lg text-[#111827] dark:text-white">Loading...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f6f6f8] dark:bg-[#101622] text-[#111827] dark:text-white">
      <main className="flex-1 p-6 lg:p-8">
        <div className="mx-auto max-w-7xl space-y-6">
          {/* Header */}
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h1 className="text-3xl font-bold leading-tight tracking-tight text-[#111827] dark:text-white">
                District Dashboard
              </h1>
              <p className="text-[#6b7280] dark:text-[#9ca3af] mt-1">
                {user?.district}, {user?.state} - JEEVSARTHI Admin Portal
              </p>
            </div>
            <div className="flex items-center gap-4">
              <button className="relative flex h-10 w-10 cursor-pointer items-center justify-center overflow-hidden rounded-full text-[#6b7280] dark:text-[#9ca3af] hover:bg-black/5 dark:hover:bg-white/5 transition-colors">
                <Bell className="w-5 h-5" />
                <span className="absolute top-1.5 right-1.5 h-2.5 w-2.5 rounded-full bg-[#fa6238] border-2 border-white dark:border-[#101622]"></span>
              </button>
              <div className="flex h-10 w-10 items-center justify-center overflow-hidden rounded-full bg-[#135bec] text-white">
                <span className="text-sm font-semibold">
                  {user?.name?.charAt(0)?.toUpperCase() || 'A'}
                </span>
              </div>
            </div>
          </div>

          {/* KPI Cards */}
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {/* Total Farms */}
            <Card className="flex flex-col gap-2 rounded-xl bg-white dark:bg-[#1b2537] p-6 border border-[#e5e7eb] dark:border-[#313b4f]">
              <p className="text-sm font-medium text-[#6b7280] dark:text-[#9ca3af]">Total Farms</p>
              <p className="text-3xl font-bold tracking-tight text-[#111827] dark:text-white">
                {dashboardData.kpis.totalFarms.toLocaleString()}
              </p>
            </Card>

            {/* Total Animals */}
            <Card className="flex flex-col gap-2 rounded-xl bg-white dark:bg-[#1b2537] p-6 border border-[#e5e7eb] dark:border-[#313b4f]">
              <p className="text-sm font-medium text-[#6b7280] dark:text-[#9ca3af]">Total Animals</p>
              <p className="text-3xl font-bold tracking-tight text-[#111827] dark:text-white">
                {dashboardData.kpis.totalAnimals.toLocaleString()}
              </p>
            </Card>

            {/* Active Consultations */}
            <Card className="flex flex-col gap-2 rounded-xl bg-white dark:bg-[#1b2537] p-6 border border-[#e5e7eb] dark:border-[#313b4f]">
              <p className="text-sm font-medium text-[#6b7280] dark:text-[#9ca3af]">Active Consultations</p>
              <p className="text-3xl font-bold tracking-tight text-[#111827] dark:text-white">
                {dashboardData.kpis.activeConsultations}
              </p>
            </Card>

            {/* High-Risk Farms */}
            <Card className="flex flex-col gap-2 rounded-xl bg-white dark:bg-[#1b2537] p-6 border border-[#e5e7eb] dark:border-[#313b4f]">
              <p className="text-sm font-medium text-[#6b7280] dark:text-[#9ca3af]">High-Risk Farms</p>
              <p className="text-3xl font-bold tracking-tight text-[#fa6238]">
                {dashboardData.kpis.highRiskFarms}
              </p>
            </Card>
          </div>

          {/* AMR Risk Score Chart */}
          <Card className="rounded-xl border border-[#e5e7eb] dark:border-[#313b4f] bg-white dark:bg-[#1b2537] p-6">
            <div className="flex flex-wrap items-center justify-between gap-4 mb-4">
              <div>
                <h3 className="font-bold text-[#111827] dark:text-white">AMR Risk Score</h3>
                <div className="flex items-center gap-2 mt-1">
                  <p className="text-sm text-[#6b7280] dark:text-[#9ca3af]">Last 30 Days</p>
                  <p className={`text-sm font-medium flex items-center gap-1 ${
                    dashboardData.charts.trend.type === 'increase' 
                      ? 'text-[#0bda5e]' 
                      : 'text-[#fa6238]'
                  }`}>
                    {dashboardData.charts.trend.type === 'increase' ? (
                      <TrendingUp className="w-4 h-4" />
                    ) : (
                      <TrendingDown className="w-4 h-4" />
                    )}
                    {dashboardData.charts.trend.type === 'increase' ? '+' : ''}{dashboardData.charts.trend.value}%
                  </p>
                </div>
              </div>
              <button className="flex h-9 shrink-0 items-center justify-center gap-x-2 rounded-lg bg-white dark:bg-[#1b2537] pl-4 pr-3 border border-[#e5e7eb] dark:border-[#313b4f] hover:bg-black/5 dark:hover:bg-white/5 transition-colors">
                <p className="text-sm font-medium text-[#6b7280] dark:text-[#9ca3af]">{timeRange}</p>
                <svg className="w-5 h-5 text-[#6b7280] dark:text-[#9ca3af]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                </svg>
              </button>
            </div>
            <div className="h-80 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={dashboardData.charts.amrRiskScore}>
                  <defs>
                    <linearGradient id="colorRisk" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#0bda5e" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="#0bda5e" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid 
                    strokeDasharray="3 3" 
                    stroke={isDarkMode ? '#313b4f' : '#e5e7eb'}
                  />
                  <XAxis 
                    dataKey="week" 
                    stroke={isDarkMode ? '#9ca3af' : '#6b7280'}
                    tick={{ fill: isDarkMode ? '#9ca3af' : '#6b7280', fontSize: 12 }}
                  />
                  <YAxis 
                    stroke={isDarkMode ? '#9ca3af' : '#6b7280'}
                    tick={{ fill: isDarkMode ? '#9ca3af' : '#6b7280', fontSize: 12 }}
                  />
                  <Tooltip 
                    contentStyle={{ 
                      backgroundColor: isDarkMode ? '#1b2537' : '#ffffff', 
                      border: isDarkMode ? '1px solid #313b4f' : '1px solid #e5e7eb',
                      borderRadius: '8px',
                      color: isDarkMode ? '#ffffff' : '#111827',
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="score"
                    stroke="#0bda5e"
                    strokeWidth={3}
                    fill="url(#colorRisk)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </Card>

          {/* Recent Treatments Table with Tabs */}
          <Card className="rounded-xl border border-[#e5e7eb] dark:border-[#313b4f] bg-white dark:bg-[#1b2537] overflow-hidden">
            {/* Tabs */}
            <div className="flex border-b border-[#e5e7eb] dark:border-[#313b4f]">
              <button
                onClick={() => { setActiveTab('treatments'); setCurrentPage(1); }}
                className={`px-6 py-3 text-sm font-medium transition-colors ${
                  activeTab === 'treatments'
                    ? 'text-[#135bec] border-b-2 border-[#135bec]'
                    : 'text-[#6b7280] dark:text-[#9ca3af] hover:text-[#135bec]'
                }`}
              >
                Recent Treatments
              </button>
              <button
                onClick={() => { setActiveTab('violations'); setCurrentPage(1); }}
                className={`px-6 py-3 text-sm font-medium transition-colors ${
                  activeTab === 'violations'
                    ? 'text-[#135bec] border-b-2 border-[#135bec]'
                    : 'text-[#6b7280] dark:text-[#9ca3af] hover:text-[#135bec]'
                }`}
              >
                Violations List
              </button>
              <button
                onClick={() => { setActiveTab('withdrawals'); setCurrentPage(1); }}
                className={`px-6 py-3 text-sm font-medium transition-colors ${
                  activeTab === 'withdrawals'
                    ? 'text-[#135bec] border-b-2 border-[#135bec]'
                    : 'text-[#6b7280] dark:text-[#9ca3af] hover:text-[#135bec]'
                }`}
              >
                Pending Withdrawals
              </button>
            </div>

            {/* Table */}
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow className="bg-[#f6f6f8] dark:bg-[#101622] border-b border-[#e5e7eb] dark:border-[#313b4f]">
                    {getTableHeaders().map((header) => (
                      <TableHead 
                        key={header}
                        className="text-xs uppercase text-[#6b7280] dark:text-[#9ca3af] px-6 py-3 font-semibold"
                      >
                        {header}
                      </TableHead>
                    ))}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {paginatedData.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={getTableHeaders().length} className="text-center py-8 text-[#6b7280] dark:text-[#9ca3af]">
                        No data available
                      </TableCell>
                    </TableRow>
                  ) : (
                    paginatedData.map((row, index) => (
                    <TableRow 
                      key={index}
                      className={index === paginatedData.length - 1 ? '' : 'border-b border-[#e5e7eb] dark:border-[#313b4f]'}
                    >
                      {activeTab === 'treatments' && (
                        <>
                          <TableCell className="px-6 py-4 font-medium text-[#111827] dark:text-white">
                            {row.id}
                          </TableCell>
                          <TableCell className="px-6 py-4 text-[#111827] dark:text-white">
                            {row.farmName}
                          </TableCell>
                          <TableCell className="px-6 py-4 text-[#111827] dark:text-white">
                            {row.treatmentDate}
                          </TableCell>
                          <TableCell className="px-6 py-4 text-[#111827] dark:text-white">
                            {row.drug}
                          </TableCell>
                          <TableCell className="px-6 py-4">
                            <span className={`text-xs font-medium px-2.5 py-0.5 rounded-full ${getStatusBadgeClass(row.statusColor)}`}>
                              {row.status}
                            </span>
                          </TableCell>
                          <TableCell className="px-6 py-4">
                            <button className="text-[#135bec] hover:text-[#135bec]/80 text-sm font-medium flex items-center gap-1">
                              <Eye className="w-4 h-4" />
                              View
                            </button>
                          </TableCell>
                        </>
                      )}
                      {activeTab === 'violations' && (
                        <>
                          <TableCell className="px-6 py-4 font-medium text-[#111827] dark:text-white">
                            {row.id}
                          </TableCell>
                          <TableCell className="px-6 py-4 text-[#111827] dark:text-white">
                            {row.farmName}
                          </TableCell>
                          <TableCell className="px-6 py-4 text-[#111827] dark:text-white">
                            {row.violationDate}
                          </TableCell>
                          <TableCell className="px-6 py-4 text-[#111827] dark:text-white">
                            {row.type}
                          </TableCell>
                          <TableCell className="px-6 py-4">
                            <span className={`text-xs font-medium px-2.5 py-0.5 rounded-full ${getStatusBadgeClass(row.statusColor)}`}>
                              {row.severity}
                            </span>
                          </TableCell>
                          <TableCell className="px-6 py-4">
                            <button className="text-[#135bec] hover:text-[#135bec]/80 text-sm font-medium flex items-center gap-1">
                              <Eye className="w-4 h-4" />
                              View
                            </button>
                          </TableCell>
                        </>
                      )}
                      {activeTab === 'withdrawals' && (
                        <>
                          <TableCell className="px-6 py-4 font-medium text-[#111827] dark:text-white">
                            {row.id}
                          </TableCell>
                          <TableCell className="px-6 py-4 text-[#111827] dark:text-white">
                            {row.farmName}
                          </TableCell>
                          <TableCell className="px-6 py-4 text-[#111827] dark:text-white">
                            {row.animalId}
                          </TableCell>
                          <TableCell className="px-6 py-4 text-[#111827] dark:text-white">
                            {row.withdrawalDate}
                          </TableCell>
                          <TableCell className="px-6 py-4">
                            <span className={`text-xs font-medium px-2.5 py-0.5 rounded-full ${getStatusBadgeClass(row.statusColor)}`}>
                              {row.status}
                            </span>
                          </TableCell>
                          <TableCell className="px-6 py-4">
                            <button className="text-[#135bec] hover:text-[#135bec]/80 text-sm font-medium flex items-center gap-1">
                              <Eye className="w-4 h-4" />
                              View
                            </button>
                          </TableCell>
                        </>
                      )}
                    </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </div>

            {/* Pagination */}
            <div className="flex items-center justify-between px-6 py-4 border-t border-[#e5e7eb] dark:border-[#313b4f]">
              <p className="text-sm text-[#6b7280] dark:text-[#9ca3af]">
                Showing {(currentPage - 1) * itemsPerPage + 1} to {Math.min(currentPage * itemsPerPage, getTableData().length)} of {getTableData().length}
              </p>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                  disabled={currentPage === 1}
                  className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#e5e7eb] dark:border-[#313b4f] bg-white dark:bg-[#1b2537] text-[#6b7280] dark:text-[#9ca3af] hover:bg-black/5 dark:hover:bg-white/5 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
                  disabled={currentPage === totalPages}
                  className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#e5e7eb] dark:border-[#313b4f] bg-white dark:bg-[#1b2537] text-[#6b7280] dark:text-[#9ca3af] hover:bg-black/5 dark:hover:bg-white/5 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </Card>
        </div>
      </main>
    </div>
  );
};

export default DistrictAdminDashboard;
