import { useState, useEffect } from 'react';
import { adminAPI } from '../../services/api';
import { toast } from 'react-hot-toast';
import { Building2, Users, AlertTriangle, MapPin, FileText, Award, PawPrint, Activity, Download, Pill, FileDown } from 'lucide-react';
import jsPDF from 'jspdf';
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
import { Card } from '../../components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../../components/ui/table';
import { Badge } from '../../components/ui/badge';
import IndiaHeatMap from '../../components/admin/IndiaHeatMap';

const COLORS = ['#2E7D32', '#1976D2', '#FFC107', '#D32F2F', '#9C27B0'];

const SuperAdminDashboard = () => {
  const [loading, setLoading] = useState(true);
  const [districtAMUData, setDistrictAMUData] = useState([]);
  const [heatMapDateRange, setHeatMapDateRange] = useState('Last 30 Days');
  const [dashboardDateRange, setDashboardDateRange] = useState('Last 30 Days');
  const [dashboardData, setDashboardData] = useState({
    kpis: {
      totalStates: 0,
      totalFarms: 0,
      totalVets: 0,
      totalAnimals: 0,
      totalAMU: 0,
      mrlCompliance: 0,
    },
    charts: {
      amuUsageTrend: [],
      mrlViolations: [],
      drugCategories: [],
      amuUsageByState: [],
    },
    tables: {
      statePerformance: [],
      latestReports: [],
      highRiskStates: [],
    },
    top3DrugsWithDiseases: [],
  });

  useEffect(() => {
    loadDashboard();
    loadDistrictAMUData();
  }, [heatMapDateRange, dashboardDateRange]);

  const loadDashboard = async () => {
    try {
      setLoading(true);
      const response = await adminAPI.getSuperAdminDashboard(dashboardDateRange);
      if (response.data.success) {
        // Ensure all data structures are properly initialized
        const data = response.data.data || {};
        
        // Process AMU Usage Trend - ensure proper format
        const amuUsageTrend = (data.charts?.amuUsageTrend || []).map(item => ({
          _id: item._id || item.date || '',
          count: item.count || 0,
        }));

        // Process MRL Violations - ensure proper format
        const mrlViolations = (data.charts?.mrlViolations || []).map(item => ({
          _id: item._id || item.name || '',
          name: item.name || item._id || '',
          count: item.count || 0,
        }));

        setDashboardData({
          kpis: {
            totalStates: data.kpis?.totalStates || 0,
            totalFarms: data.kpis?.totalFarms || 0,
            totalVets: data.kpis?.totalVets || 0,
            totalAnimals: data.kpis?.totalAnimals || 0,
            totalAMU: data.kpis?.totalAMU || 0,
            mrlCompliance: data.kpis?.mrlCompliance || 0,
          },
          charts: {
            amuUsageTrend: amuUsageTrend,
            mrlViolations: mrlViolations,
            drugCategories: data.charts?.drugCategories || [],
            amuUsageByState: data.charts?.amuUsageByState || [],
          },
          tables: {
            statePerformance: data.tables?.statePerformance || [],
            latestReports: data.tables?.latestReports || [],
            highRiskStates: data.tables?.highRiskStates || [],
          },
          top3DrugsWithDiseases: data.top3DrugsWithDiseases || [],
        });
      } else {
        toast.error(response.data.message || 'Failed to load dashboard data');
      }
    } catch (error) {
      console.error('Dashboard load error:', error);
      const errorMessage = error.response?.data?.message || error.message || 'Failed to load dashboard data';
      toast.error(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  const loadDistrictAMUData = async () => {
    try {
      console.log('Loading district AMU data for range:', heatMapDateRange);
      const response = await adminAPI.getDistrictWiseAMU(heatMapDateRange);
      console.log('District AMU API response:', response.data);
      if (response.data.success) {
        const districts = response.data.data?.districts || [];
        console.log(`Loaded ${districts.length} districts:`, districts);
        setDistrictAMUData(districts);
      } else {
        console.error('API returned success:false', response.data);
        setDistrictAMUData([]);
      }
    } catch (error) {
      console.error('Error loading district AMU data:', error);
      console.error('Error details:', error.response?.data);
      setDistrictAMUData([]);
      // Show toast only for critical errors
      if (error.response?.status >= 500) {
        toast.error('Failed to load district AMU data');
      }
    }
  };

  const getComplianceStatus = (score) => {
    if (score >= 80) return { label: 'Good', color: 'bg-green-500' };
    if (score >= 60) return { label: 'Warning', color: 'bg-yellow-500' };
    return { label: 'Critical', color: 'bg-red-500' };
  };

  // Function to download dashboard report as CSV
  const handleDownloadReport = () => {
    try {
      const csvData = [];
      const timestamp = new Date().toISOString().split('T')[0];
      
      // 1. KPIs Section
      csvData.push('=== SUPER ADMIN DASHBOARD REPORT ===');
      csvData.push(`Generated on: ${new Date().toLocaleString()}`);
      csvData.push('');
      csvData.push('--- KEY PERFORMANCE INDICATORS (KPIs) ---');
      csvData.push('Metric,Value');
      csvData.push(`Total States Onboarded,${dashboardData.kpis.totalStates || 0}`);
      csvData.push(`Total Animals Registered,${dashboardData.kpis.totalAnimals?.toLocaleString() || 0}`);
      csvData.push(`Total AMU Usage (Last 30 Days),${dashboardData.kpis.totalAMU?.toLocaleString() || 0} ${dashboardData.kpis.totalAMUUnit || 'mg'}`);
      csvData.push(`MRL Compliance,${dashboardData.kpis.mrlCompliance?.toFixed(1) || 0}%`);
      csvData.push('');
      
      // 2. AMU Usage Trend (Last 30 Days)
      if (dashboardData.charts.amuUsageTrend && dashboardData.charts.amuUsageTrend.length > 0) {
        csvData.push('--- AMU USAGE TREND (Last 30 Days) ---');
        csvData.push('Date,Total Dosage (mg)');
        dashboardData.charts.amuUsageTrend.forEach(item => {
          csvData.push(`${item._id || item.date || 'N/A'},${item.count || 0}`);
        });
        csvData.push('');
      }
      
      // 3. MRL Violations Distribution
      if (dashboardData.charts.mrlViolations && dashboardData.charts.mrlViolations.length > 0) {
        csvData.push('--- MRL VIOLATIONS DISTRIBUTION ---');
        csvData.push('Status,Count');
        dashboardData.charts.mrlViolations.forEach(item => {
          csvData.push(`${item._id || item.name || 'N/A'},${item.count || 0}`);
        });
        csvData.push('');
      }
      
      // 4. AMU Usage by State
      if (dashboardData.charts.amuUsageByState && dashboardData.charts.amuUsageByState.length > 0) {
        csvData.push('--- AMU USAGE BY STATE (Last 30 Days) ---');
        csvData.push('State,Total Dosage (mg)');
        dashboardData.charts.amuUsageByState.forEach(item => {
          csvData.push(`${item.state || 'N/A'},${item.count || 0}`);
        });
        csvData.push('');
      }
      
      // 5. District-wise AMU Data
      if (districtAMUData && districtAMUData.length > 0) {
        csvData.push(`--- DISTRICT-WISE AMU DATA (${heatMapDateRange}) ---`);
        csvData.push('State,District,Average AMU (mg/prescription),Total Dosage (mg),Prescription Count,Usage Percentage');
        districtAMUData.forEach(item => {
          csvData.push(`${item.state || 'N/A'},${item.district || 'N/A'},${(item.averageDosageMg || item.usageScore || 0).toFixed(2)},${item.totalDosageMg || 0},${item.prescriptionCount || 0},${item.usagePercentage || 0}%`);
        });
        csvData.push('');
      }
      
      // 6. State-wise Performance Ranking
      if (dashboardData.tables.statePerformance && dashboardData.tables.statePerformance.length > 0) {
        csvData.push('--- STATE-WISE PERFORMANCE RANKING ---');
        csvData.push('State,Total Farms,Average Compliance (%),Violations');
        dashboardData.tables.statePerformance.forEach((item, index) => {
          csvData.push(`${item._id || 'N/A'},${item.totalFarms || 0},${(item.avgCompliance || 0).toFixed(1)},${item.violations || 0}`);
        });
        csvData.push('');
      }
      
      // 7. High-risk States
      if (dashboardData.tables.highRiskStates && dashboardData.tables.highRiskStates.length > 0) {
        csvData.push('--- HIGH-RISK STATES ---');
        csvData.push('State,Violations,Warnings');
        dashboardData.tables.highRiskStates.forEach(item => {
          csvData.push(`${item._id || 'N/A'},${item.violations || 0},${item.warnings || 0}`);
        });
        csvData.push('');
      }
      
      // 8. Latest State Reports
      if (dashboardData.tables.latestReports && dashboardData.tables.latestReports.length > 0) {
        csvData.push('--- LATEST FARMER PROFILE UPDATES ---');
        csvData.push('Farm Registration ID,Owner,State,District,Compliance Score (%),Last Updated');
        dashboardData.tables.latestReports.forEach(item => {
          const ownerName = item.farmerId?.name || item.fullName || 'N/A';
          const lastUpdated = item.updatedAt ? new Date(item.updatedAt).toLocaleDateString() : 'N/A';
          csvData.push(`${item.farmRegistrationId || 'N/A'},${ownerName},${item.state || 'N/A'},${item.district || 'N/A'},${(item.amuComplianceScore || 0).toFixed(1)},${lastUpdated}`);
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
      link.setAttribute('download', `super-admin-dashboard-report-${timestamp}.csv`);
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

  // Function to generate PDF summary
  const handleGenerateSummary = () => {
    try {
      const doc = new jsPDF();
      
      let yPosition = 20;
      const pageWidth = doc.internal.pageSize.getWidth();
      const margin = 20;
      const maxWidth = pageWidth - (margin * 2);
      
      // Helper function to add new page if needed
      const checkPageBreak = (requiredSpace = 20) => {
        if (yPosition + requiredSpace > doc.internal.pageSize.getHeight() - 20) {
          doc.addPage();
          yPosition = 20;
        }
      };
      
      // Helper function to add text with word wrap
      const addText = (text, fontSize = 10, isBold = false, color = [0, 0, 0]) => {
        checkPageBreak(10);
        doc.setFontSize(fontSize);
        doc.setTextColor(color[0], color[1], color[2]);
        if (isBold) {
          doc.setFont(undefined, 'bold');
        } else {
          doc.setFont(undefined, 'normal');
        }
        
        const lines = doc.splitTextToSize(text, maxWidth);
        doc.text(lines, margin, yPosition);
        yPosition += lines.length * (fontSize * 0.4) + 5;
      };
      
      // Title
      doc.setFontSize(20);
      doc.setTextColor(46, 125, 50); // Green color
      doc.setFont(undefined, 'bold');
      doc.text('SUPER ADMIN DASHBOARD SUMMARY', pageWidth / 2, yPosition, { align: 'center' });
      yPosition += 15;
      
      // Date and time
      doc.setFontSize(10);
      doc.setTextColor(100, 100, 100);
      doc.setFont(undefined, 'normal');
      doc.text(`Generated on: ${new Date().toLocaleString()}`, pageWidth / 2, yPosition, { align: 'center' });
      yPosition += 10;
      doc.text(`Date Range: ${dashboardDateRange}`, pageWidth / 2, yPosition, { align: 'center' });
      yPosition += 20;
      
      // 1. Key Performance Indicators
      addText('KEY PERFORMANCE INDICATORS', 14, true, [46, 125, 50]);
      addText(`Total States Onboarded: ${dashboardData.kpis.totalStates || 0}`, 11, true);
      addText(`Total Animals Registered: ${dashboardData.kpis.totalAnimals?.toLocaleString() || 0}`, 11);
      addText(`Total AMU Usage: ${dashboardData.kpis.totalAMU?.toLocaleString() || 0} ${dashboardData.kpis.totalAMUUnit || 'mg'}`, 11);
      addText(`MRL Compliance: ${dashboardData.kpis.mrlCompliance?.toFixed(1) || 0}%`, 11);
      yPosition += 10;
      
      // 2. AMU Usage Trend Summary
      if (dashboardData.charts.amuUsageTrend && dashboardData.charts.amuUsageTrend.length > 0) {
        addText('AMU USAGE TREND SUMMARY', 14, true, [46, 125, 50]);
        const totalUsage = dashboardData.charts.amuUsageTrend.reduce((sum, item) => sum + (item.count || 0), 0);
        const avgUsage = totalUsage / dashboardData.charts.amuUsageTrend.length;
        const maxUsage = Math.max(...dashboardData.charts.amuUsageTrend.map(item => item.count || 0));
        const minUsage = Math.min(...dashboardData.charts.amuUsageTrend.map(item => item.count || 0));
        
        addText(`Total Usage: ${totalUsage.toLocaleString()} mg`, 11);
        addText(`Average Daily Usage: ${avgUsage.toFixed(2)} mg`, 11);
        addText(`Peak Usage: ${maxUsage.toLocaleString()} mg`, 11);
        addText(`Minimum Usage: ${minUsage.toLocaleString()} mg`, 11);
        yPosition += 10;
      }
      
      // 3. MRL Violations Summary
      if (dashboardData.charts.mrlViolations && dashboardData.charts.mrlViolations.length > 0) {
        addText('MRL COMPLIANCE SUMMARY', 14, true, [46, 125, 50]);
        const passCount = dashboardData.charts.mrlViolations.find(item => item._id === 'Pass' || item.name === 'Pass')?.count || 0;
        const failCount = dashboardData.charts.mrlViolations.find(item => item._id === 'Fail (Violation)' || item.name === 'Fail (Violation)')?.count || 0;
        const totalTests = passCount + failCount;
        const complianceRate = totalTests > 0 ? ((passCount / totalTests) * 100).toFixed(2) : 100;
        
        addText(`Total Tests: ${totalTests}`, 11);
        addText(`Passed: ${passCount}`, 11);
        addText(`Failed: ${failCount}`, 11);
        addText(`Compliance Rate: ${complianceRate}%`, 11);
        yPosition += 10;
      }
      
      // 4. Top States by AMU Usage
      if (dashboardData.charts.amuUsageByState && dashboardData.charts.amuUsageByState.length > 0) {
        addText('TOP STATES BY AMU USAGE', 14, true, [46, 125, 50]);
        const topStates = [...dashboardData.charts.amuUsageByState]
          .sort((a, b) => (b.count || 0) - (a.count || 0))
          .slice(0, 5);
        
        topStates.forEach((state, index) => {
          addText(`${index + 1}. ${state.state || 'N/A'}: ${(state.count || 0).toLocaleString()} mg`, 11);
        });
        yPosition += 10;
      }
      
      // 5. Top 3 Drugs with Diseases
      if (dashboardData.top3DrugsWithDiseases && dashboardData.top3DrugsWithDiseases.length > 0) {
        addText('TOP 3 MOST USED DRUGS', 14, true, [46, 125, 50]);
        dashboardData.top3DrugsWithDiseases.forEach((drug, index) => {
          addText(`${index + 1}. ${drug.drugName}: ${drug.totalUsage} prescriptions`, 11, true);
          if (drug.diseases && drug.diseases.length > 0) {
            addText(`   Diseases: ${drug.diseases.join(', ')}`, 10);
          }
        });
        yPosition += 10;
      }
      
      // 6. State Performance Summary
      if (dashboardData.tables.statePerformance && dashboardData.tables.statePerformance.length > 0) {
        addText('STATE PERFORMANCE SUMMARY', 14, true, [46, 125, 50]);
        const topPerformers = [...dashboardData.tables.statePerformance]
          .sort((a, b) => (b.avgCompliance || 0) - (a.avgCompliance || 0))
          .slice(0, 5);
        
        topPerformers.forEach((state, index) => {
          addText(`${index + 1}. ${state._id || 'N/A'}: ${(state.avgCompliance || 0).toFixed(1)}% compliance`, 11);
        });
        yPosition += 10;
      }
      
      // 7. High-Risk States
      if (dashboardData.tables.highRiskStates && dashboardData.tables.highRiskStates.length > 0) {
        addText('HIGH-RISK STATES', 14, true, [211, 47, 47]); // Red color
        dashboardData.tables.highRiskStates.forEach((state) => {
          addText(`${state._id || 'N/A'}: ${state.violations || 0} violations, ${state.warnings || 0} warnings`, 11);
        });
        yPosition += 10;
      }
      
      // 8. District-wise AMU Summary
      if (districtAMUData && districtAMUData.length > 0) {
        addText(`DISTRICT-WISE AMU SUMMARY (${heatMapDateRange})`, 14, true, [46, 125, 50]);
        const totalDistricts = districtAMUData.length;
        const totalDistrictAMU = districtAMUData.reduce((sum, item) => sum + (item.totalCount || item.usageScore || 0), 0);
        const avgDistrictAMU = totalDistrictAMU / totalDistricts;
        
        addText(`Total Districts: ${totalDistricts}`, 11);
        addText(`Total District AMU: ${totalDistrictAMU.toLocaleString()} mg`, 11);
        addText(`Average District AMU: ${avgDistrictAMU.toFixed(2)} mg`, 11);
        
        // Top 5 districts
        const topDistricts = [...districtAMUData]
          .sort((a, b) => (b.totalCount || b.usageScore || 0) - (a.totalCount || a.usageScore || 0))
          .slice(0, 5);
        
        addText('Top 5 Districts:', 11, true);
        topDistricts.forEach((district, index) => {
          addText(`${index + 1}. ${district.district || 'N/A'}: ${(district.totalCount || district.usageScore || 0).toLocaleString()} mg`, 10);
        });
        yPosition += 10;
      }
      
      // Footer
      checkPageBreak(20);
      yPosition = doc.internal.pageSize.getHeight() - 20;
      doc.setFontSize(8);
      doc.setTextColor(150, 150, 150);
      doc.text('JEEVSARTHI - Super Admin Dashboard Summary Report', pageWidth / 2, yPosition, { align: 'center' });
      
      // Save the PDF
      const fileName = `super-admin-summary-${new Date().toISOString().split('T')[0]}.pdf`;
      doc.save(fileName);
      
      toast.success('PDF summary generated successfully!');
    } catch (error) {
      console.error('Error generating PDF summary:', error);
      toast.error('Failed to generate PDF summary. Please install jspdf: npm install jspdf');
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-bg-light dark:bg-gray-900">
        <div className="text-lg text-gray-900 dark:text-white">Loading...</div>
      </div>
    );
  }

  return (
    <div className="space-y-6 p-6 bg-bg-light dark:bg-gray-900 min-h-screen">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Super Admin Dashboard</h1>
          <p className="text-gray-600 dark:text-gray-400 mt-1">National Overview - JEEVSARTHI Admin Portal</p>
        </div>
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2">
            <label className="text-sm font-medium text-gray-700 dark:text-gray-300">Filter:</label>
            <select
              value={dashboardDateRange}
              onChange={(e) => setDashboardDateRange(e.target.value)}
              className="px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 text-sm focus:outline-none focus:ring-2 focus:ring-primary-green"
            >
              <option value="Daily">Daily</option>
              <option value="Last 7 Days">Last 7 Days</option>
              <option value="Last 30 Days">Last 30 Days</option>
              <option value="Last 90 Days">Last 90 Days</option>
              <option value="Last Year">Last Year</option>
            </select>
          </div>
          <button
            onClick={handleDownloadReport}
            className="flex items-center gap-2 px-4 py-2 bg-primary-green hover:bg-primary-green/90 text-white rounded-lg transition-colors font-medium shadow-md"
            title="Download Dashboard Report as CSV"
          >
            <Download className="w-5 h-5" />
            Download Report
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card className="p-6 bg-white dark:bg-gray-800 rounded-xl shadow-md">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-600 dark:text-gray-400 text-sm font-medium">Total States Onboarded</p>
              <p className="text-3xl font-bold text-primary-green mt-2">
                {dashboardData.kpis.totalStates || (dashboardData.charts.amuUsageByState?.length || 0)}
              </p>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                States with AMU activity
              </p>
            </div>
            <Building2 className="w-12 h-12 text-primary-green" />
          </div>
        </Card>

        <Card className="p-6 bg-gradient-to-br from-emerald-50 to-teal-50 dark:from-emerald-900/20 dark:to-teal-900/20 rounded-xl shadow-md border-2 border-emerald-200 dark:border-emerald-800">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-600 dark:text-gray-400 text-sm font-medium">Total Animals Registered</p>
              <p className="text-3xl font-bold text-emerald-600 dark:text-emerald-400 mt-2">
                {dashboardData.kpis.totalAnimals?.toLocaleString() || 0}
              </p>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                All registered livestock
              </p>
            </div>
            <PawPrint className="w-12 h-12 text-emerald-600 dark:text-emerald-400" />
          </div>
        </Card>

        <Card className="p-6 bg-gradient-to-br from-orange-50 to-red-50 dark:from-orange-900/20 dark:to-red-900/20 rounded-xl shadow-md border-2 border-orange-200 dark:border-orange-800">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-600 dark:text-gray-400 text-sm font-medium">Total AMU Usage</p>
              <p className="text-3xl font-bold text-orange-600 dark:text-orange-400 mt-2">
                {dashboardData.kpis.totalAMU?.toLocaleString() || 0} {dashboardData.kpis.totalAMUUnit || 'mg'}
              </p>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                {dashboardDateRange}
              </p>
            </div>
            <Activity className="w-12 h-12 text-orange-600 dark:text-orange-400" />
          </div>
        </Card>

        <Card className="p-6 bg-white dark:bg-gray-800 rounded-xl shadow-md">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-600 dark:text-gray-400 text-sm font-medium">MRL Compliance</p>
              <p className="text-3xl font-bold text-primary-green mt-2">
                {dashboardData.kpis.mrlCompliance?.toFixed(1) || 0}%
              </p>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                Lab test pass rate
              </p>
            </div>
            <Award className="w-12 h-12 text-primary-green" />
          </div>
        </Card>
      </div>

      {/* Charts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* AMU Usage Trend */}
        <Card className="p-6 bg-white dark:bg-gray-800 rounded-xl shadow-md">
          <h3 className="text-xl font-semibold mb-4 dark:text-white">AMU Usage Trend ({dashboardDateRange})</h3>
          {dashboardData.charts.amuUsageTrend && dashboardData.charts.amuUsageTrend.length > 0 ? (
            <ResponsiveContainer width="100%" height={300}>
              <LineChart 
                data={dashboardData.charts.amuUsageTrend.map(item => {
                  // Format date from YYYY-MM-DD to readable format
                  let formattedDate = item._id;
                  if (item._id && item._id.match(/^\d{4}-\d{2}-\d{2}$/)) {
                    try {
                      const date = new Date(item._id + 'T00:00:00');
                      formattedDate = date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
                    } catch (e) {
                      formattedDate = item._id;
                    }
                  }
                  return {
                    ...item,
                    date: formattedDate,
                    displayDate: formattedDate
                  };
                })}
              >
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis 
                  dataKey="date" 
                  tick={{ fill: 'currentColor', fontSize: 11 }}
                  angle={-45}
                  textAnchor="end"
                  height={80}
                  interval="preserveStartEnd"
                />
                <YAxis 
                  tick={{ fill: 'currentColor' }}
                  label={{ value: 'Total Dosage (mg)', angle: -90, position: 'insideLeft' }}
                />
                <Tooltip 
                  formatter={(value) => [`${value} mg`, 'Total Dosage']}
                  labelFormatter={(label) => `Date: ${label}`}
                  contentStyle={{ backgroundColor: 'rgba(255, 255, 255, 0.95)', border: '1px solid #ccc' }}
                />
                <Legend />
                <Line
                  type="monotone"
                  dataKey="count"
                  stroke="#2E7D32"
                  strokeWidth={2}
                  name="AMU Usage"
                  dot={{ fill: '#2E7D32', r: 4 }}
                  activeDot={{ r: 6 }}
                />
              </LineChart>
            </ResponsiveContainer>
          ) : (
            <div className="flex items-center justify-center h-[300px] text-gray-500 dark:text-gray-400">
              <div className="text-center">
                <p>No AMU usage data available</p>
                <p className="text-sm mt-2">Data will appear here once treatments are recorded</p>
              </div>
            </div>
          )}
        </Card>

        {/* MRL Violations Pie Chart */}
        <Card className="p-6 bg-white dark:bg-gray-800 rounded-xl shadow-md">
          <h3 className="text-xl font-semibold mb-4 dark:text-white">MRL Violations Distribution</h3>
          {dashboardData.charts.mrlViolations && dashboardData.charts.mrlViolations.length > 0 && 
           dashboardData.charts.mrlViolations.some(item => item.count > 0) ? (
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={dashboardData.charts.mrlViolations.filter(item => item.count > 0)}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={({ _id, percent, count }) => 
                    count > 0 ? `${_id}: ${count} (${(percent * 100).toFixed(1)}%)` : ''
                  }
                  outerRadius={100}
                  fill="#8884d8"
                  dataKey="count"
                >
                  {dashboardData.charts.mrlViolations
                    .filter(item => item.count > 0)
                    .map((entry, index) => (
                      <Cell 
                        key={`cell-${index}`} 
                        fill={entry._id === 'Fail (Violation)' || entry._id === 'fail' ? '#D32F2F' : '#4CAF50'} 
                      />
                    ))}
                </Pie>
                <Tooltip 
                  formatter={(value, name, props) => [
                    `${value} tests`,
                    props.payload._id || props.payload.name || 'Unknown'
                  ]}
                />
                <Legend 
                  formatter={(value, entry) => {
                    const data = dashboardData.charts.mrlViolations.find(item => 
                      item._id === value || item.name === value
                    );
                    return `${value} (${data?.count || 0})`;
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
          ) : (
            <div className="flex items-center justify-center h-[300px] text-gray-500 dark:text-gray-400">
              <div className="text-center">
                <p>No MRL test data available</p>
                <p className="text-sm mt-2">Lab test results will appear here once tests are conducted</p>
              </div>
            </div>
          )}
        </Card>
      </div>

      {/* AMU Usage by State - Full Width Bar Chart */}
      <Card className="p-6 bg-white dark:bg-gray-800 rounded-xl shadow-md">
        <h3 className="text-xl font-semibold mb-4 dark:text-white">AMU Usage by State</h3>
        {dashboardData.charts.amuUsageByState && dashboardData.charts.amuUsageByState.length > 0 ? (
          <ResponsiveContainer width="100%" height={500}>
            <BarChart data={dashboardData.charts.amuUsageByState}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis 
                dataKey="state" 
                angle={-45} 
                textAnchor="end" 
                height={100}
                tick={{ fill: 'currentColor', fontSize: 12 }}
              />
              <YAxis 
                tick={{ fill: 'currentColor', fontSize: 12 }}
                label={{ value: 'Total Dosage (mg)', angle: -90, position: 'insideLeft', style: { fontSize: 14 } }}
              />
              <Tooltip 
                formatter={(value) => [`${value} mg`, 'Total Dosage']}
                labelFormatter={(label) => `State: ${label}`}
                contentStyle={{ backgroundColor: 'rgba(255, 255, 255, 0.95)', border: '1px solid #ccc', fontSize: 14 }}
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
          <div className="flex items-center justify-center h-[500px] bg-gray-100 dark:bg-gray-700 rounded-lg">
            <div className="text-center">
              <MapPin className="w-16 h-16 text-gray-400 dark:text-gray-500 mx-auto mb-2" />
              <p className="text-gray-500 dark:text-gray-400">No AMU usage data available</p>
              <p className="text-sm text-gray-400 dark:text-gray-500 mt-1">
                Shows AMU usage intensity across Indian states
              </p>
            </div>
          </div>
        )}
      </Card>

      {/* Top 3 Most Used Drugs with Diseases Card */}
      <Card className="p-6 bg-white dark:bg-gray-800 rounded-xl shadow-md">
        <div className="flex items-center gap-3 mb-4">
          <Pill className="w-6 h-6 text-primary-green" />
          <h3 className="text-xl font-semibold dark:text-white">Top 3 Most Used Drugs & Their Diseases</h3>
        </div>
        {dashboardData.top3DrugsWithDiseases && dashboardData.top3DrugsWithDiseases.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {dashboardData.top3DrugsWithDiseases.map((drug, index) => (
              <div
                key={index}
                className="p-4 bg-gradient-to-br from-blue-50 to-indigo-50 dark:from-blue-900/20 dark:to-indigo-900/20 rounded-lg border border-blue-200 dark:border-blue-800"
              >
                <div className="flex items-center gap-2 mb-3">
                  <div className="flex items-center justify-center w-8 h-8 rounded-full bg-primary-green text-white font-bold text-sm">
                    {drug.rank}
                  </div>
                  <h4 className="font-bold text-lg text-gray-900 dark:text-white">{drug.drugName}</h4>
                </div>
                <div className="mb-2">
                  <p className="text-xs text-gray-600 dark:text-gray-400 mb-1">Total Usage:</p>
                  <p className="text-sm font-semibold text-primary-green">{drug.totalUsage} prescriptions</p>
                </div>
                <div>
                  <p className="text-xs text-gray-600 dark:text-gray-400 mb-2">Used For (Diseases):</p>
                  <div className="flex flex-wrap gap-1">
                    {drug.diseases && drug.diseases.length > 0 ? (
                      drug.diseases.map((disease, idx) => (
                        <Badge
                          key={idx}
                          className="text-xs bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200 border-blue-300 dark:border-blue-700"
                        >
                          {disease}
                        </Badge>
                      ))
                    ) : (
                      <span className="text-xs text-gray-500 dark:text-gray-400">No disease data available</span>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="flex items-center justify-center h-[200px] text-gray-500 dark:text-gray-400">
            <div className="text-center">
              <Pill className="w-16 h-16 mx-auto mb-2 text-gray-400 dark:text-gray-500" />
              <p>No drug usage data available</p>
              <p className="text-sm mt-2">Data will appear here once prescriptions are recorded</p>
            </div>
          </div>
        )}
      </Card>

      {/* India Heat Map Section - Full Width */}
      <Card className="p-6 bg-white dark:bg-gray-800 rounded-xl shadow-md">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-xl font-semibold dark:text-white">state-wise Heat Map(India)</h3>
          <select
            value={heatMapDateRange}
            onChange={(e) => setHeatMapDateRange(e.target.value)}
            className="px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 text-sm focus:outline-none focus:ring-2 focus:ring-primary-green"
          >
            <option value="Last 7 Days">Last 7 Days</option>
            <option value="Last 30 Days">Last 30 Days</option>
            <option value="Last 90 Days">Last 90 Days</option>
            <option value="Last Year">Last Year</option>
          </select>
        </div>
        <IndiaHeatMap 
          districtData={districtAMUData} 
          dateRange={heatMapDateRange}
        />
      </Card>

      {/* Tables Section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* State-wise Performance Ranking */}
        <Card className="p-6 bg-white dark:bg-gray-800 rounded-xl shadow-md">
          <h3 className="text-xl font-semibold mb-4 dark:text-white">State-wise Performance Ranking</h3>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Rank</TableHead>
                  <TableHead>State</TableHead>
                  <TableHead>Total Farms</TableHead>
                  <TableHead>Avg Compliance</TableHead>
                  <TableHead>Violations</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {dashboardData.tables.statePerformance && dashboardData.tables.statePerformance.length > 0 ? (
                  dashboardData.tables.statePerformance.map((state, index) => {
                    const status = getComplianceStatus(state.avgCompliance || 0);
                    return (
                      <TableRow key={state._id || index}>
                        <TableCell>
                          <Award className={`w-5 h-5 ${index < 3 ? 'text-yellow-500' : 'text-gray-400'}`} />
                        </TableCell>
                        <TableCell className="font-medium">{state._id || 'N/A'}</TableCell>
                        <TableCell>{state.totalFarms || 0}</TableCell>
                        <TableCell>
                          <Badge className={status.color}>{status.label}</Badge>
                        </TableCell>
                        <TableCell>
                          <span className="text-red-600 font-semibold">
                            {state.violations || 0}
                          </span>
                        </TableCell>
                      </TableRow>
                    );
                  })
                ) : (
                  <TableRow>
                    <TableCell colSpan={5} className="text-center text-gray-500 dark:text-gray-400 py-8">
                      No state performance data available
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
        </Card>

        {/* High-risk States */}
        <Card className="p-6 bg-white dark:bg-gray-800 rounded-xl shadow-md">
          <h3 className="text-xl font-semibold mb-4 dark:text-white flex items-center gap-2">
            <AlertTriangle className="w-5 h-5 text-danger-red" />
            High-risk States
          </h3>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>State</TableHead>
                  <TableHead>Violations</TableHead>
                  <TableHead>Warnings</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {dashboardData.tables.highRiskStates && dashboardData.tables.highRiskStates.length > 0 ? (
                  dashboardData.tables.highRiskStates.map((state, index) => (
                    <TableRow key={state._id || index}>
                      <TableCell className="font-medium">{state._id || 'N/A'}</TableCell>
                      <TableCell>
                        <span className="text-red-600 font-semibold">{state.violations || 0}</span>
                      </TableCell>
                      <TableCell>
                        <span className="text-yellow-600 font-semibold">{state.warnings || 0}</span>
                      </TableCell>
                      <TableCell>
                        <Badge className="bg-danger-red text-white">Critical</Badge>
                      </TableCell>
                    </TableRow>
                  ))
                ) : (
                  <TableRow>
                    <TableCell colSpan={4} className="text-center text-gray-500 dark:text-gray-400 py-8">
                      No high-risk states found
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
        </Card>
      </div>

      {/* Latest State Reports */}
      <Card className="p-6 bg-white dark:bg-gray-800 rounded-xl shadow-md">
        <h3 className="text-xl font-semibold mb-4 dark:text-white flex items-center gap-2">
          <FileText className="w-5 h-5 text-primary-green" />
          Latest State Reports
        </h3>
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Farm Name</TableHead>
                <TableHead>Owner</TableHead>
                <TableHead>State</TableHead>
                <TableHead>District</TableHead>
                <TableHead>Compliance Score</TableHead>
                <TableHead>Last Updated</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {dashboardData.tables.latestReports && dashboardData.tables.latestReports.length > 0 ? (
                dashboardData.tables.latestReports.slice(0, 5).map((report, index) => {
                  const status = getComplianceStatus(report.amuComplianceScore || 0);
                  return (
                    <TableRow key={report._id || index}>
                      <TableCell className="font-medium">
                        {report.farmRegistrationId || 'N/A'}
                      </TableCell>
                      <TableCell>
                        {report.farmerId?.name || report.fullName || 'N/A'}
                      </TableCell>
                      <TableCell>{report.state || 'N/A'}</TableCell>
                      <TableCell>{report.district || 'N/A'}</TableCell>
                      <TableCell>
                        <Badge className={status.color}>
                          {report.amuComplianceScore?.toFixed(1) || 'N/A'}%
                        </Badge>
                      </TableCell>
                      <TableCell>
                        {report.updatedAt ? new Date(report.updatedAt).toLocaleDateString() : 'N/A'}
                      </TableCell>
                    </TableRow>
                  );
                })
              ) : (
                <TableRow>
                  <TableCell colSpan={6} className="text-center text-gray-500 dark:text-gray-400 py-8">
                    No recent reports available
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>
      </Card>

      {/* Summarize Button */}
      <div className="flex justify-center mt-8 mb-6">
        <button
          onClick={handleGenerateSummary}
          className="flex items-center gap-3 px-8 py-4 bg-gradient-to-r from-[#2E7D32] to-[#1B5E20] hover:from-[#2E7D32]/90 hover:to-[#1B5E20]/90 text-white rounded-xl transition-all font-semibold text-lg shadow-lg hover:shadow-xl transform hover:scale-105"
          title="Generate PDF Summary Report"
        >
          <FileDown className="w-6 h-6" />
          Summarize Dashboard Data (PDF)
        </button>
      </div>
    </div>
  );
};

export default SuperAdminDashboard;

