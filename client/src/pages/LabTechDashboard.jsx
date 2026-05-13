import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { labTestAPI } from '../services/api';
import { toast } from 'react-hot-toast';
import { FlaskConical, Loader2, Clock, CheckCircle, XCircle, AlertTriangle } from 'lucide-react';
import { Button } from '../components/ui/button';
import { Card } from '../components/ui/card';
import { Badge } from '../components/ui/badge';

const LabTechDashboard = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [tests, setTests] = useState([]);
  const [filter, setFilter] = useState('PENDING');
  const [showAllTests, setShowAllTests] = useState(false);

  useEffect(() => {
    loadTests();
  }, [filter]);

  const loadTests = async () => {
    try {
      setLoading(true);
      const filters = {};
      if (filter !== 'ALL') {
        filters.status = filter;
      }
      const response = await labTestAPI.getLabTests(filters);
      if (response.data.success) {
        setTests(response.data.data || []);
      }
    } catch (error) {
      console.error('Error loading tests:', error);
      toast.error('Failed to load lab tests');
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

  const getUrgencyBadge = (urgency) => {
    const badges = {
      Normal: <Badge className="bg-blue-100 text-blue-800">Normal</Badge>,
      Urgent: <Badge className="bg-orange-100 text-orange-800">Urgent</Badge>,
      Critical: <Badge className="bg-red-100 text-red-800">Critical</Badge>,
    };
    return badges[urgency] || <Badge>{urgency}</Badge>;
  };

  const formatDate = (date) => {
    if (!date) return 'N/A';
    return new Date(date).toLocaleString('en-IN', {
      dateStyle: 'short',
      timeStyle: 'short',
    });
  };

  return (
    <div className="min-h-screen bg-[#f7f8f5] py-6 px-4">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-6">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Lab Technician Dashboard</h1>
          <p className="text-gray-600">Manage and process lab test requests</p>
        </div>

        {/* Filter Tabs */}
        <div className="flex gap-2 mb-6 flex-wrap">
          <Button
            variant={filter === 'PENDING' ? 'default' : 'outline'}
            onClick={() => setFilter('PENDING')}
            className={filter === 'PENDING' ? 'bg-[#2E7D32] text-white' : ''}
          >
            <Clock className="w-4 h-4 mr-2" />
            Pending
          </Button>
          <Button
            variant={filter === 'COMPLETED' ? 'default' : 'outline'}
            onClick={() => setFilter('COMPLETED')}
            className={filter === 'COMPLETED' ? 'bg-[#2E7D32] text-white' : ''}
          >
            <CheckCircle className="w-4 h-4 mr-2" />
            Completed
          </Button>
          <Button
            variant={filter === 'ALL' ? 'default' : 'outline'}
            onClick={() => setFilter('ALL')}
            className={filter === 'ALL' ? 'bg-[#2E7D32] text-white' : ''}
          >
            All Tests
          </Button>
        </div>

        {/* Tests List */}
        {loading ? (
          <div className="flex justify-center items-center py-12">
            <Loader2 className="w-8 h-8 animate-spin text-[#2E7D32]" />
          </div>
        ) : tests.length === 0 ? (
          <Card className="p-8 text-center">
            <FlaskConical className="w-16 h-16 mx-auto text-gray-400 mb-4" />
            <p className="text-gray-600">No tests found</p>
          </Card>
        ) : (
          <div className="grid gap-4">
            {tests.map((test) => (
              <Card key={test._id} className="p-6 hover:shadow-lg transition-shadow">
                <div className="flex justify-between items-start mb-4">
                  <div>
                    <div className="flex items-center gap-3 mb-2">
                      <h3 className="text-lg font-semibold text-gray-900">
                        {test.testNames?.join(', ') || 'Lab Test'}
                      </h3>
                      {getStatusBadge(test.status)}
                      {getUrgencyBadge(test.urgency)}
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
                      <p>
                        <span className="font-medium">Ordered by:</span>{' '}
                        {test.orderedByVetId?.name || 'N/A'}
                      </p>
                      <p>
                        <span className="font-medium">Ordered on:</span> {formatDate(test.createdAt)}
                      </p>
                      {test.expectedDueTime && (
                        <p>
                          <span className="font-medium">Expected Due:</span>{' '}
                          {formatDate(test.expectedDueTime)}
                        </p>
                      )}
                    </div>
                  </div>
                  <div className="flex flex-col gap-2">
                    {test.status === 'PENDING' && (
                      <Button
                        onClick={() => navigate(`/dashboard/lab/lab-tech/test/${test._id}/result`)}
                        className="bg-[#2E7D32] hover:bg-[#1B5E20]"
                      >
                        Enter Result
                      </Button>
                    )}
                    <Button
                      variant="outline"
                      onClick={() => navigate(`/dashboard/lab/lab-tech/test/${test._id}`)}
                    >
                      View Details
                    </Button>
                  </div>
                </div>
                {test.notes && (
                  <div className="mt-4 p-3 bg-gray-50 rounded-lg">
                    <p className="text-sm text-gray-700">
                      <span className="font-medium">Notes:</span> {test.notes}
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

export default LabTechDashboard;

