import { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { adminAPI } from '../../services/api';
import { toast } from 'react-hot-toast';
import { Download, TrendingUp, TrendingDown } from 'lucide-react';
import {
  LineChart,
  Line,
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

const StateAnalytics = () => {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [isDarkMode, setIsDarkMode] = useState(false);
  const [dateRange, setDateRange] = useState('Last 30 Days');
  const [districtFilter, setDistrictFilter] = useState('All');
  const [districts, setDistricts] = useState([]);

  const [analyticsData, setAnalyticsData] = useState({
    kpis: {
      totalAMUConsumption: {
        value: '8,450',
        unit: 'Units',
        trend: { value: 5.2, type: 'increase' },
      },
      activeMRLViolations: {
        value: '129',
        trend: { value: 1.8, type: 'decrease' },
      },
      totalRegisteredFarms: {
        value: '1,572',
        trend: { value: 10.5, type: 'increase' },
      },
      verifiedVetsLabs: {
        value: '834',
        trend: { value: 3.1, type: 'increase' },
      },
    },
    charts: {
      amuUsageTrends: [
        { day: 1, consumption: 85 },
        { day: 5, consumption: 92 },
        { day: 10, consumption: 78 },
        { day: 15, consumption: 105 },
        { day: 20, consumption: 98 },
        { day: 25, consumption: 112 },
        { day: 30, consumption: 108 },
      ],
      mrlViolationsBySubstance: [
        { name: 'Antibiotic A', value: 45, color: '#FF9800' },
        { name: 'Antibiotic B', value: 30, color: '#FFC107' },
        { name: 'Antibiotic C', value: 20, color: '#FFA726' },
        { name: 'Others', value: 5, color: '#FFE082' },
      ],
    },
    districtPerformance: [
      { district: 'North District', farms: 312, vets: 150, amuUsage: 1230, mrlViolations: 18 },
      { district: 'South District', farms: 450, vets: 210, amuUsage: 2105, mrlViolations: 45 },
      { district: 'East District', farms: 280, vets: 110, amuUsage: 980, mrlViolations: 8 },
      { district: 'West District', farms: 530, vets: 364, amuUsage: 4135, mrlViolations: 58 },
    ],
  });

  useEffect(() => {
    loadDistricts();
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
  }, []);

  useEffect(() => {
    loadAnalytics();
  }, [dateRange, districtFilter]);

  const loadDistricts = async () => {
    try {
      // Get districts from state admin dashboard or farms list
      const response = await adminAPI.getStateAdminDashboard();
      if (response.data.success) {
        // Extract districts from district leaderboard or district AMU data
        const districtData = response.data.data?.charts?.districtAMU || [];
        const districtList = districtData.map(item => item.district).filter(Boolean);
        setDistricts([...new Set(districtList)]);
      }
    } catch (error) {
      console.error('Error loading districts:', error);
    }
  };

  const loadAnalytics = async () => {
    setLoading(true);
    try {
      const response = await adminAPI.getStateAnalytics({ dateRange, district: districtFilter });
      console.log('State Analytics API Response:', response.data);
      
      if (response.data.success && response.data.data) {
        const data = response.data.data;
        
        // Transform data to match frontend format
        setAnalyticsData({
          kpis: {
            totalAMUConsumption: {
              value: data.kpis?.totalAMUConsumption?.value || '0',
              unit: data.kpis?.totalAMUConsumption?.unit || 'Units',
              trend: data.kpis?.totalAMUConsumption?.trend || { value: 0, type: 'increase' },
            },
            activeMRLViolations: {
              value: data.kpis?.activeMRLViolations?.value || '0',
              trend: data.kpis?.activeMRLViolations?.trend || { value: 0, type: 'decrease' },
            },
            totalRegisteredFarms: {
              value: data.kpis?.totalRegisteredFarms?.value || '0',
              trend: data.kpis?.totalRegisteredFarms?.trend || { value: 0, type: 'increase' },
            },
            verifiedVetsLabs: {
              value: data.kpis?.verifiedVetsLabs?.value || '0',
              trend: data.kpis?.verifiedVetsLabs?.trend || { value: 0, type: 'increase' },
            },
          },
          charts: {
            amuUsageTrends: (data.charts?.amuUsageTrends || []).map(item => ({
              day: item.day || 0,
              consumption: item.consumption || 0,
            })),
            mrlViolationsBySubstance: (data.charts?.mrlViolationsBySubstance || []).map(item => ({
              name: item.name || 'Unknown',
              value: item.value || 0,
              color: item.color || '#FF9800',
            })),
          },
          districtPerformance: (data.districtPerformance || []).map(item => ({
            district: item.district || 'Unknown',
            farms: item.farms || 0,
            vets: item.vets || 0,
            amuUsage: item.amuUsage || 0,
            mrlViolations: item.mrlViolations || 0,
          })),
        });
        
        console.log('Analytics data set successfully');
      } else {
        console.error('API returned success:false', response.data);
        toast.error(response.data?.message || 'Failed to load analytics data');
      }
    } catch (error) {
      console.error('Error loading analytics:', error);
      console.error('Error details:', error.response?.data);
      const errorMessage = error.response?.data?.message || error.message || 'Failed to load analytics data';
      toast.error(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  const handleExportReport = async () => {
    try {
      toast.loading('Exporting report...');
      // Convert analytics data to CSV format
      const csvData = [
        ['State Analytics Report'],
        [`Generated on: ${new Date().toLocaleString()}`],
        [`Date Range: ${dateRange}`],
        [`District Filter: ${districtFilter}`],
        [],
        ['KPIs'],
        ['Metric', 'Value', 'Trend'],
        [
          'Total AMU Consumption',
          analyticsData.kpis.totalAMUConsumption.value,
          `${analyticsData.kpis.totalAMUConsumption.trend.value}%`,
        ],
        [
          'Active MRL Violations',
          analyticsData.kpis.activeMRLViolations.value,
          `${analyticsData.kpis.activeMRLViolations.trend.value}%`,
        ],
        [
          'Total Registered Farms',
          analyticsData.kpis.totalRegisteredFarms.value,
          `${analyticsData.kpis.totalRegisteredFarms.trend.value}%`,
        ],
        [
          'Verified Vets & Labs',
          analyticsData.kpis.verifiedVetsLabs.value,
          `${analyticsData.kpis.verifiedVetsLabs.trend.value}%`,
        ],
        [],
        ['District Performance'],
        ['District', 'Farms', 'Vets', 'AMU Usage (mg)', 'MRL Violations'],
        ...analyticsData.districtPerformance.map((d) => [
          d.district,
          d.farms,
          d.vets,
          d.amuUsage,
          d.mrlViolations,
        ]),
      ];

      const csvContent = csvData.map((row) => row.join(',')).join('\n');
      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
      const link = document.createElement('a');
      const url = URL.createObjectURL(blob);
      link.setAttribute('href', url);
      link.setAttribute('download', `state-analytics-${new Date().toISOString().split('T')[0]}.csv`);
      link.style.visibility = 'hidden';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      
      toast.dismiss();
      toast.success('Report exported successfully');
    } catch (error) {
      toast.dismiss();
      toast.error('Failed to export report');
      console.error(error);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-[#f6f6f8] dark:bg-[#101622]">
        <div className="text-lg text-[#111827] dark:text-white">Loading...</div>
      </div>
    );
  }

  const COLORS = ['#FF9800', '#FFC107', '#FFA726', '#FFE082'];

  return (
    <div className="min-h-screen bg-[#f6f6f8] dark:bg-[#101622] text-[#111827] dark:text-white">
      <main className="flex-1 p-6 lg:p-8">
        <div className="mx-auto max-w-7xl space-y-6">
          {/* Page Heading */}
          <div className="flex flex-wrap items-center justify-between gap-4">
            <h1 className="text-3xl font-bold leading-tight tracking-tight text-[#111827] dark:text-white">
              State Analytics Dashboard
            </h1>
            <button
              onClick={handleExportReport}
              className="flex h-10 min-w-[84px] cursor-pointer items-center justify-center gap-2 overflow-hidden rounded-lg bg-[#135bec] px-4 text-white text-sm font-bold leading-normal tracking-wide shadow-sm hover:bg-[#135bec]/90 transition-colors"
            >
              <Download className="w-5 h-5" />
              <span className="truncate">Export Report</span>
            </button>
          </div>

          {/* Filters */}
          <div className="flex flex-wrap items-center gap-3">
            <select
              value={dateRange}
              onChange={(e) => setDateRange(e.target.value)}
              className="flex h-9 shrink-0 items-center justify-center gap-x-2 rounded-lg bg-white dark:bg-[#1b2537] pl-4 pr-3 border border-[#e5e7eb] dark:border-[#313b4f] hover:bg-black/5 dark:hover:bg-white/5 transition-colors text-sm font-medium text-[#6b7280] dark:text-[#9ca3af] cursor-pointer"
            >
              <option value="Last 7 Days">Last 7 Days</option>
              <option value="Last 30 Days">Last 30 Days</option>
              <option value="Last 90 Days">Last 90 Days</option>
              <option value="Last 1 Year">Last 1 Year</option>
            </select>

            <select
              value={districtFilter}
              onChange={(e) => setDistrictFilter(e.target.value)}
              className="flex h-9 shrink-0 items-center justify-center gap-x-2 rounded-lg bg-white dark:bg-[#1b2537] pl-4 pr-3 border border-[#e5e7eb] dark:border-[#313b4f] hover:bg-black/5 dark:hover:bg-white/5 transition-colors text-sm font-medium text-[#6b7280] dark:text-[#9ca3af] cursor-pointer"
            >
              <option value="All">All Districts</option>
              {districts.map((district) => (
                <option key={district} value={district}>
                  {district}
                </option>
              ))}
            </select>
          </div>

          {/* KPI Cards */}
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {/* Total AMU Consumption */}
            <Card className="flex flex-col gap-2 rounded-xl bg-white dark:bg-[#1b2537] p-6 border border-[#e5e7eb] dark:border-[#313b4f]">
              <p className="text-sm font-medium text-[#6b7280] dark:text-[#9ca3af]">
                Total AMU Consumption
              </p>
              <p className="text-3xl font-bold tracking-tight text-[#111827] dark:text-white">
                {analyticsData.kpis.totalAMUConsumption.value} {analyticsData.kpis.totalAMUConsumption.unit}
              </p>
              <p className={`text-sm font-medium flex items-center gap-1 ${
                analyticsData.kpis.totalAMUConsumption.trend.type === 'increase' 
                  ? 'text-[#0bda5e]' 
                  : 'text-[#fa6238]'
              }`}>
                {analyticsData.kpis.totalAMUConsumption.trend.type === 'increase' ? (
                  <TrendingUp className="w-4 h-4" />
                ) : (
                  <TrendingDown className="w-4 h-4" />
                )}
                {analyticsData.kpis.totalAMUConsumption.trend.type === 'increase' ? '+' : ''}{analyticsData.kpis.totalAMUConsumption.trend.value}% vs last period
              </p>
            </Card>

            {/* Active MRL Violations */}
            <Card className="flex flex-col gap-2 rounded-xl bg-white dark:bg-[#1b2537] p-6 border border-[#e5e7eb] dark:border-[#313b4f]">
              <p className="text-sm font-medium text-[#6b7280] dark:text-[#9ca3af]">
                Active MRL Violations
              </p>
              <p className="text-3xl font-bold tracking-tight text-[#111827] dark:text-white">
                {analyticsData.kpis.activeMRLViolations.value}
              </p>
              <p className={`text-sm font-medium flex items-center gap-1 ${
                analyticsData.kpis.activeMRLViolations.trend.type === 'decrease' 
                  ? 'text-[#0bda5e]' 
                  : 'text-[#fa6238]'
              }`}>
                {analyticsData.kpis.activeMRLViolations.trend.type === 'decrease' ? (
                  <TrendingDown className="w-4 h-4" />
                ) : (
                  <TrendingUp className="w-4 h-4" />
                )}
                {analyticsData.kpis.activeMRLViolations.trend.type === 'decrease' ? '-' : '+'}{analyticsData.kpis.activeMRLViolations.trend.value}% vs last period
              </p>
            </Card>

            {/* Total Registered Farms */}
            <Card className="flex flex-col gap-2 rounded-xl bg-white dark:bg-[#1b2537] p-6 border border-[#e5e7eb] dark:border-[#313b4f]">
              <p className="text-sm font-medium text-[#6b7280] dark:text-[#9ca3af]">
                Total Registered Farms
              </p>
              <p className="text-3xl font-bold tracking-tight text-[#111827] dark:text-white">
                {analyticsData.kpis.totalRegisteredFarms.value}
              </p>
              <p className={`text-sm font-medium flex items-center gap-1 ${
                analyticsData.kpis.totalRegisteredFarms.trend.type === 'increase' 
                  ? 'text-[#0bda5e]' 
                  : 'text-[#fa6238]'
              }`}>
                {analyticsData.kpis.totalRegisteredFarms.trend.type === 'increase' ? (
                  <TrendingUp className="w-4 h-4" />
                ) : (
                  <TrendingDown className="w-4 h-4" />
                )}
                {analyticsData.kpis.totalRegisteredFarms.trend.type === 'increase' ? '+' : ''}{analyticsData.kpis.totalRegisteredFarms.trend.value}% vs last period
              </p>
            </Card>

            {/* Verified Vets & Labs */}
            <Card className="flex flex-col gap-2 rounded-xl bg-white dark:bg-[#1b2537] p-6 border border-[#e5e7eb] dark:border-[#313b4f]">
              <p className="text-sm font-medium text-[#6b7280] dark:text-[#9ca3af]">
                Verified Vets & Labs
              </p>
              <p className="text-3xl font-bold tracking-tight text-[#111827] dark:text-white">
                {analyticsData.kpis.verifiedVetsLabs.value}
              </p>
              <p className={`text-sm font-medium flex items-center gap-1 ${
                analyticsData.kpis.verifiedVetsLabs.trend.type === 'increase' 
                  ? 'text-[#0bda5e]' 
                  : 'text-[#fa6238]'
              }`}>
                {analyticsData.kpis.verifiedVetsLabs.trend.type === 'increase' ? (
                  <TrendingUp className="w-4 h-4" />
                ) : (
                  <TrendingDown className="w-4 h-4" />
                )}
                {analyticsData.kpis.verifiedVetsLabs.trend.type === 'increase' ? '+' : ''}{analyticsData.kpis.verifiedVetsLabs.trend.value}% vs last period
              </p>
            </Card>
          </div>

          {/* Charts Grid */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-5">
            {/* AMU Usage Trends - 3 columns */}
            <Card className="col-span-1 rounded-xl border border-[#e5e7eb] dark:border-[#313b4f] bg-white dark:bg-[#1b2537] p-6 lg:col-span-3">
              <h3 className="font-bold text-[#111827] dark:text-white">AMU Usage Trends</h3>
              <p className="text-sm text-[#6b7280] dark:text-[#9ca3af] mb-4">
                Consumption over the last 30 days
              </p>
              <div className="h-80 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={analyticsData.charts.amuUsageTrends}>
                    <CartesianGrid 
                      strokeDasharray="3 3" 
                      stroke={isDarkMode ? '#313b4f' : '#e5e7eb'}
                    />
                    <XAxis 
                      dataKey="day" 
                      stroke={isDarkMode ? '#9ca3af' : '#6b7280'}
                      tick={{ fill: isDarkMode ? '#9ca3af' : '#6b7280', fontSize: 12 }}
                    />
                    <YAxis 
                      stroke={isDarkMode ? '#9ca3af' : '#6b7280'}
                      tick={{ fill: isDarkMode ? '#9ca3af' : '#6b7280', fontSize: 12 }}
                      label={{ value: 'Total Dosage (mg)', angle: -90, position: 'insideLeft', style: { textAnchor: 'middle' } }}
                    />
                    <Tooltip 
                      contentStyle={{ 
                        backgroundColor: isDarkMode ? '#1b2537' : '#ffffff', 
                        border: isDarkMode ? '1px solid #313b4f' : '1px solid #e5e7eb',
                        borderRadius: '8px',
                        color: isDarkMode ? '#ffffff' : '#111827',
                      }}
                      formatter={(value) => [`${value} mg`, 'Consumption']}
                    />
                    <Line
                      type="monotone"
                      dataKey="consumption"
                      stroke="#135bec"
                      strokeWidth={3}
                      dot={{ fill: '#135bec', r: 4 }}
                      activeDot={{ r: 6 }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </Card>

            {/* MRL Violations by Substance - 2 columns */}
            <Card className="col-span-1 rounded-xl border border-[#e5e7eb] dark:border-[#313b4f] bg-white dark:bg-[#1b2537] p-6 lg:col-span-2">
              <h3 className="font-bold text-[#111827] dark:text-white">MRL Violations by Substance</h3>
              <p className="text-sm text-[#6b7280] dark:text-[#9ca3af] mb-4">
                Breakdown of active violations
              </p>
              <div className="h-80 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={analyticsData.charts.mrlViolationsBySubstance}
                      cx="50%"
                      cy="50%"
                      innerRadius={60}
                      outerRadius={100}
                      paddingAngle={2}
                      dataKey="value"
                    >
                      {analyticsData.charts.mrlViolationsBySubstance.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip 
                      contentStyle={{ 
                        backgroundColor: isDarkMode ? '#1b2537' : '#ffffff', 
                        border: isDarkMode ? '1px solid #313b4f' : '1px solid #e5e7eb',
                        borderRadius: '8px',
                        color: isDarkMode ? '#ffffff' : '#111827',
                      }}
                    />
                    <Legend 
                      verticalAlign="bottom" 
                      height={36}
                      formatter={(value, entry) => (
                        <span style={{ color: isDarkMode ? '#9ca3af' : '#6b7280', fontSize: '12px' }}>
                          {value}
                        </span>
                      )}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </Card>
          </div>

          {/* District Performance Table */}
          <Card className="w-full overflow-hidden rounded-xl border border-[#e5e7eb] dark:border-[#313b4f] bg-white dark:bg-[#1b2537]">
            <div className="p-6">
              <h3 className="font-bold text-[#111827] dark:text-white">District Performance Comparison</h3>
              <p className="text-sm text-[#6b7280] dark:text-[#9ca3af]">
                Key metrics comparison across all districts
              </p>
            </div>
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow className="bg-[#f6f6f8] dark:bg-[#101622] border-b border-[#e5e7eb] dark:border-[#313b4f]">
                    <TableHead className="text-xs uppercase text-[#6b7280] dark:text-[#9ca3af] px-6 py-3">
                      District
                    </TableHead>
                    <TableHead className="text-xs uppercase text-[#6b7280] dark:text-[#9ca3af] px-6 py-3 text-right">
                      Farms
                    </TableHead>
                    <TableHead className="text-xs uppercase text-[#6b7280] dark:text-[#9ca3af] px-6 py-3 text-right">
                      Vets
                    </TableHead>
                    <TableHead className="text-xs uppercase text-[#6b7280] dark:text-[#9ca3af] px-6 py-3 text-right">
                      AMU Usage (mg)
                    </TableHead>
                    <TableHead className="text-xs uppercase text-[#6b7280] dark:text-[#9ca3af] px-6 py-3 text-right">
                      MRL Violations
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {analyticsData.districtPerformance.map((district, index) => (
                    <TableRow 
                      key={index}
                      className={index === analyticsData.districtPerformance.length - 1 ? '' : 'border-b border-[#e5e7eb] dark:border-[#313b4f]'}
                    >
                      <TableCell className="whitespace-nowrap px-6 py-4 font-medium text-[#111827] dark:text-white">
                        {district.district}
                      </TableCell>
                      <TableCell className="px-6 py-4 text-right text-[#111827] dark:text-white">
                        {district.farms}
                      </TableCell>
                      <TableCell className="px-6 py-4 text-right text-[#111827] dark:text-white">
                        {district.vets}
                      </TableCell>
                      <TableCell className="px-6 py-4 text-right text-[#111827] dark:text-white">
                        {district.amuUsage.toLocaleString()}
                      </TableCell>
                      <TableCell className={`px-6 py-4 text-right ${
                        district.mrlViolations > 40 
                          ? 'text-[#fa6238]' 
                          : district.mrlViolations < 15 
                          ? 'text-[#0bda5e]' 
                          : 'text-[#111827] dark:text-white'
                      }`}>
                        {district.mrlViolations}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </Card>
        </div>
      </main>
    </div>
  );
};

export default StateAnalytics;

