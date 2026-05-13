import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { adminAPI } from '../../services/api';
import { toast } from 'react-hot-toast';
import { 
  Download, 
  AlertTriangle, 
  CheckCircle, 
  Hourglass, 
  FlaskConical,
  MapPin,
  Table as TableIcon
} from 'lucide-react';
import { Card } from '../../components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../../components/ui/table';
import IndiaMap from '../../components/IndiaMap';

const MRLComplianceOverview = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('map');
  const [filters, setFilters] = useState({
    dateRange: 'Last 30 Days',
    species: 'All Species',
  });

  const [dashboardData, setDashboardData] = useState({
    kpis: {
      totalSamples: 0,
      compliantPercentage: 0,
      violations: 0,
      pendingActions: 0,
    },
    complianceByRegion: [],
    complianceBySpecies: [],
    nonCompliantFarms: [],
    mapViolationData: [],
  });

  useEffect(() => {
    loadDashboardData();
  }, [filters]);

  const loadDashboardData = async () => {
    try {
      setLoading(true);
      const response = await adminAPI.getMRLComplianceOverview(filters);
      if (response.data.success) {
        const data = response.data.data || {};
        setDashboardData({
          kpis: {
            totalSamples: data.kpis?.totalSamples || 0,
            compliantPercentage: data.kpis?.compliantPercentage || 0,
            violations: data.kpis?.violations || 0,
            pendingActions: data.kpis?.pendingActions || 0,
          },
          complianceByRegion: data.complianceByRegion || [],
          complianceBySpecies: data.complianceBySpecies || [],
          nonCompliantFarms: data.nonCompliantFarms || [],
          mapViolationData: data.mapViolationData || [],
        });
      } else {
        toast.error(response.data.message || 'Failed to load MRL compliance data');
      }
    } catch (error) {
      console.error('MRL compliance load error:', error);
      const errorMessage = error.response?.data?.message || error.message || 'Failed to load MRL compliance data';
      toast.error(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  const handleExportCSV = () => {
    // Convert non-compliant farms to CSV
    const headers = ['Farm Name', 'Farmer Name', 'District', 'Failed Drug', 'MRL Value', 'MRL Limit', 'Last Test Date'];
    const rows = dashboardData.nonCompliantFarms.map(farm => [
      farm.farmName,
      farm.farmerName,
      farm.district,
      farm.failedDrug,
      farm.mrlValue,
      farm.mrlLimit,
      farm.lastTestDate,
    ]);

    const csvContent = [
      headers.join(','),
      ...rows.map(row => row.join(','))
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `mrl-non-compliant-farms-${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    window.URL.revokeObjectURL(url);
    toast.success('CSV exported successfully');
  };

  // Function to download comprehensive MRL Compliance report as CSV
  const handleDownloadReport = () => {
    try {
      const csvData = [];
      const timestamp = new Date().toISOString().split('T')[0];
      
      // 1. Report Header
      csvData.push('=== MRL COMPLIANCE OVERVIEW REPORT ===');
      csvData.push(`Generated on: ${new Date().toLocaleString()}`);
      csvData.push(`Date Range: ${filters.dateRange}`);
      csvData.push(`Species Filter: ${filters.species}`);
      csvData.push('');
      
      // 2. Summary Statistics (KPIs)
      csvData.push('--- SUMMARY STATISTICS ---');
      csvData.push('Metric,Value');
      csvData.push(`Total Samples Tested,${dashboardData.kpis.totalSamples.toLocaleString()}`);
      csvData.push(`MRL Compliant (%),${dashboardData.kpis.compliantPercentage}%`);
      csvData.push(`MRL Violations (This Month),${dashboardData.kpis.violations}`);
      csvData.push(`Pending Actions,${dashboardData.kpis.pendingActions}`);
      csvData.push('');
      
      // 3. MRL Violations by State
      if (dashboardData.mapViolationData && dashboardData.mapViolationData.length > 0) {
        csvData.push('--- MRL VIOLATIONS BY STATE ---');
        csvData.push('State,Total Tests,Passed Tests,Failed Tests,Violation Rate (%),Risk Level');
        dashboardData.mapViolationData.forEach(item => {
          const passedTests = (item.totalTests || 0) - (item.failedTests || 0);
          csvData.push(`${item.state || 'N/A'},${item.totalTests || 0},${passedTests},${item.failedTests || 0},${item.violationRate || 0}%,${item.riskLevel || 'low'}`);
        });
        csvData.push('');
      }
      
      // 4. Compliance by Species & Drug
      if (dashboardData.complianceBySpecies && dashboardData.complianceBySpecies.length > 0) {
        csvData.push('--- COMPLIANCE BY SPECIES & DRUG ---');
        csvData.push('Species,Compliant (%),Oxytetracycline (%),Enrofloxacin (%),Others (%),Violations (%)');
        dashboardData.complianceBySpecies.forEach(item => {
          csvData.push(`${item.species || 'N/A'},${item.compliant || 0}%,${item.oxytetracycline || 0}%,${item.enrofloxacin || 0}%,${item.others || 0}%,${item.violations || 0}%`);
        });
        csvData.push('');
      }
      
      // 5. Non-Compliant Farms List
      if (dashboardData.nonCompliantFarms && dashboardData.nonCompliantFarms.length > 0) {
        csvData.push('--- NON-COMPLIANT FARMS LIST ---');
        csvData.push('Farm Name,Farmer Name,District,Failed Drug,MRL Value,MRL Limit,Last Test Date');
        dashboardData.nonCompliantFarms.forEach(farm => {
          csvData.push(`"${farm.farmName || 'N/A'}",${farm.farmerName || 'N/A'},${farm.district || 'N/A'},${farm.failedDrug || 'N/A'},${farm.mrlValue || 'N/A'},${farm.mrlLimit || 'N/A'},${farm.lastTestDate || 'N/A'}`);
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
      link.setAttribute('download', `mrl-compliance-report-${timestamp}.csv`);
      link.style.visibility = 'hidden';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      
      toast.success('MRL Compliance report downloaded successfully!');
    } catch (error) {
      console.error('Error downloading report:', error);
      toast.error('Failed to download MRL Compliance report');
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
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4 mb-6">
        <h1 className="text-3xl md:text-4xl font-black text-gray-900 dark:text-gray-50 leading-tight tracking-tight">
          MRL Compliance Overview
        </h1>
        
        <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-center">
          {/* Download Report Button */}
          <button
            onClick={handleDownloadReport}
            className="flex items-center gap-2 px-4 py-2 bg-primary-green hover:bg-primary-green/90 text-white rounded-lg transition-colors font-medium shadow-md whitespace-nowrap"
            title="Download MRL Compliance Report as CSV"
          >
            <Download className="w-5 h-5" />
            Download Report
          </button>
          
          {/* Filters */}
          <div className="flex gap-2 sm:gap-3 overflow-x-auto pb-2">
          <select
            value={filters.dateRange}
            onChange={(e) => setFilters({ ...filters, dateRange: e.target.value })}
            className="flex h-9 shrink-0 items-center justify-center gap-x-2 rounded-lg bg-white dark:bg-gray-800/50 dark:border dark:border-gray-700 shadow-sm pl-3 pr-2 text-gray-700 dark:text-gray-300 text-sm font-medium border border-gray-200"
          >
            <option value="all">All Time</option>
            <option value="today">Today</option>
            <option value="Last 7 Days">Last 7 Days</option>
            <option value="Last 30 Days">Last 30 Days</option>
            <option value="This Month">This Month</option>
            <option value="Last 90 Days">Last 90 Days</option>
            <option value="Last Year">Last Year</option>
          </select>
          
          <select
            value={filters.species}
            onChange={(e) => setFilters({ ...filters, species: e.target.value })}
            className="flex h-9 shrink-0 items-center justify-center gap-x-2 rounded-lg bg-white dark:bg-gray-800/50 dark:border dark:border-gray-700 shadow-sm pl-3 pr-2 text-gray-700 dark:text-gray-300 text-sm font-medium border border-gray-200"
          >
            <option>All Species</option>
            <option>Cattle</option>
            <option>Poultry</option>
            <option>Swine</option>
            <option>Goat/Sheep</option>
          </select>
          </div>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card className="p-5 bg-white dark:bg-gray-800/50 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700">
          <div className="flex items-center justify-between mb-3">
            <p className="text-gray-600 dark:text-gray-300 text-base font-medium">Total Samples Tested</p>
            <div className="flex items-center justify-center size-8 rounded-full bg-blue-500/10 text-blue-500">
              <FlaskConical className="w-5 h-5" />
            </div>
          </div>
          <p className="text-gray-900 dark:text-gray-50 text-3xl font-bold leading-tight">
            {dashboardData.kpis.totalSamples.toLocaleString()}
          </p>
        </Card>

        <Card className="p-5 bg-white dark:bg-gray-800/50 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700">
          <div className="flex items-center justify-between mb-3">
            <p className="text-gray-600 dark:text-gray-300 text-base font-medium">MRL Compliant (%)</p>
            <div className="flex items-center justify-center size-8 rounded-full bg-green-500/10 text-green-500">
              <CheckCircle className="w-5 h-5" />
            </div>
          </div>
          <p className="text-green-500 text-3xl font-bold leading-tight">
            {dashboardData.kpis.compliantPercentage}%
          </p>
        </Card>

        <Card className="p-5 bg-white dark:bg-gray-800/50 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700">
          <div className="flex items-center justify-between mb-3">
            <p className="text-gray-600 dark:text-gray-300 text-base font-medium">MRL Violations (This Month)</p>
            <div className="flex items-center justify-center size-8 rounded-full bg-red-500/10 text-red-500">
              <AlertTriangle className="w-5 h-5" />
            </div>
          </div>
          <p className="text-red-500 text-3xl font-bold leading-tight">
            {dashboardData.kpis.violations}
          </p>
        </Card>

        <Card className="p-5 bg-white dark:bg-gray-800/50 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700">
          <div className="flex items-center justify-between mb-3">
            <p className="text-gray-600 dark:text-gray-300 text-base font-medium">Pending Actions</p>
            <div className="flex items-center justify-center size-8 rounded-full bg-yellow-500/10 text-yellow-600 dark:text-yellow-500">
              <Hourglass className="w-5 h-5" />
            </div>
          </div>
          <p className="text-gray-900 dark:text-gray-50 text-3xl font-bold leading-tight">
            {dashboardData.kpis.pendingActions}
          </p>
        </Card>
      </div>

      {/* Compliance by Region & Species */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        {/* Compliance by Region */}
        <div className="lg:col-span-3 bg-white dark:bg-gray-800/50 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 p-6">
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-gray-900 dark:text-gray-100 text-lg font-bold">Compliance by Region</h2>
            <div className="flex items-center gap-2 p-1 rounded-lg bg-gray-100 dark:bg-gray-900/50">
              <button
                onClick={() => setActiveTab('map')}
                className={`px-3 py-1 text-sm font-semibold rounded-md transition-colors ${
                  activeTab === 'map'
                    ? 'bg-white dark:bg-gray-700 text-primary dark:text-gray-50 shadow-sm'
                    : 'text-gray-600 dark:text-gray-300'
                }`}
              >
                <MapPin className="w-4 h-4 inline mr-1" />
                Map
              </button>
              <button
                onClick={() => setActiveTab('table')}
                className={`px-3 py-1 text-sm font-medium rounded-md transition-colors ${
                  activeTab === 'table'
                    ? 'bg-white dark:bg-gray-700 text-primary dark:text-gray-50 shadow-sm'
                    : 'text-gray-600 dark:text-gray-300'
                }`}
              >
                <TableIcon className="w-4 h-4 inline mr-1" />
                Table
              </button>
            </div>
          </div>

          {activeTab === 'map' ? (
            dashboardData.mapViolationData && dashboardData.mapViolationData.length > 0 ? (
              <div className="aspect-[16/10] bg-gray-100 dark:bg-gray-800 rounded-lg overflow-hidden">
                <IndiaMap 
                  violationData={dashboardData.mapViolationData}
                  onStateClick={(stateName, data) => {
                    toast.success(`Clicked on ${stateName}: ${data?.violationRate || 0}% violation rate`);
                  }}
                />
              </div>
            ) : (
              <div className="aspect-[16/10] flex items-center justify-center bg-gray-100 dark:bg-gray-800 rounded-lg">
                <div className="text-center text-gray-500 dark:text-gray-400">
                  <MapPin className="w-16 h-16 mx-auto mb-2 text-gray-400" />
                  <p>No MRL violation data available</p>
                  <p className="text-sm mt-2">Lab test results will appear here once tests are conducted</p>
                </div>
              </div>
            )
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>State</TableHead>
                    <TableHead>Total Tests</TableHead>
                    <TableHead>Violations</TableHead>
                    <TableHead>Violation Rate</TableHead>
                    <TableHead>Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {dashboardData.mapViolationData && dashboardData.mapViolationData.length > 0 ? (
                    dashboardData.mapViolationData.map((state, index) => {
                      const getStatusBadge = (riskLevel) => {
                        switch (riskLevel) {
                          case 'high':
                            return <span className="px-2 py-1 bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200 rounded-full text-xs font-semibold">High Risk</span>;
                          case 'medium':
                            return <span className="px-2 py-1 bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-200 rounded-full text-xs font-semibold">Medium Risk</span>;
                          default:
                            return <span className="px-2 py-1 bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200 rounded-full text-xs font-semibold">Low Risk</span>;
                        }
                      };
                      return (
                        <TableRow key={index}>
                          <TableCell className="font-medium dark:text-white">{state.state || 'Unknown'}</TableCell>
                          <TableCell className="dark:text-gray-300">{state.totalTests || 0}</TableCell>
                          <TableCell className="text-red-600 dark:text-red-400 font-semibold">{state.failedTests || 0}</TableCell>
                          <TableCell className="dark:text-gray-300">{state.violationRate || 0}%</TableCell>
                          <TableCell>{getStatusBadge(state.riskLevel || 'low')}</TableCell>
                        </TableRow>
                      );
                    })
                  ) : (
                    <TableRow>
                      <TableCell colSpan={5} className="text-center text-gray-500 dark:text-gray-400 py-8">
                        No compliance data available
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </div>
          )}
        </div>

        {/* Compliance by Species & Drug */}
        <div className="lg:col-span-2 bg-white dark:bg-gray-800/50 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 p-6">
          <h2 className="text-gray-900 dark:text-gray-100 text-lg font-bold mb-4">Compliance by Species & Drug</h2>
          <div className="flex flex-col gap-4 min-h-[300px]">
            {dashboardData.complianceBySpecies && dashboardData.complianceBySpecies.length > 0 ? (
              dashboardData.complianceBySpecies.map((species, index) => (
                <div key={index} className="flex flex-col gap-1.5">
                  <div className="flex justify-between text-sm">
                    <span className="font-medium text-gray-700 dark:text-gray-300">{species.species}</span>
                    <span className="font-semibold text-gray-800 dark:text-gray-200">{species.compliant}%</span>
                  </div>
                  <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-4 overflow-hidden flex">
                    <div className="bg-green-500" style={{ width: `${species.oxytetracycline}%` }} title="Oxytetracycline"></div>
                    <div className="bg-green-400" style={{ width: `${species.enrofloxacin}%` }} title="Enrofloxacin"></div>
                    <div className="bg-green-300" style={{ width: `${species.others}%` }} title="Others"></div>
                    {species.violations > 0 && (
                      <div className="bg-red-500" style={{ width: `${species.violations}%` }} title="Violations"></div>
                    )}
                  </div>
                </div>
              ))
            ) : (
              <div className="flex items-center justify-center h-[300px] text-gray-500 dark:text-gray-400">
                <div className="text-center">
                  <p>No species compliance data available</p>
                  <p className="text-sm mt-2">Data will appear here once lab tests are conducted</p>
                </div>
              </div>
            )}
            
            <div className="flex-grow"></div>
            
            <div className="flex items-center gap-4 text-xs text-gray-600 dark:text-gray-400 flex-wrap">
              <div className="flex items-center gap-2">
                <div className="size-3 rounded-sm bg-green-500"></div>
                <span>Oxytetracycline</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="size-3 rounded-sm bg-green-400"></div>
                <span>Enrofloxacin</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="size-3 rounded-sm bg-green-300"></div>
                <span>Others</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Non-Compliant Farms List */}
      <Card className="p-4 sm:p-6 bg-white dark:bg-gray-800/50 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700">
        <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center mb-4 gap-3">
          <h2 className="text-gray-900 dark:text-gray-100 text-lg font-bold">Non-Compliant Farms List</h2>
          <button
            onClick={handleExportCSV}
            className="flex items-center justify-center gap-2 h-9 px-4 text-sm font-semibold rounded-lg bg-primary text-white hover:bg-primary/90 whitespace-nowrap"
          >
            <Download className="w-4 h-4" />
            <span>Export to CSV</span>
          </button>
        </div>

        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Farm Name</TableHead>
                <TableHead>Farmer Name</TableHead>
                <TableHead>District</TableHead>
                <TableHead>Failed Drug</TableHead>
                <TableHead>MRL Value vs Limit</TableHead>
                <TableHead>Last Test Date</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {dashboardData.nonCompliantFarms && dashboardData.nonCompliantFarms.length > 0 ? (
                dashboardData.nonCompliantFarms.map((farm, index) => (
                  <TableRow key={index} className="hover:bg-gray-50 dark:hover:bg-gray-900/40">
                    <TableCell className="font-medium dark:text-white">{farm.farmName}</TableCell>
                    <TableCell className="dark:text-gray-300">{farm.farmerName}</TableCell>
                    <TableCell className="dark:text-gray-300">{farm.district}</TableCell>
                    <TableCell className="dark:text-gray-300">{farm.failedDrug}</TableCell>
                    <TableCell className="dark:text-gray-300">
                      <span className="font-semibold text-red-500">{farm.mrlValue}</span> / {farm.mrlLimit} mg/kg
                    </TableCell>
                    <TableCell className="dark:text-gray-300">{farm.lastTestDate}</TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-2">
                        <button className="px-2 py-1 text-xs font-semibold rounded-md bg-primary/10 text-primary hover:bg-primary/20">
                          View Details
                        </button>
                        <button className="px-2 py-1 text-xs font-semibold rounded-md bg-yellow-500/10 text-yellow-600 dark:text-yellow-500 hover:bg-yellow-500/20">
                          Issue Notice
                        </button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              ) : (
                <TableRow>
                  <TableCell colSpan={7} className="text-center text-gray-500 dark:text-gray-400 py-8">
                    No non-compliant farms found
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>
      </Card>
    </div>
  );
};

export default MRLComplianceOverview;

