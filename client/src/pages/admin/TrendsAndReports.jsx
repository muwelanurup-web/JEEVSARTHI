import { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { adminAPI } from '../../services/api';
import { toast } from 'react-hot-toast';
import { 
  Download,
  FileText,
  Mail,
  Link as LinkIcon,
  TrendingUp,
  TrendingDown,
} from 'lucide-react';
import { Card } from '../../components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../../components/ui/table';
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
  Area,
  AreaChart,
} from 'recharts';

const TrendsAndReports = () => {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [isDarkMode, setIsDarkMode] = useState(false);
  const [filters, setFilters] = useState({
    timeRange: 'Last Quarter',
    species: 'All',
    regionLab: 'All',
  });

  const [reportSettings, setReportSettings] = useState({
    dailyAMU: { emailMonthly: false },
    monthlyMRL: { emailMonthly: true },
    highRiskDrug: { emailWeekly: false },
  });

  const [customReport, setCustomReport] = useState({
    region: 'All Regions',
    species: 'All Species',
    dateRange: '',
    reportType: 'Farm-wise',
  });

  const [dashboardData, setDashboardData] = useState({
    amuTrend: {
      value: '0 Units',
      change: 0,
      changeType: 'increase',
      data: [],
    },
    mrlViolations: {
      value: '0 Violations',
      change: 0,
      changeType: 'increase',
      data: [],
    },
    drugCategoryShare: {
      value: '0% Antibiotics',
      change: 0,
      changeType: 'decrease',
      data: [],
    },
    labTurnaround: {
      value: '0 Days',
      change: 0,
      changeType: 'decrease',
      data: [],
    },
    reportPreview: [],
  });

  useEffect(() => {
    loadDashboardData();
    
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
  }, [filters]);

  const loadDashboardData = async () => {
    try {
      setLoading(true);
      const response = await adminAPI.getTrendsAndReports(filters);
      if (response.data.success) {
        const data = response.data.data || {};
        setDashboardData({
          amuTrend: {
            value: data.amuTrend?.value || '0 Units',
            change: data.amuTrend?.change || 0,
            changeType: data.amuTrend?.changeType || 'increase',
            data: data.amuTrend?.data || [],
          },
          mrlViolations: {
            value: data.mrlViolations?.value || '0 Violations',
            change: data.mrlViolations?.change || 0,
            changeType: data.mrlViolations?.changeType || 'increase',
            data: data.mrlViolations?.data || [],
          },
          drugCategoryShare: {
            value: data.drugCategoryShare?.value || '0% Antibiotics',
            change: data.drugCategoryShare?.change || 0,
            changeType: data.drugCategoryShare?.changeType || 'decrease',
            data: data.drugCategoryShare?.data || [],
          },
          labTurnaround: {
            value: data.labTurnaround?.value || '0 Days',
            change: data.labTurnaround?.change || 0,
            changeType: data.labTurnaround?.changeType || 'decrease',
            data: data.labTurnaround?.data || [],
          },
          reportPreview: data.reportPreview || [],
        });
      } else {
        toast.error(response.data.message || 'Failed to load trends and reports data');
      }
    } catch (error) {
      console.error('Trends and reports load error:', error);
      const errorMessage = error.response?.data?.message || error.message || 'Failed to load trends and reports data';
      toast.error(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  const handleDownloadChart = async (chartType) => {
    try {
      // Get chart data based on type
      let chartData = [];
      let filename = '';
      
      switch (chartType) {
        case 'AMU Trend':
          chartData = dashboardData.amuTrend.data;
          filename = 'amu-trend';
          break;
        case 'MRL Violations':
          chartData = dashboardData.mrlViolations.data;
          filename = 'mrl-violations';
          break;
        case 'Drug Category':
          chartData = dashboardData.drugCategoryShare.data;
          filename = 'drug-category';
          break;
        case 'Lab Turnaround':
          chartData = dashboardData.labTurnaround.data;
          filename = 'lab-turnaround';
          break;
        default:
          chartData = [];
      }

      if (chartData.length === 0) {
        toast.error('No data available to download');
        return;
      }

      // Convert to CSV format
      const headers = Object.keys(chartData[0]).join(',');
      const rows = chartData.map(row => Object.values(row).join(','));
      const csvContent = [headers, ...rows].join('\n');

      // Download as CSV
      const blob = new Blob([csvContent], { type: 'text/csv' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${filename}-${new Date().toISOString().split('T')[0]}.csv`;
      a.click();
      window.URL.revokeObjectURL(url);
      
      toast.success(`${chartType} chart downloaded successfully`);
    } catch (error) {
      console.error('Error downloading chart:', error);
      toast.error('Failed to download chart');
    }
  };

  const handleGenerateReport = async () => {
    try {
      setLoading(true);
      const response = await adminAPI.generateCustomReport(customReport);
      if (response.data.success) {
        const reportData = response.data.data;
        setDashboardData(prev => ({
          ...prev,
          reportPreview: reportData.reportData || [],
        }));
        toast.success('Custom report generated successfully');
      } else {
        toast.error(response.data.message || 'Failed to generate report');
      }
    } catch (error) {
      console.error('Error generating report:', error);
      toast.error('Failed to generate custom report');
    } finally {
      setLoading(false);
    }
  };

  const handleExportReport = async (reportType, format) => {
    try {
      setLoading(true);
      const reportData = dashboardData.reportPreview || [];
      
      if (reportData.length === 0) {
        toast.error('No report data available to export');
        return;
      }

      if (format === 'CSV') {
        try {
          const response = await adminAPI.exportReport({
            reportType: customReport.reportType || 'Farm-wise',
            format: 'CSV',
            reportData,
          });

          // Check if response is CSV content (string) or JSON
          if (typeof response.data === 'string') {
            // Direct CSV content
            const blob = new Blob([response.data], { type: 'text/csv' });
            const url = window.URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `report-${customReport.reportType || 'farm'}-${new Date().toISOString().split('T')[0]}.csv`;
            a.click();
            window.URL.revokeObjectURL(url);
            toast.success('Report exported as CSV');
          } else {
            // Fallback: generate CSV from reportData
            const headers = Object.keys(reportData[0]).join(',');
            const rows = reportData.map(row => Object.values(row).join(','));
            const csvContent = [headers, ...rows].join('\n');
            
            const blob = new Blob([csvContent], { type: 'text/csv' });
            const url = window.URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `report-${customReport.reportType || 'farm'}-${new Date().toISOString().split('T')[0]}.csv`;
            a.click();
            window.URL.revokeObjectURL(url);
            toast.success('Report exported as CSV');
          }
        } catch (error) {
          // Fallback: generate CSV from reportData
          const headers = Object.keys(reportData[0]).join(',');
          const rows = reportData.map(row => Object.values(row).join(','));
          const csvContent = [headers, ...rows].join('\n');
          
          const blob = new Blob([csvContent], { type: 'text/csv' });
          const url = window.URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url;
          a.download = `report-${customReport.reportType || 'farm'}-${new Date().toISOString().split('T')[0]}.csv`;
          a.click();
          window.URL.revokeObjectURL(url);
          toast.success('Report exported as CSV');
        }
      } else if (format === 'Excel') {
        // For Excel, convert to CSV format (frontend can use a library like xlsx)
        const headers = Object.keys(reportData[0]).join(',');
        const rows = reportData.map(row => Object.values(row).join(','));
        const csvContent = [headers, ...rows].join('\n');
        
        const blob = new Blob([csvContent], { type: 'application/vnd.ms-excel' });
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `report-${customReport.reportType || 'farm'}-${new Date().toISOString().split('T')[0]}.xlsx`;
        a.click();
        window.URL.revokeObjectURL(url);
        toast.success('Report exported as Excel');
      } else if (format === 'PDF') {
        // For PDF, show message (would need PDF library)
        toast.success('PDF export feature coming soon');
      }
    } catch (error) {
      console.error('Error exporting report:', error);
      toast.error('Failed to export report');
    } finally {
      setLoading(false);
    }
  };

  const handleExportAllCharts = async () => {
    try {
      setLoading(true);
      // Combine all chart data
      const allChartData = {
        amuTrend: dashboardData.amuTrend.data,
        mrlViolations: dashboardData.mrlViolations.data,
        drugCategoryShare: dashboardData.drugCategoryShare.data,
        labTurnaround: dashboardData.labTurnaround.data,
      };

      // Convert to CSV format
      let csvContent = 'Chart Type,Data\n';
      Object.keys(allChartData).forEach(chartType => {
        const data = allChartData[chartType];
        if (data && data.length > 0) {
          csvContent += `${chartType},\n`;
          const headers = Object.keys(data[0]).join(',');
          const rows = data.map(row => Object.values(row).join(','));
          csvContent += `${headers}\n${rows.join('\n')}\n\n`;
        }
      });

      const blob = new Blob([csvContent], { type: 'text/csv' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `all-charts-${new Date().toISOString().split('T')[0]}.csv`;
      a.click();
      window.URL.revokeObjectURL(url);
      
      toast.success('All charts exported successfully');
    } catch (error) {
      console.error('Error exporting charts:', error);
      toast.error('Failed to export charts');
    } finally {
      setLoading(false);
    }
  };

  const handleScheduleEmail = async (reportType, frequency) => {
    try {
      const response = await adminAPI.scheduleEmailReport({
        reportType,
        frequency,
        email: user?.email,
      });
      
      if (response.data.success) {
        toast.success(`Email report scheduled successfully for ${frequency}`);
      } else {
        toast.error(response.data.message || 'Failed to schedule email report');
      }
    } catch (error) {
      console.error('Error scheduling email:', error);
      toast.error('Failed to schedule email report');
    }
  };

  const handleShareLink = async () => {
    try {
      setLoading(true);
      const response = await adminAPI.generateShareableLink({
        reportData: dashboardData.reportPreview,
        reportType: customReport.reportType || 'Farm-wise',
        expiresIn: 7,
      });
      
      if (response.data.success) {
        const { link, token } = response.data.data;
        // Copy to clipboard
        await navigator.clipboard.writeText(link);
        toast.success('Secure link generated and copied to clipboard!');
      } else {
        toast.error(response.data.message || 'Failed to generate shareable link');
      }
    } catch (error) {
      console.error('Error generating shareable link:', error);
      toast.error('Failed to generate shareable link');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gray-50 dark:bg-gray-900">
        <div className="text-lg text-gray-900 dark:text-white">Loading...</div>
      </div>
    );
  }

  const COLORS = ['#a855f7', '#3b82f6', '#eab308'];

  return (
    <div className="space-y-6 p-6 bg-gray-50 dark:bg-gray-900 min-h-screen">
      {/* Page Header */}
      <header className="flex flex-wrap justify-between gap-4 items-center mb-6">
        <div className="flex flex-col gap-1">
          <h1 className="text-4xl font-black text-gray-900 dark:text-white leading-tight tracking-tight">
            Trends & Reports
          </h1>
          <p className="text-gray-500 dark:text-gray-400 text-base font-normal">
            Analyse trends and generate automated reports for livestock health.
          </p>
        </div>
      </header>

      {/* Filters */}
      <div className="flex flex-wrap gap-3 mb-6 pb-2 border-b border-gray-200 dark:border-gray-800">
        <select
          value={filters.timeRange}
          onChange={(e) => setFilters({ ...filters, timeRange: e.target.value })}
          className="flex h-9 shrink-0 items-center justify-center gap-x-2 rounded-lg bg-gray-100 dark:bg-gray-800 px-4 text-gray-800 dark:text-gray-200 text-sm font-medium border border-gray-200 dark:border-gray-700"
        >
          <option>Last Quarter</option>
          <option>Last Month</option>
          <option>Last 6 Months</option>
          <option>Last Year</option>
          <option>Custom Range</option>
        </select>

        <select
          value={filters.species}
          onChange={(e) => setFilters({ ...filters, species: e.target.value })}
          className="flex h-9 shrink-0 items-center justify-center gap-x-2 rounded-lg bg-gray-100 dark:bg-gray-800 px-4 text-gray-800 dark:text-gray-200 text-sm font-medium border border-gray-200 dark:border-gray-700"
        >
          <option>All</option>
          <option>Cattle</option>
          <option>Poultry</option>
          <option>Swine</option>
          <option>Goat/Sheep</option>
        </select>

        <select
          value={filters.regionLab}
          onChange={(e) => setFilters({ ...filters, regionLab: e.target.value })}
          className="flex h-9 shrink-0 items-center justify-center gap-x-2 rounded-lg bg-gray-100 dark:bg-gray-800 px-4 text-gray-800 dark:text-gray-200 text-sm font-medium border border-gray-200 dark:border-gray-700"
        >
          <option>All</option>
          <option>North</option>
          <option>South</option>
          <option>East</option>
          <option>West</option>
        </select>
      </div>

      {/* Trend Charts Section */}
      <div>
        <h2 className="text-[22px] font-bold text-gray-900 dark:text-white mb-4 leading-tight">
          Trend Charts
        </h2>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
          {/* AMU Trend Over Time */}
          <Card className="flex flex-col gap-2 rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900/50 p-6">
            <div className="flex justify-between items-center">
              <p className="text-gray-900 dark:text-white text-base font-medium">AMU Trend Over Time</p>
              <button
                onClick={() => handleDownloadChart('AMU Trend')}
                className="text-gray-500 dark:text-gray-400 hover:text-primary transition-colors"
              >
                <Download className="w-5 h-5" />
              </button>
            </div>
            <p className="text-gray-900 dark:text-white text-[32px] font-bold leading-tight">
              {dashboardData.amuTrend.value}
            </p>
            <div className="flex gap-2 items-center">
              <p className="text-gray-500 dark:text-gray-400 text-sm">Last Quarter</p>
              {dashboardData.amuTrend.changeType === 'increase' ? (
                <p className="text-red-600 dark:text-red-500 text-sm font-medium flex items-center gap-1">
                  <TrendingUp className="w-4 h-4" />
                  +{dashboardData.amuTrend.change}%
                </p>
              ) : (
                <p className="text-green-600 dark:text-green-500 text-sm font-medium flex items-center gap-1">
                  <TrendingDown className="w-4 h-4" />
                  -{dashboardData.amuTrend.change}%
                </p>
              )}
            </div>
            {dashboardData.amuTrend.data && dashboardData.amuTrend.data.length > 0 ? (
              <div className="flex min-h-[180px] flex-1 flex-col justify-end pt-4">
                <ResponsiveContainer width="100%" height={148}>
                  <LineChart data={dashboardData.amuTrend.data}>
                    <CartesianGrid 
                      strokeDasharray="3 3" 
                      stroke={isDarkMode ? '#374151' : '#e5e7eb'}
                    />
                    <XAxis 
                      dataKey="time" 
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
                    />
                    <Line
                      type="monotone"
                      dataKey="value"
                      stroke="#135bec"
                      strokeWidth={3}
                      dot={false}
                      activeDot={{ r: 5 }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <div className="flex items-center justify-center min-h-[180px] text-gray-500 dark:text-gray-400">
                <p>No AMU trend data available</p>
              </div>
            )}
          </Card>

          {/* MRL Violations Trend */}
          <Card className="flex flex-col gap-2 rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900/50 p-6">
            <div className="flex justify-between items-center">
              <p className="text-gray-900 dark:text-white text-base font-medium">MRL Violations Trend</p>
              <button
                onClick={() => handleDownloadChart('MRL Violations')}
                className="text-gray-500 dark:text-gray-400 hover:text-primary transition-colors"
              >
                <Download className="w-5 h-5" />
              </button>
            </div>
            <p className="text-gray-900 dark:text-white text-[32px] font-bold leading-tight">
              {dashboardData.mrlViolations.value}
            </p>
            <div className="flex gap-2 items-center">
              <p className="text-gray-500 dark:text-gray-400 text-sm">Last Quarter</p>
              {dashboardData.mrlViolations.changeType === 'increase' ? (
                <p className="text-red-600 dark:text-red-500 text-sm font-medium flex items-center gap-1">
                  <TrendingUp className="w-4 h-4" />
                  +{dashboardData.mrlViolations.change}%
                </p>
              ) : (
                <p className="text-green-600 dark:text-green-500 text-sm font-medium flex items-center gap-1">
                  <TrendingDown className="w-4 h-4" />
                  -{dashboardData.mrlViolations.change}%
                </p>
              )}
            </div>
            {dashboardData.mrlViolations.data && dashboardData.mrlViolations.data.length > 0 ? (
              <div className="flex min-h-[180px] flex-1 flex-col justify-end pt-4">
                <ResponsiveContainer width="100%" height={148}>
                  <AreaChart data={dashboardData.mrlViolations.data}>
                    <defs>
                      <linearGradient id="colorViolations" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#ef4444" stopOpacity={0.3} />
                        <stop offset="95%" stopColor="#ef4444" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid 
                      strokeDasharray="3 3" 
                      stroke={isDarkMode ? '#374151' : '#e5e7eb'}
                    />
                    <XAxis 
                      dataKey="time" 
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
                    />
                    <Area
                      type="monotone"
                      dataKey="value"
                      stroke="#ef4444"
                      strokeWidth={3}
                      fill="url(#colorViolations)"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <div className="flex items-center justify-center min-h-[180px] text-gray-500 dark:text-gray-400">
                <p>No MRL violations data available</p>
              </div>
            )}
          </Card>

          {/* Drug Category Share */}
          <Card className="flex flex-col gap-2 rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900/50 p-6">
            <div className="flex justify-between items-center">
              <p className="text-gray-900 dark:text-white text-base font-medium">Drug Category Share</p>
              <button
                onClick={() => handleDownloadChart('Drug Category')}
                className="text-gray-500 dark:text-gray-400 hover:text-primary transition-colors"
              >
                <Download className="w-5 h-5" />
              </button>
            </div>
            <p className="text-gray-900 dark:text-white text-[32px] font-bold leading-tight">
              {dashboardData.drugCategoryShare.value}
            </p>
            <div className="flex gap-2 items-center">
              <p className="text-gray-500 dark:text-gray-400 text-sm">Last Quarter</p>
              {dashboardData.drugCategoryShare.changeType === 'increase' ? (
                <p className="text-red-600 dark:text-red-500 text-sm font-medium flex items-center gap-1">
                  <TrendingUp className="w-4 h-4" />
                  +{Math.abs(dashboardData.drugCategoryShare.change)}%
                </p>
              ) : (
                <p className="text-green-600 dark:text-green-500 text-sm font-medium flex items-center gap-1">
                  <TrendingDown className="w-4 h-4" />
                  -{Math.abs(dashboardData.drugCategoryShare.change)}%
                </p>
              )}
            </div>
            {dashboardData.drugCategoryShare.data && dashboardData.drugCategoryShare.data.length > 0 ? (
              <div className="flex min-h-[180px] flex-1 items-center justify-center pt-4 relative">
                <ResponsiveContainer width="100%" height={160}>
                  <PieChart>
                    <Pie
                      data={dashboardData.drugCategoryShare.data}
                      cx="50%"
                      cy="50%"
                      innerRadius={50}
                      outerRadius={70}
                      paddingAngle={2}
                      dataKey="value"
                    >
                      {dashboardData.drugCategoryShare.data.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip 
                      contentStyle={{ 
                        backgroundColor: isDarkMode ? '#1f2937' : '#ffffff', 
                        border: isDarkMode ? '1px solid #374151' : '1px solid #e5e7eb',
                        borderRadius: '8px',
                        color: isDarkMode ? '#f3f4f6' : '#111827',
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
                <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                  <span className="text-2xl font-bold text-gray-800 dark:text-white">100%</span>
                  <span className="text-xs text-gray-500 dark:text-gray-400">Total</span>
                </div>
              </div>
            ) : (
              <div className="flex items-center justify-center min-h-[180px] text-gray-500 dark:text-gray-400">
                <p>No drug category data available</p>
              </div>
            )}
          </Card>

          {/* Lab Turnaround Time Trend */}
          <Card className="flex flex-col gap-2 rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900/50 p-6">
            <div className="flex justify-between items-center">
              <p className="text-gray-900 dark:text-white text-base font-medium">Lab Turnaround Time Trend</p>
              <button
                onClick={() => handleDownloadChart('Lab Turnaround')}
                className="text-gray-500 dark:text-gray-400 hover:text-primary transition-colors"
              >
                <Download className="w-5 h-5" />
              </button>
            </div>
            <p className="text-gray-900 dark:text-white text-[32px] font-bold leading-tight">
              {dashboardData.labTurnaround.value}
            </p>
            <div className="flex gap-2 items-center">
              <p className="text-gray-500 dark:text-gray-400 text-sm">Last Quarter Avg.</p>
              {dashboardData.labTurnaround.changeType === 'decrease' ? (
                <p className="text-green-600 dark:text-green-500 text-sm font-medium flex items-center gap-1">
                  <TrendingDown className="w-4 h-4" />
                  -{Math.abs(dashboardData.labTurnaround.change)} Days
                </p>
              ) : (
                <p className="text-red-600 dark:text-red-500 text-sm font-medium flex items-center gap-1">
                  <TrendingUp className="w-4 h-4" />
                  +{Math.abs(dashboardData.labTurnaround.change)} Days
                </p>
              )}
            </div>
            {dashboardData.labTurnaround.data && dashboardData.labTurnaround.data.length > 0 ? (
              <div className="flex min-h-[180px] flex-1 flex-col justify-end pt-4">
                <ResponsiveContainer width="100%" height={148}>
                  <BarChart data={dashboardData.labTurnaround.data}>
                    <CartesianGrid 
                      strokeDasharray="3 3" 
                      stroke={isDarkMode ? '#374151' : '#e5e7eb'}
                    />
                    <XAxis 
                      dataKey="month" 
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
                    />
                    <Bar 
                      dataKey="days" 
                      fill="#135bec"
                      radius={[4, 4, 0, 0]}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <div className="flex items-center justify-center min-h-[180px] text-gray-500 dark:text-gray-400">
                <p>No lab turnaround data available</p>
              </div>
            )}
          </Card>
        </div>
      </div>

      {/* Reports Panel Section */}
      <div>
        <h2 className="text-[22px] font-bold text-gray-900 dark:text-white mb-4 leading-tight">
          Reports Panel
        </h2>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
          {/* Auto-Generated Reports */}
          <Card className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900/50 p-6">
            <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-4">Auto-Generated Reports</h3>
            <div className="space-y-4">
              {/* Daily AMU Report */}
              <div className="p-4 rounded-lg bg-gray-50 dark:bg-gray-800/50">
                <div className="flex flex-wrap justify-between items-center gap-4">
                  <div>
                    <p className="font-semibold text-gray-800 dark:text-gray-200">Daily AMU Report</p>
                    <div className="flex items-center gap-2 mt-2">
                      <button 
                        onClick={() => handleExportReport('Daily AMU', 'PDF')}
                        className="text-xs font-semibold text-gray-600 dark:text-gray-300 bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded px-2 py-1 hover:bg-gray-100 dark:hover:bg-gray-600 transition-colors"
                      >
                        PDF
                      </button>
                      <button 
                        onClick={() => handleExportReport('Daily AMU', 'Excel')}
                        className="text-xs font-semibold text-gray-600 dark:text-gray-300 bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded px-2 py-1 hover:bg-gray-100 dark:hover:bg-gray-600 transition-colors"
                      >
                        Excel
                      </button>
                      <button 
                        onClick={() => handleExportReport('Daily AMU', 'CSV')}
                        className="text-xs font-semibold text-gray-600 dark:text-gray-300 bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded px-2 py-1 hover:bg-gray-100 dark:hover:bg-gray-600 transition-colors"
                      >
                        CSV
                      </button>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <label className="text-sm text-gray-600 dark:text-gray-400" htmlFor="schedule1">
                      Email me monthly
                    </label>
                    <input
                      id="schedule1"
                      type="checkbox"
                      checked={reportSettings.dailyAMU.emailMonthly}
                      onChange={(e) => {
                        setReportSettings({
                          ...reportSettings,
                          dailyAMU: { emailMonthly: e.target.checked }
                        });
                        if (e.target.checked) {
                          handleScheduleEmail('Daily AMU', 'monthly');
                        }
                      }}
                      className="h-4 w-8 appearance-none rounded-full bg-gray-300 dark:bg-gray-700 checked:bg-primary transition-colors cursor-pointer relative before:content-[''] before:h-3 before:w-3 before:rounded-full before:bg-white before:shadow before:transform before:transition-transform before:duration-200 before:absolute before:top-0.5 before:left-0.5 checked:before:translate-x-4"
                    />
                  </div>
                </div>
              </div>

              {/* Monthly MRL Compliance */}
              <div className="p-4 rounded-lg bg-gray-50 dark:bg-gray-800/50">
                <div className="flex flex-wrap justify-between items-center gap-4">
                  <div>
                    <p className="font-semibold text-gray-800 dark:text-gray-200">Monthly MRL Compliance</p>
                    <div className="flex items-center gap-2 mt-2">
                      <button 
                        onClick={() => handleExportReport('Monthly MRL', 'PDF')}
                        className="text-xs font-semibold text-gray-600 dark:text-gray-300 bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded px-2 py-1 hover:bg-gray-100 dark:hover:bg-gray-600 transition-colors"
                      >
                        PDF
                      </button>
                      <button 
                        onClick={() => handleExportReport('Monthly MRL', 'Excel')}
                        className="text-xs font-semibold text-gray-600 dark:text-gray-300 bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded px-2 py-1 hover:bg-gray-100 dark:hover:bg-gray-600 transition-colors"
                      >
                        Excel
                      </button>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <label className="text-sm text-gray-600 dark:text-gray-400" htmlFor="schedule2">
                      Email me monthly
                    </label>
                    <input
                      id="schedule2"
                      type="checkbox"
                      checked={reportSettings.monthlyMRL.emailMonthly}
                      onChange={(e) => {
                        setReportSettings({
                          ...reportSettings,
                          monthlyMRL: { emailMonthly: e.target.checked }
                        });
                        if (e.target.checked) {
                          handleScheduleEmail('Monthly MRL', 'monthly');
                        }
                      }}
                      className="h-4 w-8 appearance-none rounded-full bg-gray-300 dark:bg-gray-700 checked:bg-primary transition-colors cursor-pointer relative before:content-[''] before:h-3 before:w-3 before:rounded-full before:bg-white before:shadow before:transform before:transition-transform before:duration-200 before:absolute before:top-0.5 before:left-0.5 checked:before:translate-x-4"
                    />
                  </div>
                </div>
              </div>

              {/* High-Risk Drug Alert */}
              <div className="p-4 rounded-lg bg-gray-50 dark:bg-gray-800/50">
                <div className="flex flex-wrap justify-between items-center gap-4">
                  <div>
                    <p className="font-semibold text-gray-800 dark:text-gray-200">High-Risk Drug Alert</p>
                    <div className="flex items-center gap-2 mt-2">
                      <button 
                        onClick={() => handleExportReport('High-Risk Drug', 'PDF')}
                        className="text-xs font-semibold text-gray-600 dark:text-gray-300 bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded px-2 py-1 hover:bg-gray-100 dark:hover:bg-gray-600 transition-colors"
                      >
                        PDF
                      </button>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <label className="text-sm text-gray-600 dark:text-gray-400" htmlFor="schedule3">
                      Email me weekly
                    </label>
                    <input
                      id="schedule3"
                      type="checkbox"
                      checked={reportSettings.highRiskDrug.emailWeekly}
                      onChange={(e) => {
                        setReportSettings({
                          ...reportSettings,
                          highRiskDrug: { emailWeekly: e.target.checked }
                        });
                        if (e.target.checked) {
                          handleScheduleEmail('High-Risk Drug', 'weekly');
                        }
                      }}
                      className="h-4 w-8 appearance-none rounded-full bg-gray-300 dark:bg-gray-700 checked:bg-primary transition-colors cursor-pointer relative before:content-[''] before:h-3 before:w-3 before:rounded-full before:bg-white before:shadow before:transform before:transition-transform before:duration-200 before:absolute before:top-0.5 before:left-0.5 checked:before:translate-x-4"
                    />
                  </div>
                </div>
              </div>
            </div>
          </Card>

          {/* Create Custom Report */}
          <Card className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900/50 p-6">
            <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-4">Create Custom Report</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="text-sm font-medium text-gray-700 dark:text-gray-300 block mb-1">
                  Region
                </label>
                <select
                  value={customReport.region}
                  onChange={(e) => setCustomReport({ ...customReport, region: e.target.value })}
                  className="mt-1 block w-full rounded border-gray-300 dark:border-gray-700 dark:bg-gray-800 dark:text-white shadow-sm focus:border-primary focus:ring-primary text-sm px-3 py-2"
                >
                  <option>All Regions</option>
                  <option>North</option>
                  <option>South</option>
                  <option>East</option>
                  <option>West</option>
                </select>
              </div>

              <div>
                <label className="text-sm font-medium text-gray-700 dark:text-gray-300 block mb-1">
                  Species
                </label>
                <select
                  value={customReport.species}
                  onChange={(e) => setCustomReport({ ...customReport, species: e.target.value })}
                  className="mt-1 block w-full rounded border-gray-300 dark:border-gray-700 dark:bg-gray-800 dark:text-white shadow-sm focus:border-primary focus:ring-primary text-sm px-3 py-2"
                >
                  <option>All Species</option>
                  <option>Cattle</option>
                  <option>Poultry</option>
                  <option>Swine</option>
                  <option>Goat/Sheep</option>
                </select>
              </div>

              <div className="sm:col-span-2">
                <label className="text-sm font-medium text-gray-700 dark:text-gray-300 block mb-1">
                  Date Range (Start Date)
                </label>
                <input
                  type="date"
                  value={customReport.dateRange}
                  onChange={(e) => setCustomReport({ ...customReport, dateRange: e.target.value })}
                  className="mt-1 block w-full rounded border-gray-300 dark:border-gray-700 dark:bg-gray-800 dark:text-white shadow-sm focus:border-primary focus:ring-primary text-sm px-3 py-2"
                />
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                  Reports will be generated from this date to today
                </p>
              </div>

              <div>
                <label className="text-sm font-medium text-gray-700 dark:text-gray-300 block mb-1">
                  Report Type
                </label>
                <select
                  value={customReport.reportType}
                  onChange={(e) => setCustomReport({ ...customReport, reportType: e.target.value })}
                  className="mt-1 block w-full rounded border-gray-300 dark:border-gray-700 dark:bg-gray-800 dark:text-white shadow-sm focus:border-primary focus:ring-primary text-sm px-3 py-2"
                >
                  <option>Farm-wise</option>
                  <option>District-wise</option>
                  <option>Drug-wise</option>
                  <option>State-wise</option>
                </select>
              </div>

              <div className="sm:col-span-2">
                <button
                  onClick={handleGenerateReport}
                  className="w-full h-10 flex items-center justify-center gap-2 bg-primary text-white font-semibold rounded-lg hover:bg-primary/90 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary dark:focus:ring-offset-gray-900 transition-colors"
                >
                  Generate Report
                </button>
              </div>
            </div>

            {/* Report Preview */}
            <div className="mt-6 border-t border-gray-200 dark:border-gray-800 pt-4">
              <p className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Report Preview</p>
              <div className="overflow-x-auto rounded-lg border border-gray-200 dark:border-gray-800">
                <Table>
                  <TableHeader>
                    <TableRow className="bg-gray-50 dark:bg-gray-800/50">
                      <TableHead className="text-gray-600 dark:text-gray-300">Farm ID</TableHead>
                      <TableHead className="text-gray-600 dark:text-gray-300">AMU</TableHead>
                      <TableHead className="text-gray-600 dark:text-gray-300">MRL Status</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {dashboardData.reportPreview && dashboardData.reportPreview.length > 0 ? (
                      dashboardData.reportPreview.map((row, index) => (
                        <TableRow key={index} className="bg-white dark:bg-transparent">
                          <TableCell className="text-gray-800 dark:text-gray-200">{row.farmId}</TableCell>
                          <TableCell className="text-gray-800 dark:text-gray-200">{row.amu}</TableCell>
                          <TableCell className={row.statusColor === 'green' ? 'text-green-600 dark:text-green-500' : 'text-red-600 dark:text-red-500'}>
                            {row.mrlStatus}
                          </TableCell>
                        </TableRow>
                      ))
                    ) : (
                      <TableRow>
                        <TableCell colSpan={3} className="text-center text-gray-500 dark:text-gray-400 py-8">
                          No report preview data available
                        </TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              </div>
            </div>
          </Card>
        </div>
      </div>

      {/* Export & Sharing Section */}
      <div>
        <h2 className="text-[22px] font-bold text-gray-900 dark:text-white mb-4 leading-tight">
          Export & Sharing
        </h2>

        <div className="flex flex-wrap gap-4">
          <button
            onClick={handleExportAllCharts}
            className="h-10 px-5 flex items-center justify-center gap-2 bg-gray-100 dark:bg-gray-800 text-gray-800 dark:text-gray-200 font-semibold rounded-lg hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors"
          >
            <FileText className="w-5 h-5" />
            Export All Charts as PDF
          </button>

          <button
            onClick={handleScheduleEmail}
            className="h-10 px-5 flex items-center justify-center gap-2 bg-gray-100 dark:bg-gray-800 text-gray-800 dark:text-gray-200 font-semibold rounded-lg hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors"
          >
            <Mail className="w-5 h-5" />
            Schedule Email to Stakeholders
          </button>

          <button
            onClick={handleShareLink}
            className="h-10 px-5 flex items-center justify-center gap-2 bg-gray-100 dark:bg-gray-800 text-gray-800 dark:text-gray-200 font-semibold rounded-lg hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors"
          >
            <LinkIcon className="w-5 h-5" />
            Share Secure Link (Blockchain Verified)
          </button>
        </div>
      </div>
    </div>
  );
};

export default TrendsAndReports;

