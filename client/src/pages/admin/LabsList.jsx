import { useState, useEffect } from 'react';
import { adminAPI } from '../../services/api';
import { toast } from 'react-hot-toast';
import { Building2, Search, TestTube, Filter, MapPin } from 'lucide-react';
import { Card } from '../../components/ui/card';
import { Input } from '../../components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../../components/ui/table';
import { Badge } from '../../components/ui/badge';
import { Button } from '../../components/ui/button';

const LabsList = () => {
  const [loading, setLoading] = useState(true);
  const [labs, setLabs] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterState, setFilterState] = useState('');
  const [filterDistrict, setFilterDistrict] = useState('');
  const [states, setStates] = useState([]);
  const [districts, setDistricts] = useState([]);
  const [summaryStats, setSummaryStats] = useState({
    totalLabs: 0,
    totalTests: 0,
    totalViolations: 0,
  });

  useEffect(() => {
    loadStates();
  }, []);

  useEffect(() => {
    loadLabs();
    loadDistricts();
  }, [searchTerm, filterState, filterDistrict]);

  useEffect(() => {
    loadDistricts();
  }, [filterState]);

  useEffect(() => {
    calculateSummaryStats();
  }, [labs]);

  const loadStates = async () => {
    try {
      const response = await adminAPI.getLabsList({});
      if (response.data.success) {
        const uniqueStates = [...new Set(
          response.data.data.map(lab => lab.state).filter(Boolean)
        )].sort();
        setStates(uniqueStates);
      }
    } catch (error) {
      console.error('Error loading states:', error);
    }
  };

  const loadDistricts = async () => {
    try {
      const response = await adminAPI.getLabsList({
        state: filterState,
      });
      if (response.data.success) {
        const uniqueDistricts = [...new Set(
          response.data.data.map(lab => lab.district).filter(Boolean)
        )].sort();
        setDistricts(uniqueDistricts);
      }
    } catch (error) {
      console.error('Error loading districts:', error);
    }
  };

  const loadLabs = async () => {
    try {
      setLoading(true);
      const response = await adminAPI.getLabsList({
        search: searchTerm,
        state: filterState,
        district: filterDistrict,
      });
      if (response.data.success) {
        setLabs(response.data.data || []);
      } else {
        toast.error('Failed to load labs');
        setLabs([]);
      }
    } catch (error) {
      console.error('Error loading labs:', error);
      toast.error('Failed to load labs');
      setLabs([]);
    } finally {
      setLoading(false);
    }
  };

  const calculateSummaryStats = () => {
    const totalLabs = labs.length;
    const totalTests = labs.reduce((sum, lab) => sum + (lab.testsCompleted || 0), 0);
    const totalViolations = labs.reduce((sum, lab) => sum + (lab.violations || 0), 0);
    
    setSummaryStats({
      totalLabs,
      totalTests,
      totalViolations,
    });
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
      <div>
        <h1 className="text-3xl font-bold text-gray-900 dark:text-white flex items-center gap-3">
          <Building2 className="w-8 h-8 text-green-600 dark:text-green-400" />
          Labs Directory
        </h1>
        <p className="text-gray-600 dark:text-gray-400 mt-1">View all registered laboratories and their test performance</p>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card className="p-6 bg-white dark:bg-gray-800 rounded-xl shadow-md">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-600 dark:text-gray-400 text-sm font-medium">Total Labs</p>
              <p className="text-3xl font-bold text-blue-600 dark:text-blue-400 mt-2">
                {summaryStats.totalLabs.toLocaleString()}
              </p>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                {filterState ? `In ${filterState}` : 'All States'}
                {filterDistrict ? ` > ${filterDistrict}` : ''}
              </p>
            </div>
            <div className="p-3 bg-blue-100 dark:bg-blue-900/30 rounded-lg">
              <Building2 className="w-8 h-8 text-blue-600 dark:text-blue-400" />
            </div>
          </div>
        </Card>

        <Card className="p-6 bg-white dark:bg-gray-800 rounded-xl shadow-md">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-600 dark:text-gray-400 text-sm font-medium">Total Tests</p>
              <p className="text-3xl font-bold text-green-600 dark:text-green-400 mt-2">
                {summaryStats.totalTests.toLocaleString()}
              </p>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">Tests completed</p>
            </div>
            <div className="p-3 bg-green-100 dark:bg-green-900/30 rounded-lg">
              <TestTube className="w-8 h-8 text-green-600 dark:text-green-400" />
            </div>
          </div>
        </Card>

        <Card className="p-6 bg-white dark:bg-gray-800 rounded-xl shadow-md">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-600 dark:text-gray-400 text-sm font-medium">MRL Violations</p>
              <p className="text-3xl font-bold text-red-600 dark:text-red-400 mt-2">
                {summaryStats.totalViolations.toLocaleString()}
              </p>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">Require attention</p>
            </div>
            <div className="p-3 bg-red-100 dark:bg-red-900/30 rounded-lg">
              <span className="text-3xl">⚠️</span>
            </div>
          </div>
        </Card>
      </div>

      {/* Filters */}
      <Card className="p-4 bg-white dark:bg-gray-800 rounded-xl shadow-md">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
            <Input
              placeholder="Search labs by name or email..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10 rounded-xl"
            />
          </div>
          <select
            value={filterState}
            onChange={(e) => {
              setFilterState(e.target.value);
              setFilterDistrict(''); // Reset district when state changes
            }}
            className="flex h-10 w-full rounded-xl border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white px-3 py-2 text-sm"
          >
            <option value="">All States</option>
            {states.map((state) => (
              <option key={state} value={state}>
                {state}
              </option>
            ))}
          </select>
          <select
            value={filterDistrict}
            onChange={(e) => setFilterDistrict(e.target.value)}
            className="flex h-10 w-full rounded-xl border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white px-3 py-2 text-sm"
            disabled={!filterState}
          >
            <option value="">All Districts</option>
            {districts.map((district) => (
              <option key={district} value={district}>
                {district}
              </option>
            ))}
          </select>
          <Button onClick={loadLabs} variant="outline">
            <Filter className="w-4 h-4 mr-2" />
            Refresh
          </Button>
        </div>
      </Card>

      <Card className="p-6 bg-white dark:bg-gray-800 rounded-xl shadow-md">
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Lab Name</TableHead>
                <TableHead>Registration</TableHead>
                <TableHead>Location</TableHead>
                <TableHead>Tests Completed</TableHead>
                <TableHead>MRL Violations</TableHead>
                <TableHead>Last Test</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {labs.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="text-center py-8 text-gray-500 dark:text-gray-400">
                    No labs found
                  </TableCell>
                </TableRow>
              ) : (
                labs.map((lab) => (
                  <TableRow key={lab._id}>
                    <TableCell className="font-medium">{lab.name}</TableCell>
                    <TableCell>{lab.email}</TableCell>
                    <TableCell>
                      {lab.district ? `${lab.district}, ${lab.state}` : lab.state || 'N/A'}
                    </TableCell>
                    <TableCell>{lab.testsCompleted || 0}</TableCell>
                    <TableCell>
                      <Badge className={lab.violations > 0 ? 'bg-red-500 text-white' : 'bg-green-500 text-white'}>
                        {lab.violations || 0}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      {lab.lastTestDate ? new Date(lab.lastTestDate).toLocaleDateString() : 'N/A'}
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      </Card>
    </div>
  );
};

export default LabsList;

