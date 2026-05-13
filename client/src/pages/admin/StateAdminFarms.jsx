import { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { adminAPI } from '../../services/api';
import { toast } from 'react-hot-toast';
import { MapPin, Search, Users, Activity } from 'lucide-react';
import { Card } from '../../components/ui/card';
import { Input } from '../../components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../../components/ui/table';
import { Badge } from '../../components/ui/badge';

const StateAdminFarms = () => {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [farms, setFarms] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterDistrict, setFilterDistrict] = useState('');
  const [filterCompliance, setFilterCompliance] = useState('');
  const [districts, setDistricts] = useState([]);
  const [summaryStats, setSummaryStats] = useState({
    totalFarms: 0,
    totalAnimals: 0,
    goodCompliance: 0,
    warningCompliance: 0,
    criticalCompliance: 0,
  });

  useEffect(() => {
    loadFarms();
  }, [searchTerm, filterDistrict, filterCompliance]);

  useEffect(() => {
    // Load all districts from state on initial load (without filters)
    loadAllDistricts();
  }, []);

  useEffect(() => {
    calculateSummaryStats();
  }, [farms]);

  const loadAllDistricts = async () => {
    try {
      // Get all farms in state (without district filter) to extract all districts
      const response = await adminAPI.getFarmsList({});
      if (response.data.success) {
        const uniqueDistricts = [...new Set(response.data.data.map(farm => farm.district).filter(Boolean))].sort();
        setDistricts(uniqueDistricts);
      }
    } catch (error) {
      console.error('Error loading districts:', error);
    }
  };

  const loadFarms = async () => {
    try {
      setLoading(true);
      const response = await adminAPI.getFarmsList({
        search: searchTerm,
        district: filterDistrict,
        compliance: filterCompliance,
      });
      if (response.data.success) {
        setFarms(response.data.data);
      }
    } catch (error) {
      toast.error('Failed to load farms');
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const calculateSummaryStats = () => {
    const stats = {
      totalFarms: farms.length,
      totalAnimals: farms.reduce((sum, farm) => sum + (farm.totalAnimals || 0), 0),
      goodCompliance: 0,
      warningCompliance: 0,
      criticalCompliance: 0,
    };

    farms.forEach((farm) => {
      const score = farm.amuComplianceScore || 0;
      if (score >= 80) {
        stats.goodCompliance++;
      } else if (score >= 60) {
        stats.warningCompliance++;
      } else {
        stats.criticalCompliance++;
      }
    });

    setSummaryStats(stats);
  };

  const getComplianceStatus = (score) => {
    if (score >= 80) return { label: 'Good', color: 'bg-green-500' };
    if (score >= 60) return { label: 'Warning', color: 'bg-yellow-500' };
    return { label: 'Critical', color: 'bg-red-500' };
  };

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
          {/* Page Heading */}
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h1 className="text-3xl font-bold leading-tight tracking-tight text-[#111827] dark:text-white flex items-center gap-3">
                <MapPin className="w-8 h-8 text-[#135bec]" />
                Farms in State
              </h1>
              <p className="text-gray-600 dark:text-gray-400 mt-1">
                View and manage all registered farms in your state
              </p>
            </div>
          </div>

          {/* Summary Cards */}
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-5">
            <Card className="flex flex-col gap-2 rounded-xl bg-white dark:bg-[#1b2537] p-6 border border-[#e5e7eb] dark:border-[#313b4f]">
              <p className="text-sm font-medium text-[#6b7280] dark:text-[#9ca3af]">Total Farms</p>
              <p className="text-3xl font-bold tracking-tight text-[#111827] dark:text-white">
                {summaryStats.totalFarms.toLocaleString()}
              </p>
            </Card>

            <Card className="flex flex-col gap-2 rounded-xl bg-white dark:bg-[#1b2537] p-6 border border-[#e5e7eb] dark:border-[#313b4f]">
              <p className="text-sm font-medium text-[#6b7280] dark:text-[#9ca3af]">Total Animals</p>
              <p className="text-3xl font-bold tracking-tight text-[#111827] dark:text-white">
                {summaryStats.totalAnimals.toLocaleString()}
              </p>
            </Card>

            <Card className="flex flex-col gap-2 rounded-xl bg-white dark:bg-[#1b2537] p-6 border border-[#e5e7eb] dark:border-[#313b4f]">
              <p className="text-sm font-medium text-[#6b7280] dark:text-[#9ca3af]">Good Compliance</p>
              <p className="text-3xl font-bold tracking-tight text-[#2E7D32]">
                {summaryStats.goodCompliance}
              </p>
            </Card>

            <Card className="flex flex-col gap-2 rounded-xl bg-white dark:bg-[#1b2537] p-6 border border-[#e5e7eb] dark:border-[#313b4f]">
              <p className="text-sm font-medium text-[#6b7280] dark:text-[#9ca3af]">Warning</p>
              <p className="text-3xl font-bold tracking-tight text-[#FFC107]">
                {summaryStats.warningCompliance}
              </p>
            </Card>

            <Card className="flex flex-col gap-2 rounded-xl bg-white dark:bg-[#1b2537] p-6 border border-[#e5e7eb] dark:border-[#313b4f]">
              <p className="text-sm font-medium text-[#6b7280] dark:text-[#9ca3af]">Critical</p>
              <p className="text-3xl font-bold tracking-tight text-[#D32F2F]">
                {summaryStats.criticalCompliance}
              </p>
            </Card>
          </div>

          {/* Filters */}
          <Card className="p-4 bg-white dark:bg-[#1b2537] rounded-xl border border-[#e5e7eb] dark:border-[#313b4f]">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                <Input
                  placeholder="Search farms, owner, or registration ID..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10 rounded-xl"
                />
              </div>
              <select
                value={filterDistrict}
                onChange={(e) => setFilterDistrict(e.target.value)}
                className="flex h-10 w-full rounded-xl border border-[#e5e7eb] dark:border-[#313b4f] bg-white dark:bg-[#1b2537] text-[#111827] dark:text-white px-3 py-2 text-sm"
              >
                <option value="">All Districts</option>
                {districts.map((district) => (
                  <option key={district} value={district}>
                    {district}
                  </option>
                ))}
              </select>
              <select
                value={filterCompliance}
                onChange={(e) => setFilterCompliance(e.target.value)}
                className="flex h-10 w-full rounded-xl border border-[#e5e7eb] dark:border-[#313b4f] bg-white dark:bg-[#1b2537] text-[#111827] dark:text-white px-3 py-2 text-sm"
              >
                <option value="">All Compliance</option>
                <option value="good">Good (≥80%)</option>
                <option value="warning">Warning (60-79%)</option>
                <option value="critical">Critical (&lt;60%)</option>
              </select>
            </div>
          </Card>

          {/* Table */}
          <Card className="w-full overflow-hidden rounded-xl border border-[#e5e7eb] dark:border-[#313b4f] bg-white dark:bg-[#1b2537]">
            <div className="p-6">
              <h3 className="font-bold text-[#111827] dark:text-white">Farms List</h3>
              <p className="text-sm text-[#6b7280] dark:text-[#9ca3af]">
                All registered farms in your state
              </p>
            </div>
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow className="bg-[#f6f6f8] dark:bg-[#101622] border-b border-[#e5e7eb] dark:border-[#313b4f]">
                    <TableHead className="text-xs uppercase text-[#6b7280] dark:text-[#9ca3af] px-6 py-3">
                      Farm Registration ID
                    </TableHead>
                    <TableHead className="text-xs uppercase text-[#6b7280] dark:text-[#9ca3af] px-6 py-3">
                      Owner Name
                    </TableHead>
                    <TableHead className="text-xs uppercase text-[#6b7280] dark:text-[#9ca3af] px-6 py-3">
                      Location
                    </TableHead>
                    <TableHead className="text-xs uppercase text-[#6b7280] dark:text-[#9ca3af] px-6 py-3 text-right">
                      Total Animals
                    </TableHead>
                    <TableHead className="text-xs uppercase text-[#6b7280] dark:text-[#9ca3af] px-6 py-3 text-right">
                      AMU Compliance %
                    </TableHead>
                    <TableHead className="text-xs uppercase text-[#6b7280] dark:text-[#9ca3af] px-6 py-3">
                      Status
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {farms.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={6} className="text-center py-8 text-[#6b7280] dark:text-[#9ca3af]">
                        No farms found
                      </TableCell>
                    </TableRow>
                  ) : (
                    farms.map((farm) => {
                      const status = getComplianceStatus(farm.amuComplianceScore || 0);
                      return (
                        <TableRow 
                          key={farm._id}
                          className="border-b border-[#e5e7eb] dark:border-[#313b4f]"
                        >
                          <TableCell className="whitespace-nowrap px-6 py-4 font-medium text-[#111827] dark:text-white">
                            {farm.farmRegistrationId || 'N/A'}
                          </TableCell>
                          <TableCell className="px-6 py-4 text-[#111827] dark:text-white">
                            {farm.fullName || farm.farmerId?.name || 'N/A'}
                          </TableCell>
                          <TableCell className="px-6 py-4 text-[#111827] dark:text-white">
                            {farm.district ? `${farm.district}, ${farm.state}` : farm.state || 'N/A'}
                            {farm.village && `, ${farm.village}`}
                          </TableCell>
                          <TableCell className="px-6 py-4 text-right text-[#111827] dark:text-white">
                            {farm.totalAnimals || 0}
                          </TableCell>
                          <TableCell className="px-6 py-4 text-right">
                            <Badge className={status.color}>
                              {(farm.amuComplianceScore || 0).toFixed(1)}%
                            </Badge>
                          </TableCell>
                          <TableCell className="px-6 py-4">
                            <Badge className={status.color}>{status.label}</Badge>
                          </TableCell>
                        </TableRow>
                      );
                    })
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

export default StateAdminFarms;

