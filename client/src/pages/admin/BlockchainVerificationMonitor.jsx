import { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { adminAPI } from '../../services/api';
import { toast } from 'react-hot-toast';
import {
  Shield,
  ShieldCheck,
  ShieldAlert,
  Link2,
  Search,
  Copy,
  CheckCircle,
  XCircle,
  AlertTriangle,
  TrendingUp,
  MapPin,
  Calendar,
  Activity,
} from 'lucide-react';
import {
  BarChart,
  Bar,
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
import { Badge } from '../../components/ui/badge';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';

const COLORS = ['#10B981', '#EF4444', '#F59E0B', '#3B82F6'];

const BlockchainVerificationMonitor = () => {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [verifying, setVerifying] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [verificationResult, setVerificationResult] = useState(null);

  const [blockchainData, setBlockchainData] = useState({
    stats: {
      totalRecords: 0,
      verifiedRecords: 0,
      tamperedRecords: 0,
      recentRecords: 0,
      integrityPercentage: 100,
    },
    tamperingAlerts: [],
    chainIntegrity: [],
    districtIntegrity: [],
  });

  useEffect(() => {
    loadBlockchainData();
  }, []);

  const loadBlockchainData = async () => {
    try {
      setLoading(true);
      const [statsRes, tamperingRes, chainRes, districtRes] = await Promise.all([
        adminAPI.getBlockchainStats(),
        adminAPI.getTamperingAlerts({ limit: 50 }),
        adminAPI.getChainIntegrityTimeline(100),
        adminAPI.getDistrictWiseIntegrity(),
      ]).catch(error => {
        console.error('Error loading blockchain data:', error);
        return [null, null, null, null];
      });

      if (statsRes?.data?.success) {
        setBlockchainData((prev) => ({
          ...prev,
          stats: statsRes.data.data,
        }));
      }

      if (tamperingRes?.data?.success) {
        setBlockchainData((prev) => ({
          ...prev,
          tamperingAlerts: tamperingRes.data.data || [],
        }));
      }

      if (chainRes?.data?.success) {
        setBlockchainData((prev) => ({
          ...prev,
          chainIntegrity: chainRes.data.data || [],
        }));
      }

      if (districtRes?.data?.success) {
        setBlockchainData((prev) => ({
          ...prev,
          districtIntegrity: districtRes.data.data || [],
        }));
      }
    } catch (error) {
      console.error('Error loading blockchain data:', error);
      toast.error('Failed to load blockchain data');
      // Set default values on error
      setBlockchainData({
        stats: {
          totalRecords: 0,
          verifiedRecords: 0,
          tamperedRecords: 0,
          recentRecords: 0,
          integrityPercentage: 100,
        },
        tamperingAlerts: [],
        chainIntegrity: [],
        districtIntegrity: [],
      });
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyRecord = async () => {
    if (!searchQuery.trim()) {
      toast.error('Please enter a Treatment ID or Hash');
      return;
    }

    try {
      setVerifying(true);
      const response = await adminAPI.verifyRecord(searchQuery.trim());
      if (response.data) {
        setVerificationResult(response.data);
        if (response.data.success && response.data.verified) {
          toast.success(response.data.message || 'Record verified successfully');
        } else {
          toast.error(response.data.message || 'Record verification failed - Possible tampering detected');
        }
      }
    } catch (error) {
      toast.error('Failed to verify record');
      console.error(error);
    } finally {
      setVerifying(false);
    }
  };

  const copyToClipboard = (text) => {
    navigator.clipboard.writeText(text);
    toast.success('Copied to clipboard');
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'verified':
        return 'bg-green-500';
      case 'tampered':
        return 'bg-red-500';
      case 'no_hash':
        return 'bg-yellow-500';
      default:
        return 'bg-gray-500';
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-bg-light dark:bg-gray-900">
        <div className="text-lg text-gray-900 dark:text-white">Loading blockchain data...</div>
      </div>
    );
  }

  return (
    <div className="space-y-6 p-6 bg-bg-light dark:bg-gray-900 min-h-screen">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white flex items-center gap-3">
            <Shield className="w-8 h-8 text-blue-600" />
            Blockchain Verification Monitor
          </h1>
          <p className="text-gray-600 dark:text-gray-400 mt-1">
            Real-time monitoring of treatment record integrity and tamper detection
          </p>
        </div>
      </div>

      {/* Blockchain Statistics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-6">
        <Card className="p-6 bg-gradient-to-br from-blue-50 to-indigo-50 dark:from-blue-900/20 dark:to-indigo-900/20 rounded-xl shadow-md border-2 border-blue-200 dark:border-blue-800">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-600 dark:text-gray-400 text-sm font-medium">Total Records</p>
              <p className="text-3xl font-bold text-blue-600 dark:text-blue-400 mt-2">
                {blockchainData.stats.totalRecords?.toLocaleString() || 0}
              </p>
            </div>
            <Shield className="w-12 h-12 text-blue-600 dark:text-blue-400" />
          </div>
        </Card>

        <Card className="p-6 bg-gradient-to-br from-green-50 to-emerald-50 dark:from-green-900/20 dark:to-emerald-900/20 rounded-xl shadow-md border-2 border-green-200 dark:border-green-800">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-600 dark:text-gray-400 text-sm font-medium">Verified Records</p>
              <p className="text-3xl font-bold text-green-600 dark:text-green-400 mt-2">
                {blockchainData.stats.verifiedRecords?.toLocaleString() || 0}
              </p>
            </div>
            <ShieldCheck className="w-12 h-12 text-green-600 dark:text-green-400" />
          </div>
        </Card>

        <Card
          className={`p-6 rounded-xl shadow-md border-2 ${
            blockchainData.stats.tamperedRecords > 0
              ? 'bg-gradient-to-br from-red-50 to-orange-50 dark:from-red-900/20 dark:to-orange-900/20 border-red-200 dark:border-red-800'
              : 'bg-gradient-to-br from-green-50 to-emerald-50 dark:from-green-900/20 dark:to-emerald-900/20 border-green-200 dark:border-green-800'
          }`}
        >
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-600 dark:text-gray-400 text-sm font-medium">Tampered Records</p>
              <p className={`text-3xl font-bold mt-2 ${
                blockchainData.stats.tamperedRecords > 0
                  ? 'text-red-600 dark:text-red-400'
                  : 'text-green-600 dark:text-green-400'
              }`}>
                {blockchainData.stats.tamperedRecords || 0}
              </p>
            </div>
            {blockchainData.stats.tamperedRecords > 0 ? (
              <ShieldAlert className="w-12 h-12 text-red-600 dark:text-red-400" />
            ) : (
              <ShieldCheck className="w-12 h-12 text-green-600 dark:text-green-400" />
            )}
          </div>
        </Card>

        <Card className="p-6 bg-gradient-to-br from-purple-50 to-pink-50 dark:from-purple-900/20 dark:to-pink-900/20 rounded-xl shadow-md border-2 border-purple-200 dark:border-purple-800">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-600 dark:text-gray-400 text-sm font-medium">Chain Integrity</p>
              <p className="text-3xl font-bold text-purple-600 dark:text-purple-400 mt-2">
                {blockchainData.stats.integrityPercentage || 100}%
              </p>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                {parseFloat(blockchainData.stats.integrityPercentage || 100) >= 99 ? '🟢 Healthy' : '🟡 Warning'}
              </p>
            </div>
            <Link2 className="w-12 h-12 text-purple-600 dark:text-purple-400" />
          </div>
        </Card>

        <Card className="p-6 bg-gradient-to-br from-cyan-50 to-teal-50 dark:from-cyan-900/20 dark:to-teal-900/20 rounded-xl shadow-md border-2 border-cyan-200 dark:border-cyan-800">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-600 dark:text-gray-400 text-sm font-medium">Recent (30 Days)</p>
              <p className="text-3xl font-bold text-cyan-600 dark:text-cyan-400 mt-2">
                {blockchainData.stats.recentRecords?.toLocaleString() || 0}
              </p>
            </div>
            <Activity className="w-12 h-12 text-cyan-600 dark:text-cyan-400" />
          </div>
        </Card>
      </div>

      {/* Verify Record Section */}
      <Card className="p-6 bg-white dark:bg-gray-800 rounded-xl shadow-md">
        <h3 className="text-xl font-semibold mb-4 dark:text-white flex items-center gap-2">
          <Search className="w-5 h-5 text-blue-600" />
          Verify Treatment Record
        </h3>
        <div className="flex gap-4">
          <Input
            type="text"
            placeholder="Enter Treatment ID or Hash..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            onKeyPress={(e) => e.key === 'Enter' && handleVerifyRecord()}
            className="flex-1"
          />
          <Button onClick={handleVerifyRecord} disabled={verifying || !searchQuery.trim()}>
            {verifying ? 'Verifying...' : 'Verify'}
          </Button>
        </div>

        {verificationResult && (
          <div className={`mt-6 p-4 rounded-lg ${
            verificationResult.verified 
              ? 'bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800' 
              : 'bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800'
          }`}>
            <div className="flex items-center justify-between mb-4">
              <h4 className="font-semibold dark:text-white">Verification Result</h4>
              <Badge className={getStatusColor(verificationResult.status)}>
                {verificationResult.status?.toUpperCase() || 'UNKNOWN'}
              </Badge>
            </div>
            <div className="space-y-3 text-sm">
              <div className="flex items-start gap-2">
                {verificationResult.verified ? (
                  <CheckCircle className="w-5 h-5 text-green-600 dark:text-green-400 mt-0.5" />
                ) : (
                  <XCircle className="w-5 h-5 text-red-600 dark:text-red-400 mt-0.5" />
                )}
                <div className="flex-1">
                  <span className="dark:text-gray-300 font-medium">{verificationResult.message}</span>
                  {!verificationResult.verified && verificationResult.currentHash && verificationResult.hash && (
                    <div className="mt-2 p-2 bg-gray-100 dark:bg-gray-800 rounded text-xs">
                      <p className="text-gray-600 dark:text-gray-400 mb-1">Stored Hash:</p>
                      <code className="text-xs font-mono break-all">{verificationResult.hash}</code>
                      <p className="text-gray-600 dark:text-gray-400 mt-2 mb-1">Current Hash:</p>
                      <code className="text-xs font-mono break-all">{verificationResult.currentHash}</code>
                      <p className="text-red-600 dark:text-red-400 mt-2 text-xs">
                        ⚠️ Hashes don't match - data may have been modified after creation
                      </p>
                    </div>
                  )}
                </div>
              </div>
              
              {verificationResult.chainIntegrity === false && (
                <div className="p-2 bg-yellow-50 dark:bg-yellow-900/20 rounded border border-yellow-200 dark:border-yellow-800">
                  <p className="text-yellow-800 dark:text-yellow-300 text-xs">
                    ⚠️ Chain integrity issue: Previous hash link is missing or invalid
                  </p>
                </div>
              )}
              
              {verificationResult.hash && (
                <div className="flex items-center gap-2 mt-3 pt-3 border-t border-gray-200 dark:border-gray-600">
                  <span className="font-medium dark:text-gray-300">Blockchain Hash:</span>
                  <code className="flex-1 bg-gray-200 dark:bg-gray-600 px-2 py-1 rounded text-xs font-mono break-all">
                    {verificationResult.hash}
                  </code>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => copyToClipboard(verificationResult.hash)}
                  >
                    <Copy className="w-4 h-4" />
                  </Button>
                </div>
              )}
              
              {verificationResult.treatment && (
                <div className="mt-4 pt-3 border-t border-gray-200 dark:border-gray-600 grid grid-cols-2 gap-4">
                  <div>
                    <span className="text-gray-600 dark:text-gray-400">Medicine:</span>
                    <span className="ml-2 font-medium dark:text-white">
                      {verificationResult.treatment.medicine}
                    </span>
                  </div>
                  <div>
                    <span className="text-gray-600 dark:text-gray-400">Date Given:</span>
                    <span className="ml-2 font-medium dark:text-white">
                      {new Date(verificationResult.treatment.dateGiven).toLocaleDateString()}
                    </span>
                  </div>
                  {verificationResult.treatment.farmerName && (
                    <div>
                      <span className="text-gray-600 dark:text-gray-400">Farmer:</span>
                      <span className="ml-2 font-medium dark:text-white">
                        {verificationResult.treatment.farmerName}
                      </span>
                    </div>
                  )}
                  {verificationResult.treatment.animalId && (
                    <div>
                      <span className="text-gray-600 dark:text-gray-400">Animal ID:</span>
                      <span className="ml-2 font-medium dark:text-white">
                        {verificationResult.treatment.animalId}
                      </span>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        )}
      </Card>

      {/* Tampering Alerts */}
      {blockchainData.tamperingAlerts.length > 0 && (
        <Card className="p-6 bg-white dark:bg-gray-800 rounded-xl shadow-md border-2 border-red-200 dark:border-red-800">
          <h3 className="text-xl font-semibold mb-4 dark:text-white flex items-center gap-2">
            <ShieldAlert className="w-5 h-5 text-red-600" />
            Tampering Alerts ({blockchainData.tamperingAlerts.length})
          </h3>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Treatment ID</TableHead>
                  <TableHead>Medicine</TableHead>
                  <TableHead>Farmer</TableHead>
                  <TableHead>District</TableHead>
                  <TableHead>State</TableHead>
                  <TableHead>Date</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {blockchainData.tamperingAlerts.map((alert) => (
                  <TableRow key={alert.treatmentId}>
                    <TableCell className="font-mono text-xs">
                      {alert.treatmentId?.slice(-8) || 'N/A'}
                    </TableCell>
                    <TableCell className="font-medium">{alert.medicine}</TableCell>
                    <TableCell>{alert.farmerName || 'N/A'}</TableCell>
                    <TableCell>{alert.district || 'N/A'}</TableCell>
                    <TableCell>{alert.state || 'N/A'}</TableCell>
                    <TableCell>
                      {new Date(alert.timestamp).toLocaleDateString()}
                    </TableCell>
                    <TableCell>
                      <Badge className="bg-red-500 text-white">Tampered</Badge>
                    </TableCell>
                    <TableCell>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          setSearchQuery(alert.treatmentId);
                          handleVerifyRecord();
                        }}
                      >
                        Verify
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </Card>
      )}

      {/* Chain Integrity Timeline */}
      {blockchainData.chainIntegrity.length > 0 && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card className="p-6 bg-white dark:bg-gray-800 rounded-xl shadow-md">
            <h3 className="text-xl font-semibold mb-4 dark:text-white flex items-center gap-2">
              <Link2 className="w-5 h-5 text-purple-600" />
              Chain Integrity Timeline
            </h3>
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={blockchainData.chainIntegrity.slice(0, 30).reverse().map((item, index) => ({
                ...item,
                index: index + 1,
                integrity: item.status === 'verified' ? 100 : 0,
              }))}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="index" />
                <YAxis domain={[0, 100]} />
                <Tooltip />
                <Legend />
                <Line
                  type="monotone"
                  dataKey="integrity"
                  stroke="#8B5CF6"
                  strokeWidth={2}
                  name="Integrity %"
                />
              </LineChart>
            </ResponsiveContainer>
          </Card>

          <Card className="p-6 bg-white dark:bg-gray-800 rounded-xl shadow-md">
            <h3 className="text-xl font-semibold mb-4 dark:text-white flex items-center gap-2">
              <TrendingUp className="w-5 h-5 text-blue-600" />
              Integrity Status Distribution
            </h3>
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={[
                    {
                      name: 'Verified',
                      value: blockchainData.chainIntegrity.filter((b) => b.status === 'verified').length,
                    },
                    {
                      name: 'Tampered',
                      value: blockchainData.chainIntegrity.filter((b) => b.status === 'tampered').length,
                    },
                  ]}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(0)}%`}
                  outerRadius={100}
                  fill="#8884d8"
                  dataKey="value"
                >
                  <Cell fill="#10B981" />
                  <Cell fill="#EF4444" />
                </Pie>
                <Tooltip />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </Card>
        </div>
      )}

      {/* District-wise Integrity */}
      {blockchainData.districtIntegrity.length > 0 && (
        <Card className="p-6 bg-white dark:bg-gray-800 rounded-xl shadow-md">
          <h3 className="text-xl font-semibold mb-4 dark:text-white flex items-center gap-2">
            <MapPin className="w-5 h-5 text-green-600 dark:text-green-400" />
            District-wise Blockchain Integrity
          </h3>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>State</TableHead>
                  <TableHead>District</TableHead>
                  <TableHead>Total Records</TableHead>
                  <TableHead>Verified</TableHead>
                  <TableHead>Tampered</TableHead>
                  <TableHead>Integrity %</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {blockchainData.districtIntegrity
                  .sort((a, b) => b.tampered - a.tampered)
                  .slice(0, 20)
                  .map((district, index) => (
                    <TableRow key={index}>
                      <TableCell className="font-medium">{district.state}</TableCell>
                      <TableCell>{district.district}</TableCell>
                      <TableCell>{district.total}</TableCell>
                      <TableCell className="text-green-600">{district.verified}</TableCell>
                      <TableCell className="text-red-600">{district.tampered}</TableCell>
                      <TableCell>{district.integrityPercentage}%</TableCell>
                      <TableCell>
                        <Badge
                          className={
                            district.status === 'safe'
                              ? 'bg-green-500'
                              : district.status === 'critical'
                              ? 'bg-red-500'
                              : 'bg-yellow-500'
                          }
                        >
                          {district.status}
                        </Badge>
                      </TableCell>
                    </TableRow>
                  ))}
              </TableBody>
            </Table>
          </div>
        </Card>
      )}
    </div>
  );
};

export default BlockchainVerificationMonitor;

