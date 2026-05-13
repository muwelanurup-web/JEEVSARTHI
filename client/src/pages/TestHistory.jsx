import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { labTestAPI } from '../services/api';
import { toast } from 'react-hot-toast';
import { FlaskConical, Loader2, Eye } from 'lucide-react';
import { Button } from '../components/ui/button';
import { Card } from '../components/ui/card';
import { Badge } from '../components/ui/badge';
import { Input } from '../components/ui/input';

const TestHistory = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [tests, setTests] = useState([]);
  const [animalId, setAnimalId] = useState('');

  useEffect(() => {
    loadTests();
  }, [animalId]);

  const loadTests = async () => {
    try {
      setLoading(true);
      const filters = {};
      if (user.role === 'vet') {
        filters.vetId = user.id;
      }
      if (animalId) {
        filters.animalId = animalId;
      }

      const response = await labTestAPI.getLabTests(filters);
      if (response.data.success) {
        setTests(response.data.data || []);
      }
    } catch (error) {
      console.error('Error loading tests:', error);
      toast.error('Failed to load test history');
    } finally {
      setLoading(false);
    }
  };

  const getStatusBadge = (status) => {
    const badges = {
      PENDING: <Badge className="bg-yellow-100 text-yellow-800">Pending</Badge>,
      COMPLETED: <Badge className="bg-green-100 text-green-800">Completed</Badge>,
      CANCELLED: <Badge className="bg-gray-100 text-gray-800">Cancelled</Badge>,
    };
    return badges[status] || <Badge>{status}</Badge>;
  };

  const getMRLStatusBadge = (test) => {
    if (!test.result?.residues || test.result.residues.length === 0) {
      return null;
    }

    const hasViolation = test.result.residues.some((r) => r.status === 'ABOVE_MRL');
    if (hasViolation) {
      return <Badge className="bg-red-100 text-red-800">Above MRL</Badge>;
    }

    const allSafe = test.result.residues.every((r) => r.status === 'SAFE');
    if (allSafe) {
      return <Badge className="bg-green-100 text-green-800">Safe</Badge>;
    }

    return null;
  };

  const formatDate = (date) => {
    if (!date) return 'N/A';
    return new Date(date).toLocaleString('en-IN', {
      dateStyle: 'short',
      timeStyle: 'short',
    });
  };

  const hasActiveWithdrawal = (test) => {
    if (!test.result?.residues) return false;
    const now = new Date();
    return test.result.residues.some(
      (r) => r.withdrawalEndAt && new Date(r.withdrawalEndAt) > now
    );
  };

  return (
    <div className="min-h-screen bg-[#f7f8f5] py-6 px-4">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-6">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Test History</h1>
          <p className="text-gray-600">View all lab test results and MRL compliance status</p>
        </div>

        {/* Filters */}
        <Card className="p-4 mb-6">
          <div className="flex gap-4 items-end">
            <div className="flex-1">
              <label className="text-sm font-medium text-gray-700 mb-1 block">
                Filter by Animal (Optional)
              </label>
              <Input
                placeholder="Enter Animal ID"
                value={animalId}
                onChange={(e) => setAnimalId(e.target.value)}
              />
            </div>
            <Button onClick={loadTests} variant="outline">
              Apply Filter
            </Button>
            {animalId && (
              <Button onClick={() => setAnimalId('')} variant="ghost">
                Clear
              </Button>
            )}
          </div>
        </Card>

        {/* Tests List */}
        {loading ? (
          <div className="flex justify-center items-center py-12">
            <Loader2 className="w-8 h-8 animate-spin text-[#2E7D32]" />
          </div>
        ) : tests.length === 0 ? (
          <Card className="p-8 text-center">
            <FlaskConical className="w-16 h-16 mx-auto text-gray-400 mb-4" />
            <p className="text-gray-600">No test history found</p>
          </Card>
        ) : (
          <div className="grid gap-4">
            {tests.map((test) => (
              <Card key={test._id} className="p-6 hover:shadow-lg transition-shadow">
                <div className="flex justify-between items-start mb-4">
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-2 flex-wrap">
                      <h3 className="text-lg font-semibold text-gray-900">
                        {test.testNames?.join(', ') || 'Lab Test'}
                      </h3>
                      {getStatusBadge(test.status)}
                      {getMRLStatusBadge(test)}
                      {hasActiveWithdrawal(test) && (
                        <Badge className="bg-orange-100 text-orange-800">
                          Active Withdrawal
                        </Badge>
                      )}
                    </div>
                    <div className="text-sm text-gray-600 space-y-1">
                      <p>
                        <span className="font-medium">Animal:</span>{' '}
                        {test.animalId?.animalName || 'N/A'} ({test.animalId?.species || 'N/A'})
                      </p>
                      <p>
                        <span className="font-medium">Sample Type:</span> {test.sampleType}
                      </p>
                      <p>
                        <span className="font-medium">Test Type:</span> {test.testType}
                      </p>
                      {test.status === 'COMPLETED' && test.result?.reportedAt && (
                        <p>
                          <span className="font-medium">Reported on:</span>{' '}
                          {formatDate(test.result.reportedAt)}
                        </p>
                      )}
                      {test.status === 'COMPLETED' && test.result?.residues?.length > 0 && (
                        <div className="mt-2">
                          <span className="font-medium">Residues:</span>
                          <div className="mt-1 space-y-1">
                            {test.result.residues.map((r, idx) => (
                              <div key={idx} className="text-xs">
                                {r.substance}: {r.value} {r.unit} (MRL: {r.mrlLimit}{' '}
                                {r.unit}) -{' '}
                                <span
                                  className={
                                    r.status === 'ABOVE_MRL'
                                      ? 'text-red-600 font-semibold'
                                      : r.status === 'SAFE'
                                      ? 'text-green-600'
                                      : 'text-gray-600'
                                  }
                                >
                                  {r.status}
                                </span>
                                {r.withdrawalEndAt && (
                                  <span className="text-orange-600 ml-2">
                                    (Withdrawal until: {formatDate(r.withdrawalEndAt)})
                                  </span>
                                )}
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                  <Button
                    variant="outline"
                    onClick={() => navigate(`/dashboard/lab/test-history/${test._id}`)}
                  >
                    <Eye className="w-4 h-4 mr-2" />
                    View Details
                  </Button>
                </div>
                {test.result?.overallInterpretation && (
                  <div className="mt-4 p-3 bg-gray-50 rounded-lg">
                    <p className="text-sm text-gray-700">
                      <span className="font-medium">Interpretation:</span>{' '}
                      {test.result.overallInterpretation}
                    </p>
                  </div>
                )}
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default TestHistory;

