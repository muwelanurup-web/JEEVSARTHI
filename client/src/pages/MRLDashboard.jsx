import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { mrlAPI } from '../services/api';
import { toast } from 'react-hot-toast';
import { Loader2, AlertTriangle, TrendingUp, Activity, Shield, BarChart3 } from 'lucide-react';
import { Card } from '../components/ui/card';
import { Badge } from '../components/ui/badge';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  LineChart,
  Line,
  AreaChart,
  Area,
} from 'recharts';

const MRLDashboard = () => {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState(null);

  useEffect(() => {
    loadDashboard();
  }, []);

  const loadDashboard = async () => {
    try {
      setLoading(true);
      const response = await mrlAPI.getMRLDashboard();
      if (response.data.success) {
        setStats(response.data.data);
      }
    } catch (error) {
      console.error('Error loading MRL dashboard:', error);
      toast.error('Failed to load MRL dashboard');
    } finally {
      setLoading(false);
    }
  };

  const COLORS = ['#2E7D32', '#F59E0B', '#EF4444', '#3B82F6', '#9333EA'];

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-[#2E7D32]" />
      </div>
    );
  }

  if (!stats) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p className="text-gray-600">No data available</p>
      </div>
    );
  }

  // Prepare chart data
  const residueChartData = stats.mostCommonResidues.map((r) => ({
    name: r.substance,
    violations: r.count,
  }));

  const complianceData = [
    { name: 'Safe', value: stats.totalTests - stats.unsafeSamples },
    { name: 'Unsafe', value: stats.unsafeSamples },
  ];

  // Prepare tests over time chart data
  const testsOverTimeData = stats.testsOverTime || [];

  return (
    <div className="min-h-screen bg-[#f7f8f5] py-6 px-4">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-6">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">MRL Monitoring Dashboard</h1>
          <p className="text-gray-600">Comprehensive MRL compliance and monitoring statistics</p>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
          <Card className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600 mb-1">Total Tests</p>
                <p className="text-3xl font-bold text-gray-900">{stats.totalTests}</p>
              </div>
              <BarChart3 className="w-12 h-12 text-[#2E7D32]" />
            </div>
          </Card>

          <Card className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600 mb-1">Unsafe Samples</p>
                <p className="text-3xl font-bold text-red-600">{stats.unsafeSamples}</p>
              </div>
              <AlertTriangle className="w-12 h-12 text-red-600" />
            </div>
          </Card>

          <Card className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600 mb-1">Active Withdrawals</p>
                <p className="text-3xl font-bold text-orange-600">{stats.activeWithdrawals}</p>
              </div>
              <Activity className="w-12 h-12 text-orange-600" />
            </div>
          </Card>

          <Card className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600 mb-1">Compliance Rate</p>
                <p className="text-3xl font-bold text-[#2E7D32]">{stats.complianceRate}%</p>
              </div>
              <Shield className="w-12 h-12 text-[#2E7D32]" />
            </div>
          </Card>
        </div>

        {/* Charts Row */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
          {/* Most Common Residues Chart */}
          <Card className="p-6">
            <h2 className="text-xl font-semibold mb-4">Most Common Residue Violations</h2>
            {residueChartData.length > 0 ? (
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={residueChartData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="name" angle={-45} textAnchor="end" height={100} />
                  <YAxis />
                  <Tooltip />
                  <Legend />
                  <Bar dataKey="violations" fill="#EF4444" />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex items-center justify-center h-64 text-gray-500">
                No violation data available
              </div>
            )}
          </Card>

          {/* Compliance Pie Chart */}
          <Card className="p-6">
            <h2 className="text-xl font-semibold mb-4">Compliance Overview</h2>
            {stats.totalTests > 0 ? (
              <ResponsiveContainer width="100%" height={300}>
                <PieChart>
                  <Pie
                    data={complianceData}
                    cx="50%"
                    cy="50%"
                    labelLine={false}
                    label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(0)}%`}
                    outerRadius={80}
                    fill="#8884d8"
                    dataKey="value"
                  >
                    {complianceData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex items-center justify-center h-64 text-gray-500">
                No test data available
              </div>
            )}
          </Card>
        </div>

        {/* Tests Over Time Chart */}
        {testsOverTimeData.length > 0 && (
          <Card className="p-6 mb-6">
            <h2 className="text-xl font-semibold mb-4">Tests Over Time (Last 30 Days)</h2>
            <ResponsiveContainer width="100%" height={300}>
              <AreaChart data={testsOverTimeData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="date" />
                <YAxis />
                <Tooltip />
                <Legend />
                <Area type="monotone" dataKey="safe" stackId="1" stroke="#2E7D32" fill="#2E7D32" name="Safe Tests" />
                <Area type="monotone" dataKey="unsafe" stackId="1" stroke="#EF4444" fill="#EF4444" name="Unsafe Tests" />
              </AreaChart>
            </ResponsiveContainer>
          </Card>
        )}

        {/* Recent Violations Table */}
        {stats.recentViolations && stats.recentViolations.length > 0 && (
          <Card className="p-6 mb-6">
            <h2 className="text-xl font-semibold mb-4">Recent Violations (Last 30 Days)</h2>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b">
                    <th className="text-left p-3">Animal</th>
                    <th className="text-left p-3">Substances</th>
                    <th className="text-left p-3">Vet</th>
                    <th className="text-left p-3">Reported At</th>
                  </tr>
                </thead>
                <tbody>
                  {stats.recentViolations.map((violation, index) => (
                    <tr key={index} className="border-b hover:bg-gray-50">
                      <td className="p-3">{violation.animalName}</td>
                      <td className="p-3">
                        <div className="flex flex-wrap gap-1">
                          {violation.substances.map((substance, sIdx) => (
                            <Badge key={sIdx} className="bg-red-100 text-red-800">
                              {substance}
                            </Badge>
                          ))}
                        </div>
                      </td>
                      <td className="p-3">{violation.vetName}</td>
                      <td className="p-3">
                        {new Date(violation.reportedAt).toLocaleDateString('en-IN', {
                          year: 'numeric',
                          month: 'short',
                          day: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        )}

        {/* Animals with Violations */}
        <Card className="p-6">
          <h2 className="text-xl font-semibold mb-4">Animals with MRL Violations</h2>
          {stats.animalsWithViolations.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b">
                    <th className="text-left p-3">Animal</th>
                    <th className="text-left p-3">Species</th>
                    <th className="text-left p-3">Violations</th>
                    <th className="text-left p-3">Test Count</th>
                  </tr>
                </thead>
                <tbody>
                  {stats.animalsWithViolations.map((item, index) => (
                    <tr key={index} className="border-b hover:bg-gray-50">
                      <td className="p-3">
                        {item.animal?.animalName || 'Unknown'} (
                        {item.animal?.pashuAadhaarId || item.animal?.tagId || 'N/A'})
                      </td>
                      <td className="p-3">{item.animal?.species || 'N/A'}</td>
                      <td className="p-3">
                        <div className="flex flex-wrap gap-1">
                          {item.violations.map((v, vIdx) => (
                            <Badge key={vIdx} className="bg-red-100 text-red-800">
                              {v.substance}
                            </Badge>
                          ))}
                        </div>
                      </td>
                      <td className="p-3">{item.testCount}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="text-center py-8 text-gray-500">
              No animals with violations found
            </div>
          )}
        </Card>
      </div>
    </div>
  );
};

export default MRLDashboard;

