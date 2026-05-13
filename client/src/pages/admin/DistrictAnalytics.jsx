import { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { adminAPI } from '../../services/api';
import { toast } from 'react-hot-toast';
import { Download, TrendingUp, TrendingDown, Filter, Calendar } from 'lucide-react';
import {
  LineChart,
  Line,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts';
import { Card } from '../../components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../../components/ui/table';

const DistrictAnalytics = () => {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [isDarkMode, setIsDarkMode] = useState(false);
  const [farmFilter, setFarmFilter] = useState('All Farms');
  const [dateRange, setDateRange] = useState('Last 30 Days');

  const [analyticsData, setAnalyticsData] = useState({
    kpis: {
      totalFarmsMonitored: 1250,
      totalMRLViolations: 87,
      amuUsage: {
        value: 1420,
        trend: { value: 5.2, type: 'increase' },
      },
      treatmentSuccessRate: {
        value: 96.8,
        trend: { value: 1.1, type: 'decrease' },
      },
    },
    charts: {
      amuUsageTrends: [
        { period: 'Q1 2021', farm1: 45, farm2: 38 },
        { period: 'Q2 2021', farm1: 52, farm2: 42 },
        { period: 'Q3 2021', farm1: 48, farm2: 45 },
        { period: 'Q4 2021', farm1: 55, farm2: 48 },
        { period: 'Q1 2022', farm1: 58, farm2: 52 },
        { period: 'Q2 2022', farm1: 62, farm2: 55 },
        { period: 'Q3 2022', farm1: 65, farm2: 58 },
        { period: 'Q4 2022', farm1: 68, farm2: 62 },
        { period: 'Q1 2023', farm1: 72, farm2: 65 },
        { period: 'Q2 2023', farm1: 75, farm2: 68 },
        { period: 'Q3 2023', farm1: 78, farm2: 72 },
        { period: 'Q4 2023', farm1: 82, farm2: 75 },
        { period: 'Q1 2024', farm1: 85, farm2: 78 },
      ],
      mrlViolationsByFarm: [
        { farm: 'Farm A', violations: 20 },
        { farm: 'Farm B', violations: 35 },
        { farm: 'Farm C', violations: 35 },
        { farm: 'Farm D', violations: 39 },
        { farm: 'Farm E', violations: 26 },
        { farm: 'Farm F', violations: 6 },
      ],
      treatmentSuccessRate: {
        success: 96.8,
        failure: 3.2,
      },
    },
    farmPerformance: [
      { farmName: 'Sunrise Dairy', animals: 350, successRate: 98.2, amuPerHead: 1.2, alerts: 2, successColor: 'success' },
      { farmName: 'Green Meadows', animals: 520, successRate: 97.5, amuPerHead: 1.5, alerts: 5, successColor: 'success' },
      { farmName: 'Jaipur Cattle Co.', animals: 120, successRate: 92.1, amuPerHead: 3.1, alerts: 12, successColor: 'danger' },
      { farmName: 'Heritage Farms', animals: 800, successRate: 99.1, amuPerHead: 0.8, alerts: 1, successColor: 'success' },
    ],
  });

  useEffect(() => {
    loadAnalytics();
    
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
  }, [farmFilter, dateRange]);

  const loadAnalytics = async () => {
    setLoading(true);
    try {
      const response = await adminAPI.getDistrictAnalytics({ farmFilter, dateRange });
      if (response.data.success) {
        const data = response.data.data || {};
        
        // Transform data to match frontend format
        setAnalyticsData({
          kpis: {
            totalFarmsMonitored: data.kpis?.totalFarmsMonitored || 0,
            totalMRLViolations: data.kpis?.totalMRLViolations || 0,
            amuUsage: {
              value: data.kpis?.amuUsage?.value || 0,
              trend: data.kpis?.amuUsage?.trend || { value: 0, type: 'increase' },
            },
            treatmentSuccessRate: {
              value: data.kpis?.treatmentSuccessRate?.value || 0,
              trend: data.kpis?.treatmentSuccessRate?.trend || { value: 0, type: 'increase' },
            },
          },
          charts: {
            amuUsageTrends: data.charts?.amuUsageTrends || [],
            mrlViolationsByFarm: data.charts?.mrlViolationsByFarm || [],
            treatmentSuccessRate: data.charts?.treatmentSuccessRate || { success: 0, failure: 0 },
          },
          farmPerformance: data.farmPerformance || [],
        });
      }
    } catch (error) {
      toast.error('Failed to load analytics data');
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const handleDownloadReport = () => {
    toast.success('Downloading report...');
    // TODO: Implement report download functionality
  };

  const getSuccessRateColor = (colorType) => {
    const colors = {
      success: 'text-[#4CAF50] dark:text-[#4CAF50]',
      danger: 'text-[#D32F2F] dark:text-[#D32F2F]',
    };
    return colors[colorType] || colors.success;
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-[#f6f6f8] dark:bg-[#101622]">
        <div className="text-lg text-[#1f2937] dark:text-[#f9fafb]">Loading...</div>
      </div>
    );
  }

  const successRateData = [
    { name: 'Success', value: analyticsData.charts.treatmentSuccessRate.success, color: '#4CAF50' },
    { name: 'Failure', value: analyticsData.charts.treatmentSuccessRate.failure, color: '#D32F2F' },
  ];

  return (
    <div className="min-h-screen bg-[#f6f6f8] dark:bg-[#101622] text-[#1f2937] dark:text-[#f9fafb]">
      <main className="flex-1 overflow-y-auto p-6 lg:p-8 space-y-6">
        <div className="mx-auto max-w-7xl space-y-6">
          {/* Filters Bar */}
          <div className="flex flex-wrap items-center gap-4">
            <select
              value={farmFilter}
              onChange={(e) => setFarmFilter(e.target.value)}
              className="flex h-9 shrink-0 items-center justify-center gap-x-2 rounded-lg bg-white dark:bg-[#1a2233] border border-[#e0e0e0] dark:border-[#282e39] pl-3 pr-3 shadow-sm hover:bg-black/5 dark:hover:bg-white/5 transition-colors text-sm font-medium text-[#6b7280] dark:text-[#9da6b9] cursor-pointer"
            >
              <option value="All Farms">All Farms</option>
            </select>

            <select
              value={dateRange}
              onChange={(e) => setDateRange(e.target.value)}
              className="flex h-9 shrink-0 items-center justify-center gap-x-2 rounded-lg bg-white dark:bg-[#1a2233] border border-[#e0e0e0] dark:border-[#282e39] pl-3 pr-3 shadow-sm hover:bg-black/5 dark:hover:bg-white/5 transition-colors text-sm font-medium text-[#6b7280] dark:text-[#9da6b9] cursor-pointer"
            >
              <option value="Last 7 Days">Last 7 Days</option>
              <option value="Last 30 Days">Last 30 Days</option>
              <option value="Last 90 Days">Last 90 Days</option>
              <option value="Last 1 Year">Last 1 Year</option>
            </select>

            <div className="flex-grow"></div>

            <button
              onClick={handleDownloadReport}
              className="flex min-w-[84px] max-w-[480px] cursor-pointer items-center justify-center overflow-hidden rounded-lg h-10 px-4 bg-[#135bec] text-white text-sm font-bold leading-normal tracking-[0.015em] gap-2 hover:bg-[#135bec]/90 transition-colors"
            >
              <Download className="w-5 h-5" />
              <span className="truncate">Download Report</span>
            </button>
          </div>

          {/* KPI Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {/* Total Farms Monitored */}
            <Card className="p-5 rounded-xl bg-white dark:bg-[#1a2233] border border-[#e0e0e0] dark:border-[#282e39] shadow-sm">
              <div className="flex items-center gap-4">
                <div className="flex items-center justify-center size-12 rounded-lg bg-[#135bec]/10 text-[#135bec]">
                  <svg className="w-8 h-8" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M12 7V3H2v18h20V7H12zM6 19H4v-2h2v2zm0-4H4v-2h2v2zm0-4H4V9h2v2zm0-4H4V5h2v2zm4 12H8v-2h2v2zm0-4H8v-2h2v2zm0-4H8V9h2v2zm0-4H8V5h2v2zm10 12h-8v-2h2v-2h-2v-2h2v-2h-2V9h8v10zm-2-8h-2v2h2v-2zm0 4h-2v2h2v-2z"/>
                  </svg>
                </div>
                <div>
                  <p className="text-sm text-[#6b7280] dark:text-[#9da6b9]">Total Farms Monitored</p>
                  <p className="text-2xl font-bold text-[#1f2937] dark:text-[#f9fafb]">
                    {analyticsData.kpis.totalFarmsMonitored.toLocaleString()}
                  </p>
                </div>
              </div>
            </Card>

            {/* Total MRL Violations */}
            <Card className="p-5 rounded-xl bg-white dark:bg-[#1a2233] border border-[#e0e0e0] dark:border-[#282e39] shadow-sm">
              <div className="flex items-center gap-4">
                <div className="flex items-center justify-center size-12 rounded-lg bg-[#D32F2F]/10 text-[#D32F2F]">
                  <svg className="w-8 h-8" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M1 21h22L12 2 1 21zm12-3h-2v-2h2v2zm0-4h-2v-4h2v4z"/>
                  </svg>
                </div>
                <div>
                  <p className="text-sm text-[#6b7280] dark:text-[#9da6b9]">Total MRL Violations</p>
                  <p className="text-2xl font-bold text-[#1f2937] dark:text-[#f9fafb]">
                    {analyticsData.kpis.totalMRLViolations}
                  </p>
                </div>
              </div>
            </Card>

            {/* AMU Usage */}
            <Card className="p-5 rounded-xl bg-white dark:bg-[#1a2233] border border-[#e0e0e0] dark:border-[#282e39] shadow-sm">
              <div className="flex items-center gap-4">
                <div className="flex items-center justify-center size-12 rounded-lg bg-[#FFC107]/10 text-[#FFC107]">
                  <svg className="w-8 h-8" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M19.36 2.72L20.78 4.14L19.36 5.56L17.94 4.14L19.36 2.72M12 8L13.41 9.41L12 10.83L10.59 9.41L12 8M6.64 2.72L8.06 4.14L6.64 5.56L5.22 4.14L6.64 2.72M12 2C6.5 2 2 6.5 2 12S6.5 22 12 22 22 17.5 22 12 17.5 2 12 2M12 20C7.59 20 4 16.41 4 12S7.59 4 12 4 20 7.59 20 12 16.41 20 12 20M15.5 8C14.67 8 14 8.67 14 9.5S14.67 11 15.5 11 17 10.33 17 9.5 16.33 8 15.5 8M8.5 8C7.67 8 7 8.67 7 9.5S7.67 11 8.5 11 10 10.33 10 9.5 9.33 8 8.5 8M12 17.5C10.29 17.5 8.83 16.38 8.22 14.78L9.78 14.22C10.19 15.33 11.03 16.13 12 16.13S13.81 15.33 14.22 14.22L15.78 14.78C15.17 16.38 13.71 17.5 12 17.5Z"/>
                  </svg>
                </div>
                <div>
                  <p className="text-sm text-[#6b7280] dark:text-[#9da6b9]">AMU Usage</p>
                  <p className="text-2xl font-bold flex items-center gap-2 text-[#1f2937] dark:text-[#f9fafb]">
                    {analyticsData.kpis.amuUsage.value.toLocaleString()}
                    <span className={`text-sm font-medium flex items-center gap-1 ${
                      analyticsData.kpis.amuUsage.trend.type === 'increase' 
                        ? 'text-[#D32F2F]' 
                        : 'text-[#4CAF50]'
                    }`}>
                      {analyticsData.kpis.amuUsage.trend.type === 'increase' ? (
                        <TrendingUp className="w-4 h-4" />
                      ) : (
                        <TrendingDown className="w-4 h-4" />
                      )}
                      {analyticsData.kpis.amuUsage.trend.type === 'increase' ? '+' : ''}{analyticsData.kpis.amuUsage.trend.value}%
                    </span>
                  </p>
                </div>
              </div>
            </Card>

            {/* Treatment Success Rate */}
            <Card className="p-5 rounded-xl bg-white dark:bg-[#1a2233] border border-[#e0e0e0] dark:border-[#282e39] shadow-sm">
              <div className="flex items-center gap-4">
                <div className="flex items-center justify-center size-12 rounded-lg bg-[#4CAF50]/10 text-[#4CAF50]">
                  <svg className="w-8 h-8" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z"/>
                  </svg>
                </div>
                <div>
                  <p className="text-sm text-[#6b7280] dark:text-[#9da6b9]">Treatment Success Rate</p>
                  <p className="text-2xl font-bold flex items-center gap-2 text-[#1f2937] dark:text-[#f9fafb]">
                    {analyticsData.kpis.treatmentSuccessRate.value}%
                    <span className={`text-sm font-medium flex items-center gap-1 ${
                      analyticsData.kpis.treatmentSuccessRate.trend.type === 'increase' 
                        ? 'text-[#4CAF50]' 
                        : 'text-[#D32F2F]'
                    }`}>
                      {analyticsData.kpis.treatmentSuccessRate.trend.type === 'increase' ? (
                        <TrendingUp className="w-4 h-4" />
                      ) : (
                        <TrendingDown className="w-4 h-4" />
                      )}
                      {analyticsData.kpis.treatmentSuccessRate.trend.type === 'increase' ? '+' : ''}{analyticsData.kpis.treatmentSuccessRate.trend.value}%
                    </span>
                  </p>
                </div>
              </div>
            </Card>
          </div>

          {/* Data Visualizations */}
          <div className="grid grid-cols-1 xl:grid-cols-5 gap-6">
            {/* Left Column - 3 columns */}
            <div className="xl:col-span-3 flex flex-col gap-6">
              {/* AMU Usage Trends by Farm */}
              <Card className="p-6 rounded-xl bg-white dark:bg-[#1a2233] border border-[#e0e0e0] dark:border-[#282e39] shadow-sm">
                <h3 className="text-lg font-bold mb-4 text-[#1f2937] dark:text-[#f9fafb]">
                  AMU Usage Trends by Farm
                </h3>
                <div className="h-80 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={analyticsData.charts.amuUsageTrends}>
                      <CartesianGrid 
                        strokeDasharray="3 3" 
                        stroke={isDarkMode ? '#282e39' : '#e0e0e0'}
                      />
                      <XAxis 
                        dataKey="period" 
                        stroke={isDarkMode ? '#9da6b9' : '#6b7280'}
                        tick={{ fill: isDarkMode ? '#9da6b9' : '#6b7280', fontSize: 11 }}
                        angle={-45}
                        textAnchor="end"
                        height={80}
                      />
                      <YAxis 
                        stroke={isDarkMode ? '#9da6b9' : '#6b7280'}
                        tick={{ fill: isDarkMode ? '#9da6b9' : '#6b7280', fontSize: 12 }}
                      />
                      <Tooltip 
                        contentStyle={{ 
                          backgroundColor: isDarkMode ? '#1a2233' : '#ffffff', 
                          border: isDarkMode ? '1px solid #282e39' : '1px solid #e0e0e0',
                          borderRadius: '8px',
                          color: isDarkMode ? '#f9fafb' : '#1f2937',
                        }}
                      />
                      <Legend 
                        formatter={(value) => (
                          <span style={{ color: isDarkMode ? '#9da6b9' : '#6b7280', fontSize: '12px' }}>
                            {value}
                          </span>
                        )}
                      />
                      <Line
                        type="monotone"
                        dataKey="farm1"
                        stroke="#135bec"
                        strokeWidth={2}
                        name="Farm 1"
                        dot={{ r: 3 }}
                      />
                      <Line
                        type="monotone"
                        dataKey="farm2"
                        stroke="#D32F2F"
                        strokeWidth={2}
                        name="Farm 2"
                        dot={{ r: 3 }}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </Card>

              {/* MRL Violations by Farm */}
              <Card className="p-6 rounded-xl bg-white dark:bg-[#1a2233] border border-[#e0e0e0] dark:border-[#282e39] shadow-sm">
                <h3 className="text-lg font-bold mb-4 text-[#1f2937] dark:text-[#f9fafb]">
                  MRL Violations by Farm
                </h3>
                <div className="h-80 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={analyticsData.charts.mrlViolationsByFarm}>
                      <CartesianGrid 
                        strokeDasharray="3 3" 
                        stroke={isDarkMode ? '#282e39' : '#e0e0e0'}
                      />
                      <XAxis 
                        dataKey="farm" 
                        stroke={isDarkMode ? '#9da6b9' : '#6b7280'}
                        tick={{ fill: isDarkMode ? '#9da6b9' : '#6b7280', fontSize: 12 }}
                      />
                      <YAxis 
                        stroke={isDarkMode ? '#9da6b9' : '#6b7280'}
                        tick={{ fill: isDarkMode ? '#9da6b9' : '#6b7280', fontSize: 12 }}
                      />
                      <Tooltip 
                        contentStyle={{ 
                          backgroundColor: isDarkMode ? '#1a2233' : '#ffffff', 
                          border: isDarkMode ? '1px solid #282e39' : '1px solid #e0e0e0',
                          borderRadius: '8px',
                          color: isDarkMode ? '#f9fafb' : '#1f2937',
                        }}
                      />
                      <Bar 
                        dataKey="violations" 
                        fill="#4CAF50"
                        radius={[4, 4, 0, 0]}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </Card>
            </div>

            {/* Right Column - 2 columns */}
            <div className="xl:col-span-2 flex flex-col gap-6">
              {/* District Treatment Success Rate */}
              <Card className="p-6 rounded-xl bg-white dark:bg-[#1a2233] border border-[#e0e0e0] dark:border-[#282e39] shadow-sm">
                <h3 className="text-lg font-bold mb-4 text-[#1f2937] dark:text-[#f9fafb]">
                  District Treatment Success Rate
                </h3>
                <div className="h-80 w-full relative">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={successRateData}
                        cx="50%"
                        cy="50%"
                        innerRadius={70}
                        outerRadius={120}
                        paddingAngle={2}
                        dataKey="value"
                      >
                        {successRateData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip 
                        contentStyle={{ 
                          backgroundColor: isDarkMode ? '#1a2233' : '#ffffff', 
                          border: isDarkMode ? '1px solid #282e39' : '1px solid #e0e0e0',
                          borderRadius: '8px',
                          color: isDarkMode ? '#f9fafb' : '#1f2937',
                        }}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                  <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                    <span className="text-3xl font-bold text-[#1f2937] dark:text-[#f9fafb]">
                      {analyticsData.charts.treatmentSuccessRate.success}%
                    </span>
                    <span className="text-sm text-[#6b7280] dark:text-[#9da6b9]">Success Rate</span>
                  </div>
                </div>
              </Card>
            </div>
          </div>

          {/* Farm Performance Overview Table */}
          <Card className="p-6 rounded-xl bg-white dark:bg-[#1a2233] border border-[#e0e0e0] dark:border-[#282e39] shadow-sm">
            <h3 className="text-lg font-bold mb-4 text-[#1f2937] dark:text-[#f9fafb]">
              Farm Performance Overview
            </h3>
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow className="bg-[#f6f6f8] dark:bg-[#101622]">
                    <TableHead className="text-xs uppercase text-[#6b7280] dark:text-[#9da6b9] px-6 py-3 rounded-l-lg">
                      Farm Name
                    </TableHead>
                    <TableHead className="text-xs uppercase text-[#6b7280] dark:text-[#9da6b9] px-6 py-3">
                      No. of Animals
                    </TableHead>
                    <TableHead className="text-xs uppercase text-[#6b7280] dark:text-[#9da6b9] px-6 py-3">
                      Success Rate (%)
                    </TableHead>
                    <TableHead className="text-xs uppercase text-[#6b7280] dark:text-[#9da6b9] px-6 py-3">
                      AMU per Head
                    </TableHead>
                    <TableHead className="text-xs uppercase text-[#6b7280] dark:text-[#9da6b9] px-6 py-3 rounded-r-lg">
                      No. of Alerts
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {analyticsData.farmPerformance.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={5} className="text-center py-8 text-[#6b7280] dark:text-[#9da6b9]">
                        No farm data available
                      </TableCell>
                    </TableRow>
                  ) : (
                    analyticsData.farmPerformance.map((farm, index) => (
                      <TableRow 
                        key={index}
                        className={index === analyticsData.farmPerformance.length - 1 ? '' : 'border-b border-[#e0e0e0] dark:border-[#282e39]'}
                      >
                        <TableCell className="px-6 py-4 font-medium text-[#1f2937] dark:text-[#f9fafb]">
                          {farm.farmName}
                        </TableCell>
                        <TableCell className="px-6 py-4 text-[#1f2937] dark:text-[#f9fafb]">
                          {farm.animals}
                        </TableCell>
                        <TableCell className={`px-6 py-4 font-medium ${getSuccessRateColor(farm.successColor)}`}>
                          {farm.successRate}%
                        </TableCell>
                        <TableCell className={`px-6 py-4 text-[#1f2937] dark:text-[#f9fafb] ${
                          farm.amuPerHead > 2.5 ? 'text-[#D32F2F] dark:text-[#D32F2F]' : ''
                        }`}>
                          {farm.amuPerHead}
                        </TableCell>
                        <TableCell className={`px-6 py-4 ${
                          farm.alerts > 5 
                            ? 'text-[#D32F2F] dark:text-[#D32F2F]' 
                            : farm.alerts > 2 
                            ? 'text-[#FFC107] dark:text-[#FFC107]' 
                            : 'text-[#1f2937] dark:text-[#f9fafb]'
                        }`}>
                          {farm.alerts}
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </div>
          </Card>
        </div>
      </main>
    </div>
  );
};

export default DistrictAnalytics;



