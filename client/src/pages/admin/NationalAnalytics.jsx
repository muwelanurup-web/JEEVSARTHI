import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { adminAPI } from '../../services/api';
import { toast } from 'react-hot-toast';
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
  BarChart,
  Bar,
  AreaChart,
  Area,
} from 'recharts';
import { Card } from '../../components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../../components/ui/table';
import { ArrowUp, ArrowDown, AlertTriangle, MapPin, TrendingUp, Activity, Pill, BarChart3, Download } from 'lucide-react';
import IndiaMap from '../../components/IndiaMap';

const COLORS = ['#1976D2', '#2E7D32', '#FF9800', '#9C27B0', '#F44336', '#00BCD4', '#FFC107', '#795548'];
const MRL_COLORS = ['#22c55e', '#86efac', '#fb923c', '#f97316', '#dc2626'];

const NationalAnalytics = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [analyticsData, setAnalyticsData] = useState({
    amuTrend: [],
    totalAMUUsage: { count: 0, totalDosage: 0, unit: 'mg', dosageByUnit: [] },
    drugCategories: [],
    mrlViolations: [],
    detailedReport: [],
    mapViolationData: [],
    riskStates: [],
  });

  useEffect(() => {
    loadAnalytics();
  }, []);

  const loadAnalytics = async () => {
    try {
      setLoading(true);
      const response = await adminAPI.getNationalAnalytics();
      if (response.data.success) {
        // Transform data for charts
        const data = response.data.data || {};
        
        // Transform AMU trend data - format month labels and include dosage
        const amuTrend = (data.amuTrend || [])
          .filter(item => item && item._id) // Filter out invalid items
          .map((item) => {
            const monthStr = item._id || '';
            // Format YYYY-MM to readable format
            const [year, month] = monthStr.split('-');
            const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
            const monthName = month ? monthNames[parseInt(month) - 1] : monthStr;
            const label = `${monthName} ${year || ''}`.trim();
            
            // Ensure all numeric values are valid
            const usage = Number(item.count);
            const dosage = Number(item.totalDosage);
            
            return {
              month: label || 'Unknown',
              usage: isNaN(usage) ? 0 : Math.max(0, usage),
              dosage: isNaN(dosage) ? 0 : Math.max(0, dosage),
              label: 'AMU Usage',
            };
          })
          .filter(item => item.month && !isNaN(item.usage) && !isNaN(item.dosage)); // Final validation

        // Transform drug categories data from backend
        const drugCategories = (data.drugCategories || [])
          .filter(item => item && item._id) // Filter out invalid items
          .map((item) => {
            const value = Number(item.count);
            return {
              name: item._id || 'Other',
              value: isNaN(value) ? 0 : Math.max(0, value),
            };
          })
          .filter(item => item.name && !isNaN(item.value) && item.value > 0); // Only include valid positive values

        // Transform MRL violations by state for bar chart
        const mrlViolations = (data.stateWiseAMU || []).map((state) => ({
          state: state._id || 'Unknown',
          violations: state.violations || 0,
          compliance: state.avgCompliance || 0,
          totalFarms: state.totalFarms || 0,
        }));

        // Use MRL violations by state from backend (with test counts)
        const mapViolationData = (data.mrlViolationsByState || [])
          .filter(state => state && state.state) // Filter out invalid states
          .map((state) => {
            const totalTests = Number(state.totalTests) || 0;
            const failedTests = Number(state.failedTests) || 0;
            const passTests = Number(state.passTests) || 0;
            const violationRateStr = state.violationRate || '0';
            const violationRate = Number(violationRateStr) || 0;
            
            return {
              state: state.state || 'Unknown',
              totalTests: isNaN(totalTests) ? 0 : Math.max(0, totalTests),
              failedTests: isNaN(failedTests) ? 0 : Math.max(0, failedTests),
              passTests: isNaN(passTests) ? 0 : Math.max(0, passTests),
              violationRate: isNaN(violationRate) ? 0 : Math.max(0, Math.min(100, violationRate)),
              riskLevel: state.riskLevel || 'low',
            };
          })
          .filter(item => item.state && !isNaN(item.totalTests) && !isNaN(item.violationRate));

        // Get risk states sorted by violation rate
        const riskStates = [...mapViolationData]
          .filter(item => item.totalTests > 0)
          .sort((a, b) => parseFloat(b.violationRate) - parseFloat(a.violationRate))
          .slice(0, 10);

        // Use detailed report from backend - ensure proper formatting
        const detailedReport = (data.detailedReport || []).slice(0, 10).map((drug) => ({
          drugName: drug.drugName || 'Unknown',
          usage: drug.usage || '0 Units',
          change: drug.change || 0,
          changeType: drug.changeType || 'increase',
        }));

        setAnalyticsData({
          amuTrend: amuTrend.length > 0 ? amuTrend : [],
          totalAMUUsage: data.totalAMUUsage || { count: 0, totalDosage: 0, unit: 'mg', dosageByUnit: [] },
          drugCategories: drugCategories.length > 0 ? drugCategories : [],
          mrlViolations,
          detailedReport: detailedReport.length > 0 ? detailedReport : [],
          mapViolationData: mapViolationData.length > 0 ? mapViolationData : [],
          riskStates,
        });
      } else {
        toast.error(response.data.message || 'Failed to load analytics data');
      }
    } catch (error) {
      console.error('Analytics load error:', error);
      const errorMessage = error.response?.data?.message || error.message || 'Failed to load analytics data';
      toast.error(errorMessage);
      
      // Set empty data on error
      setAnalyticsData({
        amuTrend: [],
        totalAMUUsage: { count: 0, totalDosage: 0, unit: 'mg', dosageByUnit: [] },
        drugCategories: [],
        mrlViolations: [],
        detailedReport: [],
        mapViolationData: [],
        riskStates: [],
      });
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-bg-light dark:bg-gray-900">
        <div className="text-lg text-gray-900 dark:text-white">Loading...</div>
      </div>
    );
  }

  // Get total AMU usage from backend (includes unit)
  const totalAMUUsage = analyticsData.totalAMUUsage?.totalDosage || 0;
  const amuUnit = analyticsData.totalAMUUsage?.unit || 'mg';
  const amuCount = analyticsData.totalAMUUsage?.count || 0;
  const totalDrugCategories = (analyticsData.drugCategories || []).length;
  const totalDrugUsage = (analyticsData.drugCategories || []).reduce((sum, item) => {
    const val = Number(item?.value) || 0;
    return sum + (isNaN(val) ? 0 : val);
  }, 0);
  const totalMRLTests = (analyticsData.mapViolationData || []).reduce((sum, item) => {
    const val = Number(item?.totalTests) || 0;
    return sum + (isNaN(val) ? 0 : val);
  }, 0);
  const totalMRLViolations = (analyticsData.mapViolationData || []).reduce((sum, item) => {
    const val = Number(item?.failedTests) || 0;
    return sum + (isNaN(val) ? 0 : val);
  }, 0);
  const avgViolationRate = totalMRLTests > 0 
    ? Number(((totalMRLViolations / totalMRLTests) * 100).toFixed(2)) || 0
    : 0;

  // Function to download National Analytics report as CSV
  const handleDownloadReport = () => {
    try {
      const csvData = [];
      const timestamp = new Date().toISOString().split('T')[0];
      
      // 1. Summary Statistics
      csvData.push('=== NATIONAL ANALYTICS REPORT ===');
      csvData.push(`Generated on: ${new Date().toLocaleString()}`);
      csvData.push('');
      csvData.push('--- SUMMARY STATISTICS ---');
      csvData.push('Metric,Value');
      csvData.push(`Total AMU Usage (Last 30 Days),${totalAMUUsage.toLocaleString()} ${amuUnit}`);
      csvData.push(`Total Prescriptions,${amuCount.toLocaleString()}`);
      csvData.push(`Total MRL Tests,${totalMRLTests.toLocaleString()}`);
      csvData.push(`Total MRL Violations,${totalMRLViolations.toLocaleString()}`);
      csvData.push(`Average Violation Rate,${avgViolationRate}%`);
      csvData.push('');
      
      // 2. AMU Usage Trend (Monthly)
      if (analyticsData.amuTrend && analyticsData.amuTrend.length > 0) {
        csvData.push('--- NATIONAL AMU USAGE OVER TIME (Monthly) ---');
        csvData.push('Month,Total Dosage (mg)');
        analyticsData.amuTrend.forEach(item => {
          csvData.push(`${item.month || item._id || 'N/A'},${item.usage || item.count || 0}`);
        });
        csvData.push('');
      }
      
      // 3. Drug Categories Distribution
      if (analyticsData.drugCategories && analyticsData.drugCategories.length > 0) {
        csvData.push('--- DISTRIBUTION OF ANTIMICROBIAL DRUG CATEGORIES ---');
        csvData.push('Category,Usage Count');
        analyticsData.drugCategories.forEach(item => {
          csvData.push(`${item.name || item._id || 'N/A'},${item.value || item.count || 0}`);
        });
        csvData.push('');
      }
      
      // 4. Top Drugs Usage Report
      if (analyticsData.detailedReport && analyticsData.detailedReport.length > 0) {
        csvData.push('--- TOP DRUGS USAGE REPORT (Last 30 Days) ---');
        csvData.push('Rank,Drug Name,Total Dosage,Change (%),Trend');
        analyticsData.detailedReport.forEach((drug, index) => {
          const trend = drug.changeType === 'increase' ? `+${drug.change}%` : drug.changeType === 'decrease' ? `-${drug.change}%` : 'No change';
          csvData.push(`${index + 1},${drug.drugName || 'Unknown'},${drug.usage || '0 mg'},${drug.change || 0},${trend}`);
        });
        csvData.push('');
      }
      
      // 5. MRL Violations by State
      if (analyticsData.mapViolationData && analyticsData.mapViolationData.length > 0) {
        csvData.push('--- MRL VIOLATIONS BY STATE ---');
        csvData.push('State,Total Tests,Passed Tests,Failed Tests,Violation Rate (%),Risk Level');
        analyticsData.mapViolationData.forEach(item => {
          csvData.push(`${item.state || 'N/A'},${item.totalTests || 0},${item.passTests || 0},${item.failedTests || 0},${item.violationRate || 0}%,${item.riskLevel || 'low'}`);
        });
        csvData.push('');
      }
      
      // 6. High Risk States
      if (analyticsData.riskStates && analyticsData.riskStates.length > 0) {
        csvData.push('--- HIGH RISK STATES - MRL VIOLATION AREAS ---');
        csvData.push('Rank,State,Total Tests,Violations,Violation Rate (%),Risk Level');
        analyticsData.riskStates.forEach((state, index) => {
          csvData.push(`${index + 1},${state.state || 'N/A'},${state.totalTests || 0},${state.failedTests || 0},${state.violationRate || 0}%,${state.riskLevel || 'low'}`);
        });
        csvData.push('');
      }
      
      // 7. State-wise AMU
      if (analyticsData.mrlViolations && analyticsData.mrlViolations.length > 0) {
        csvData.push('--- STATE-WISE AMU DATA ---');
        csvData.push('State,Total Farms,Average Compliance (%),Violations');
        analyticsData.mrlViolations.forEach(item => {
          csvData.push(`${item.state || 'N/A'},${item.totalFarms || 0},${(item.compliance || 0).toFixed(1)},${item.violations || 0}`);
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
      link.setAttribute('download', `national-analytics-report-${timestamp}.csv`);
      link.style.visibility = 'hidden';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      
      toast.success('National Analytics report downloaded successfully!');
    } catch (error) {
      console.error('Error downloading report:', error);
      toast.error('Failed to download National Analytics report');
    }
  };

  return (
    <div className="space-y-6 p-6 bg-bg-light dark:bg-gray-900 min-h-screen">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white">National Analytics</h1>
          <p className="text-gray-600 dark:text-gray-400 mt-1">Comprehensive National AMU & MRL Analytics Dashboard</p>
        </div>
        <button
          onClick={handleDownloadReport}
          className="flex items-center gap-2 px-4 py-2 bg-primary-green hover:bg-primary-green/90 text-white rounded-lg transition-colors font-medium shadow-md"
          title="Download National Analytics Report as CSV"
        >
          <Download className="w-5 h-5" />
          Download Report
        </button>
      </div>

      {/* Summary Statistics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-2 gap-4">
        <Card className="p-4 bg-gradient-to-br from-blue-50 to-blue-100 dark:from-blue-900/20 dark:to-blue-800/20 rounded-xl shadow-md border border-blue-200 dark:border-blue-800">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-blue-700 dark:text-blue-300">Total AMU Usage</p>
              <p className="text-2xl font-bold text-blue-900 dark:text-blue-100 mt-1">
                {totalAMUUsage.toLocaleString()} {amuUnit}
              </p>
              <p className="text-xs text-blue-600 dark:text-blue-400 mt-1">
                {amuCount.toLocaleString()} prescriptions
              </p>
            </div>
            <Activity className="w-10 h-10 text-blue-600 dark:text-blue-400" />
          </div>
        </Card>

        <Card className="p-4 bg-gradient-to-br from-purple-50 to-purple-100 dark:from-purple-900/20 dark:to-purple-800/20 rounded-xl shadow-md border border-purple-200 dark:border-purple-800">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-purple-700 dark:text-purple-300">Total MRL Tests</p>
              <p className="text-2xl font-bold text-purple-900 dark:text-purple-100 mt-1">
                {totalMRLTests.toLocaleString()}
              </p>
              <p className="text-xs text-purple-600 dark:text-purple-400 mt-1">Lab Tests Conducted</p>
            </div>
            <BarChart3 className="w-10 h-10 text-purple-600 dark:text-purple-400" />
          </div>
        </Card>
      </div>

      {/* Charts Grid - 2x2 Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Top Left: National AMU Usage Over Time */}
        <Card className="p-6 bg-white dark:bg-gray-800 rounded-xl shadow-md">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-xl font-semibold dark:text-white flex items-center gap-2">
              <Activity className="w-5 h-5 text-blue-600" />
              National AMU Usage Over Time
            </h3>
          </div>
          {analyticsData.amuTrend && analyticsData.amuTrend.length > 0 ? (() => {
            // Final validation and sanitization
            const chartData = analyticsData.amuTrend
              .filter(item => item && item.month)
              .map(item => ({
                month: item.month || 'Unknown',
                usage: Math.max(0, Number(item.usage) || 0),
                dosage: Math.max(0, Number(item.dosage) || 0),
                label: item.label || 'AMU Usage',
              }))
              .filter(item => !isNaN(item.usage) && !isNaN(item.dosage) && item.usage >= 0 && item.dosage >= 0);
            
            if (chartData.length === 0) {
              return (
                <div className="flex items-center justify-center h-[300px] text-gray-500 dark:text-gray-400">
                  <div className="text-center">
                    <Activity className="w-12 h-12 mx-auto mb-2 text-gray-400" />
                    <p>No valid AMU trend data available</p>
                  </div>
                </div>
              );
            }
            
            // Calculate max value for domain
            const maxUsage = Math.max(...chartData.map(d => d.usage), 1);
            
            return (
              <>
                <ResponsiveContainer width="100%" height={300}>
                  <AreaChart data={chartData}>
                  <defs>
                    <linearGradient id="colorUsage" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#1976D2" stopOpacity={0.8}/>
                      <stop offset="95%" stopColor="#1976D2" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
                  <XAxis 
                    dataKey="month" 
                    stroke="#6B7280"
                    tick={{ fill: '#6B7280', fontSize: 11 }}
                    angle={-45}
                    textAnchor="end"
                    height={80}
                  />
                  <YAxis 
                    stroke="#6B7280"
                    tick={{ fill: '#6B7280', fontSize: 12 }}
                    label={{ value: 'Total Dosage (mg)', angle: -90, position: 'insideLeft' }}
                    domain={[0, Math.max(maxUsage * 1.1, 10)]}
                    allowDataOverflow={false}
                  />
                  <Tooltip 
                    contentStyle={{ 
                      backgroundColor: '#FFFFFF', 
                      border: '1px solid #E5E7EB',
                      borderRadius: '8px',
                      boxShadow: '0 4px 6px rgba(0,0,0,0.1)',
                    }}
                    formatter={(value, name) => {
                      const numValue = Number(value) || 0;
                      if (name === 'usage') return [`${numValue} mg`, 'Total Dosage'];
                      return [numValue, name];
                    }}
                  />
                  <Legend />
                  <Area
                    type="monotone"
                    dataKey="usage"
                    stroke="#1976D2"
                    strokeWidth={3}
                    fillOpacity={1}
                    fill="url(#colorUsage)"
                    name="AMU Usage"
                  />
                  <Line
                    type="monotone"
                    dataKey="usage"
                    stroke="#1976D2"
                    strokeWidth={2}
                    dot={{ fill: '#1976D2', r: 4 }}
                    activeDot={{ r: 6 }}
                  />
                </AreaChart>
                </ResponsiveContainer>
                <div className="mt-4 flex items-center gap-2 text-sm text-gray-600 dark:text-gray-400">
                  <TrendingUp className="w-4 h-4 text-green-600" />
                  <span>Showing AMU usage trends over time</span>
                </div>
              </>
            );
          })() : (
            <div className="flex items-center justify-center h-[300px] text-gray-500 dark:text-gray-400">
              <div className="text-center">
                <Activity className="w-12 h-12 mx-auto mb-2 text-gray-400" />
                <p>No AMU trend data available</p>
                <p className="text-sm mt-2">Data will appear here once treatments are recorded</p>
              </div>
            </div>
          )}
        </Card>

        {/* Top Right: Distribution of Antimicrobial Drug Categories */}
        <Card className="p-6 bg-white dark:bg-gray-800 rounded-xl shadow-md">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-xl font-semibold dark:text-white flex items-center gap-2">
              <Pill className="w-5 h-5 text-green-600" />
              Distribution of Antimicrobial Drug Categories
            </h3>
          </div>
          {analyticsData.drugCategories && analyticsData.drugCategories.length > 0 ? (() => {
            // Final validation
            const chartData = analyticsData.drugCategories
              .filter(item => item && item.name)
              .map(item => ({
                name: item.name || 'Unknown',
                value: Math.max(0, Number(item.value) || 0),
              }))
              .filter(item => !isNaN(item.value) && item.value > 0);
            
            if (chartData.length === 0) {
              return (
                <div className="flex items-center justify-center h-[300px] text-gray-500 dark:text-gray-400">
                  <div className="text-center">
                    <Pill className="w-12 h-12 mx-auto mb-2 text-gray-400" />
                    <p>No valid drug category data available</p>
                  </div>
                </div>
              );
            }
            
            return (
              <ResponsiveContainer width="100%" height={300}>
                <PieChart>
                  <Pie
                    data={chartData}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={({ name, percent, value }) => {
                    const numValue = Number(value) || 0;
                    const numPercent = Number(percent) || 0;
                    return numValue > 0 ? `${name}: ${(numPercent * 100).toFixed(1)}%` : '';
                  }}
                  outerRadius={110}
                  innerRadius={40}
                  fill="#8884d8"
                  dataKey="value"
                  paddingAngle={2}
                >
                    {chartData.map((entry, index) => (
                      <Cell 
                        key={`cell-${index}`} 
                        fill={COLORS[index % COLORS.length]}
                        stroke="#fff"
                        strokeWidth={2}
                      />
                    ))}
                </Pie>
                    <Tooltip 
                      formatter={(value, name, props) => {
                        const numValue = Math.max(0, Number(value) || 0);
                        const total = chartData.reduce((sum, item) => {
                          const itemVal = Number(item.value) || 0;
                          return sum + (isNaN(itemVal) ? 0 : itemVal);
                        }, 0);
                        const percentage = total > 0 && numValue > 0 ? ((numValue / total) * 100).toFixed(1) : '0';
                        return [
                          `${numValue} treatments (${percentage}%)`,
                          props.payload?.name || name || 'Unknown'
                        ];
                      }}
                  contentStyle={{ 
                    backgroundColor: '#FFFFFF', 
                    border: '1px solid #E5E7EB',
                    borderRadius: '8px',
                    boxShadow: '0 4px 6px rgba(0,0,0,0.1)',
                  }}
                />
                    <Legend 
                      verticalAlign="bottom"
                      height={36}
                      formatter={(value, entry) => {
                        const data = chartData.find(item => item.name === value);
                        const dataValue = Math.max(0, Number(data?.value) || 0);
                        const total = chartData.reduce((sum, item) => {
                          const itemVal = Number(item.value) || 0;
                          return sum + (isNaN(itemVal) ? 0 : itemVal);
                        }, 0);
                        const percentage = total > 0 && dataValue > 0 ? ((dataValue / total) * 100).toFixed(1) : '0';
                        return `${value || 'Unknown'}: ${dataValue} (${percentage}%)`;
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              );
            })() : (
            <div className="flex items-center justify-center h-[300px] text-gray-500 dark:text-gray-400">
              <div className="text-center">
                <Pill className="w-12 h-12 mx-auto mb-2 text-gray-400" />
                <p>No drug category data available</p>
                <p className="text-sm mt-2">Data will appear here once treatments are recorded</p>
              </div>
            </div>
          )}
        </Card>

        {/* Bottom Left: MRL Violation Hotspots (State-wise) */}
        <Card className="p-6 bg-white dark:bg-gray-800 rounded-xl shadow-md">
          <h3 className="text-xl font-semibold mb-4 dark:text-white flex items-center gap-2">
            <MapPin className="w-5 h-5 text-primary-green" />
            MRL Violation Hotspots (State-wise)
          </h3>
          {analyticsData.mapViolationData && analyticsData.mapViolationData.length > 0 ? (
            <div className="space-y-4">
              <div className="h-[350px] overflow-hidden">
                <IndiaMap 
                  violationData={analyticsData.mapViolationData}
                  onStateClick={(stateName, data) => {
                    toast.success(`${stateName}: ${data?.violationRate || 0}% violation rate (${data?.failedTests || 0}/${data?.totalTests || 0} tests failed)`);
                  }}
                />
              </div>
              {/* Additional Bar Chart for Top Violating States */}
              <div className="mt-4">
                <h4 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">
                  Top 10 States by Violation Rate
                </h4>
                {(() => {
                  const barChartData = analyticsData.mapViolationData
                    .filter(item => item && item.state)
                    .map(item => ({
                      state: item.state || 'Unknown',
                      violationRate: Math.max(0, Math.min(100, Number(item.violationRate) || 0)),
                      totalTests: Math.max(0, Number(item.totalTests) || 0),
                      failedTests: Math.max(0, Number(item.failedTests) || 0),
                    }))
                    .filter(item => !isNaN(item.violationRate) && !isNaN(item.totalTests) && item.totalTests > 0)
                    .sort((a, b) => {
                      const rateA = Number(a.violationRate) || 0;
                      const rateB = Number(b.violationRate) || 0;
                      return isNaN(rateB) || isNaN(rateA) ? 0 : rateB - rateA;
                    })
                    .slice(0, 10);
                  
                  if (barChartData.length === 0) {
                    return (
                      <div className="flex items-center justify-center h-[150px] text-gray-500 dark:text-gray-400 text-sm">
                        No violation data available for chart
                      </div>
                    );
                  }
                  
                  const maxRate = Math.max(...barChartData.map(d => d.violationRate), 10);
                  
                  return (
                    <ResponsiveContainer width="100%" height={150}>
                      <BarChart 
                        data={barChartData}
                        layout="horizontal"
                      >
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis 
                          type="number" 
                          domain={[0, Math.max(maxRate * 1.1, 10)]}
                          tick={{ fontSize: 10 }}
                          tickFormatter={(value) => {
                            const numVal = Number(value) || 0;
                            return isNaN(numVal) ? '0' : `${Math.max(0, Math.min(100, numVal)).toFixed(1)}%`;
                          }}
                          allowDataOverflow={false}
                        />
                    <YAxis 
                      dataKey="state" 
                      type="category" 
                      width={100}
                      tick={{ fontSize: 10 }}
                    />
                    <Tooltip 
                      formatter={(value, name) => {
                        const numVal = Number(value) || 0;
                        return [`${isNaN(numVal) ? 0 : numVal}%`, 'Violation Rate'];
                      }}
                      labelFormatter={(label) => `State: ${label || 'Unknown'}`}
                      contentStyle={{ 
                        backgroundColor: '#FFFFFF', 
                        border: '1px solid #E5E7EB',
                        borderRadius: '8px',
                      }}
                    />
                    <Bar 
                      dataKey="violationRate" 
                      fill="#f97316"
                      radius={[0, 4, 4, 0]}
                    >
                        {barChartData.map((entry, index) => {
                          const rate = Number(entry.violationRate) || 0;
                          let color = '#22c55e'; // green
                          if (isNaN(rate) || rate <= 0) color = '#22c55e';
                          else if (rate > 10) color = '#dc2626'; // red
                          else if (rate > 5) color = '#f97316'; // orange
                          return <Cell key={`cell-${index}`} fill={color} />;
                        })}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                  );
                })()}
              </div>
            </div>
          ) : (
            <div className="flex items-center justify-center h-[400px] text-gray-500 dark:text-gray-400">
              <div className="text-center">
                <MapPin className="w-16 h-16 mx-auto mb-2 text-gray-400" />
                <p>No MRL violation data available</p>
                <p className="text-sm mt-2">Lab test results will appear here once tests are conducted</p>
              </div>
            </div>
          )}
        </Card>

        {/* Bottom Right: Top Drugs Usage Report */}
        <Card className="p-6 bg-white dark:bg-gray-800 rounded-xl shadow-md">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-xl font-semibold dark:text-white flex items-center gap-2">
              <BarChart3 className="w-5 h-5 text-purple-600" />
              Top Drugs Usage Report
            </h3>
          </div>
          {analyticsData.detailedReport && analyticsData.detailedReport.length > 0 ? (
            <>
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Rank</TableHead>
                      <TableHead>Drug Name</TableHead>
                      <TableHead>Usage</TableHead>
                      <TableHead>Trend</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {analyticsData.detailedReport.map((drug, index) => (
                      <TableRow key={index} className="hover:bg-gray-50 dark:hover:bg-gray-700">
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <span className={`font-bold ${
                              index === 0 ? 'text-yellow-600' : 
                              index === 1 ? 'text-gray-400' : 
                              index === 2 ? 'text-orange-600' : 
                              'text-gray-500'
                            }`}>
                              #{index + 1}
                            </span>
                          </div>
                        </TableCell>
                        <TableCell className="font-medium dark:text-white">{drug.drugName || 'Unknown'}</TableCell>
                        <TableCell className="dark:text-gray-300 font-semibold">{drug.usage || '0 Units'}</TableCell>
                        <TableCell>
                          <div className="flex items-center gap-1">
                            {drug.changeType === 'increase' ? (
                              <>
                                <ArrowUp className="w-4 h-4 text-green-600" />
                                <span className="text-green-600 font-semibold">+{drug.change || 0}%</span>
                              </>
                            ) : drug.changeType === 'decrease' ? (
                              <>
                                <ArrowDown className="w-4 h-4 text-red-600" />
                                <span className="text-red-600 font-semibold">-{drug.change || 0}%</span>
                              </>
                            ) : (
                              <span className="text-gray-500 text-sm">No change</span>
                            )}
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
              <div className="mt-4 p-3 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
                <p className="text-xs text-blue-800 dark:text-blue-200">
                  <strong>Note:</strong> Usage trends compare last 30 days with previous 30 days. 
                  Changes show percentage increase or decrease in usage.
                </p>
              </div>
            </>
          ) : (
            <div className="flex items-center justify-center h-[300px] text-gray-500 dark:text-gray-400">
              <div className="text-center">
                <BarChart3 className="w-12 h-12 mx-auto mb-2 text-gray-400" />
                <p>No drug usage data available</p>
                <p className="text-sm mt-2">Data will appear here once treatments are recorded</p>
              </div>
            </div>
          )}
        </Card>
      </div>

      {/* Risk Areas Section */}
      <Card className="p-6 bg-white dark:bg-gray-800 rounded-xl shadow-md">
        <h3 className="text-xl font-semibold mb-4 dark:text-white flex items-center gap-2">
          <AlertTriangle className="w-5 h-5 text-red-600" />
          High Risk States - MRL Violation Areas
        </h3>
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Rank</TableHead>
                <TableHead>State</TableHead>
                <TableHead>Total Tests</TableHead>
                <TableHead>Violations</TableHead>
                <TableHead>Violation Rate</TableHead>
                <TableHead>Risk Level</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {analyticsData.riskStates.length > 0 ? (
                analyticsData.riskStates.map((state, index) => {
                  const getRiskBadge = (riskLevel) => {
                    switch (riskLevel) {
                      case 'high':
                        return (
                          <span className="px-3 py-1 bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200 rounded-full text-xs font-semibold">
                            High Risk
                          </span>
                        );
                      case 'medium':
                        return (
                          <span className="px-3 py-1 bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-200 rounded-full text-xs font-semibold">
                            Medium Risk
                          </span>
                        );
                      case 'low':
                        return (
                          <span className="px-3 py-1 bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200 rounded-full text-xs font-semibold">
                            Low Risk
                          </span>
                        );
                      default:
                        return (
                          <span className="px-3 py-1 bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-200 rounded-full text-xs font-semibold">
                            No Data
                          </span>
                        );
                    }
                  };

                  return (
                    <TableRow key={state.state}>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          {index < 3 && (
                            <AlertTriangle className="w-4 h-4 text-red-600" />
                          )}
                          <span className="font-semibold text-gray-700 dark:text-gray-300">
                            #{index + 1}
                          </span>
                        </div>
                      </TableCell>
                      <TableCell className="font-medium dark:text-white">{state.state}</TableCell>
                      <TableCell className="dark:text-gray-300">{state.totalTests}</TableCell>
                      <TableCell>
                        <span className="text-red-600 dark:text-red-400 font-semibold">
                          {state.failedTests}
                        </span>
                      </TableCell>
                      <TableCell>
                        <span className="font-semibold text-gray-700 dark:text-gray-300">
                          {state.violationRate}%
                        </span>
                      </TableCell>
                      <TableCell>
                        {getRiskBadge(state.riskLevel)}
                      </TableCell>
                    </TableRow>
                  );
                })
              ) : (
                <TableRow>
                  <TableCell colSpan={6} className="text-center py-8 text-gray-500 dark:text-gray-400">
                    No violation data available
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>
        {analyticsData.riskStates.length > 0 && (
          <div className="mt-4 p-4 bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-lg">
            <div className="flex items-start gap-3">
              <AlertTriangle className="w-5 h-5 text-yellow-600 dark:text-yellow-400 mt-0.5 flex-shrink-0" />
              <div>
                <p className="text-sm font-semibold text-yellow-800 dark:text-yellow-200 mb-1">
                  Risk Assessment Summary
                </p>
                <p className="text-xs text-yellow-700 dark:text-yellow-300">
                  {analyticsData.riskStates.filter(s => s.riskLevel === 'high').length} states are marked as <strong>High Risk</strong> with violation rates above 10%. 
                  {analyticsData.riskStates.filter(s => s.riskLevel === 'medium').length} states have <strong>Medium Risk</strong> (5-10% violation rate). 
                  Immediate attention and regulatory action recommended for high-risk states.
                </p>
              </div>
            </div>
          </div>
        )}
      </Card>
    </div>
  );
};

export default NationalAnalytics;

