import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { labAPI } from '../services/api';
import { toast } from 'react-hot-toast';
import { 
  Bell,
  FlaskConical,
  Clock,
  AlertCircle,
  User,
  FileText,
} from 'lucide-react';
import { Card } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Badge } from '../components/ui/badge';

const LabDashboard = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [selectedRequest, setSelectedRequest] = useState(null);
  const [showDetails, setShowDetails] = useState(false);
  const [stats, setStats] = useState({
    pendingTests: 0,
    reportsCompletedToday: 0,
    animalsSentForTests: 0,
    urgentSamples: 0,
  });
  const [incomingRequests, setIncomingRequests] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadDashboardData();
  }, []);

  const loadDashboardData = async () => {
    try {
      const dashboardResponse = await labAPI.getDashboard();
      if (dashboardResponse.data?.data?.stats) {
        setStats({
          pendingTests: dashboardResponse.data.data.stats.pendingTests || 0,
          reportsCompletedToday: dashboardResponse.data.data.stats.reportsCompletedToday || 0,
          animalsSentForTests: dashboardResponse.data.data.stats.animalsSentForTests || 0,
          urgentSamples: dashboardResponse.data.data.stats.urgentSamples || 0,
        });
      }

      const testsResponse = await labAPI.getLabTests({});
      if (testsResponse.data?.data) {
        const allTests = testsResponse.data.data;
        // Filter pending tests
        setIncomingRequests(allTests.filter(t => t.status === 'pending' || !t.status).slice(0, 5));
      }
    } catch (error) {
      console.error('Failed to load dashboard data:', error);
      toast.error('Failed to load dashboard data');
    } finally {
      setLoading(false);
    }
  };

  const handleMarkAsReceived = async (testId) => {
    try {
      await labAPI.updateTestStatus(testId, 'sample_received');
      toast.success('Sample marked as received. Vet and Farmer will be notified.');
      loadDashboardData();
    } catch (error) {
      console.error('Error updating test status:', error);
      toast.error('Failed to update test status');
    }
  };

  const handleViewDetails = async (testId) => {
    try {
      const response = await labAPI.getTestDetails(testId);
      if (response.data.success) {
        setSelectedRequest(response.data.data);
        setShowDetails(true);
      }
    } catch (error) {
      console.error('Error fetching test details:', error);
      toast.error('Failed to load test details');
    }
  };

  const handleAddResult = (testId) => {
    // Navigate to add report page with test ID
    navigate(`/dashboard/lab/report/add?testId=${testId}`);
  };

  const getStatusBadge = (status) => {
    switch (status) {
      case 'pending':
      case 'awaiting_sample':
        return (
          <Badge className="bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200">
            Awaiting Sample
          </Badge>
        );
      case 'sample_received':
        return (
          <Badge className="bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200">
            Sample Received
          </Badge>
        );
      case 'in_progress':
        return (
          <Badge className="bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-200">
            In Progress
          </Badge>
        );
      case 'completed':
        return (
          <Badge className="bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200">
            Completed
          </Badge>
        );
      default:
        return (
          <Badge className="bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-200">
            {status || 'Pending'}
          </Badge>
        );
    }
  };

  const getUrgencyBadge = (urgency) => {
    switch (urgency) {
      case 'emergency':
        return (
          <Badge className="bg-red-100 text-red-800">
            Emergency
          </Badge>
        );
      case 'high':
        return (
          <Badge className="bg-yellow-100 text-yellow-800">
            High
          </Badge>
        );
      case 'normal':
      default:
        return (
          <Badge className="bg-blue-100 text-blue-800">
            Normal
          </Badge>
        );
    }
  };


  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen text-gray-600">
        Loading lab dashboard...
      </div>
    );
  }

  const userName = user?.name || 'Lab Officer';
  const labId = user?.labId || 'LAB-XXXX';

  return (
    <div className="min-h-screen bg-[#f6f8f6] py-6 px-2 sm:px-4 lg:px-6">
      <div className="max-w-7xl mx-auto">
       
        {/* Quick Stats */}
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <Card className="p-6 rounded-xl border border-gray-200 bg-white shadow-sm hover:shadow-lg transition-shadow">
            <p className="text-gray-900 text-base font-medium mb-2">🧪 Pending Lab Tests</p>
            <p className="text-gray-900 text-4xl font-bold tracking-tight">{stats.pendingTests}</p>
          </Card>
          <Card className="p-6 rounded-xl border border-gray-200 bg-white shadow-sm hover:shadow-lg transition-shadow">
            <p className="text-gray-900 text-base font-medium mb-2">📄 Reports Completed Today</p>
            <p className="text-gray-900 text-4xl font-bold tracking-tight">{stats.reportsCompletedToday}</p>
          </Card>
          <Card className="p-6 rounded-xl border border-gray-200 bg-white shadow-sm hover:shadow-lg transition-shadow">
            <p className="text-gray-900 text-base font-medium mb-2">🐄 Animals Sent for Tests</p>
            <p className="text-gray-900 text-4xl font-bold tracking-tight">{stats.animalsSentForTests}</p>
          </Card>
          <Card className="p-6 rounded-xl border border-red-200 bg-white shadow-sm hover:shadow-lg transition-shadow">
            <p className="text-gray-900 text-base font-medium mb-2">⚠️ Urgent Samples</p>
            <p className="text-red-500 text-4xl font-bold tracking-tight">{stats.urgentSamples}</p>
          </Card>
        </section>

        {/* Content Grid */}
        <div className="flex flex-col gap-4">
          {/* Incoming Requests */}
          <div className="flex flex-col gap-4">
            <h2 className="text-gray-900 text-xl font-bold tracking-tight">📥 Incoming Test Requests</h2>
            <div className="flex flex-col gap-4">
              {incomingRequests.length === 0 ? (
                <Card className="p-8 rounded-xl border border-gray-200 bg-white shadow-sm text-center">
                  <FlaskConical className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                  <p className="text-gray-600 font-medium">No incoming test requests</p>
                </Card>
              ) : (
                incomingRequests.map((request, index) => (
                  <Card
                    key={request._id}
                    className={`p-6 rounded-xl border ${
                      request.urgencyLevel === 'emergency'
                        ? 'border-red-300 bg-red-50/30'
                        : request.urgencyLevel === 'high'
                        ? 'border-yellow-300 bg-yellow-50/30'
                        : 'border-gray-200 bg-white'
                    } shadow-sm hover:shadow-md transition-shadow`}
                  >
                    <div className="space-y-4">
                      {/* Header Row */}
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <div className="flex items-center gap-3 mb-2">
                            <p className="font-bold text-gray-900 text-lg">
                              {index + 1}️⃣ {request.testType || 'Lab Test'}
                            </p>
                            {getUrgencyBadge(request.urgencyLevel)}
                            {getStatusBadge(request.status || 'pending')}
                          </div>
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-sm">
                            <div className="flex items-center gap-2 text-gray-700">
                              <User className="w-4 h-4" />
                              <span>
                                <span className="font-semibold">Farmer:</span>{' '}
                                {request.farmerId?.name || request.farmerName || 'Unknown'}
                              </span>
                            </div>
                            <div className="flex items-center gap-2 text-gray-700">
                              <span className="font-semibold">Animal:</span>{' '}
                              {request.animalId?.animalName || 'Unknown'} (
                              {request.animalId?.species || 'N/A'})
                            </div>
                            {request.prescriptionId && (
                              <div className="flex items-center gap-2 text-gray-700">
                                <FileText className="w-4 h-4" />
                                <span>
                                  <span className="font-semibold">Prescription ID:</span>{' '}
                                  {request.prescriptionId}
                                </span>
                              </div>
                            )}
                            <div className="flex items-center gap-2 text-gray-700">
                              <Clock className="w-4 h-4" />
                              <span>
                                <span className="font-semibold">Ordered:</span>{' '}
                                {request.createdAt
                                  ? new Date(request.createdAt).toLocaleString('en-IN', {
                                      dateStyle: 'short',
                                      timeStyle: 'short',
                                    })
                                  : 'N/A'}
                              </span>
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* Symptoms & Notes */}
                      {(request.symptoms || request.notes) && (
                        <div className="bg-gray-50 p-4 rounded-lg border border-gray-200">
                          {request.symptoms && (
                            <div className="mb-2">
                              <p className="text-xs font-semibold text-gray-600 mb-1">Symptoms:</p>
                              <p className="text-sm text-gray-800">{request.symptoms}</p>
                            </div>
                          )}
                          {request.notes && (
                            <div>
                              <p className="text-xs font-semibold text-gray-600 mb-1">Notes:</p>
                              <p className="text-sm text-gray-800">{request.notes}</p>
                            </div>
                          )}
                        </div>
                      )}

                      {/* Action Buttons */}
                      <div className="flex gap-2 justify-end pt-2 border-t border-gray-200">
                        <Button
                          variant="outline"
                          onClick={() => handleViewDetails(request._id)}
                          className="text-sm font-medium px-4 py-2 rounded-md border-gray-200 hover:bg-gray-100"
                        >
                          View Details
                        </Button>
                        {(request.status === 'pending' || request.status === 'awaiting_sample') && (
                          <Button
                            onClick={() => handleMarkAsReceived(request._id)}
                            className="text-sm font-medium text-white px-4 py-2 rounded-md bg-emerald-600 hover:bg-emerald-700"
                          >
                            Mark as Received
                          </Button>
                        )}
                        {(request.status === 'sample_received' || request.status === 'in_progress') && (
                          <Button
                            onClick={() => handleAddResult(request._id)}
                            className="text-sm font-medium text-white px-4 py-2 rounded-md bg-emerald-600 hover:bg-emerald-700"
                          >
                            Add Result
                          </Button>
                        )}
                      </div>
                    </div>
                  </Card>
                ))
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Test Details Modal */}
      {showDetails && selectedRequest && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <Card className="bg-white rounded-xl shadow-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-xl font-bold text-gray-900">Test Request Details</h3>
                <Button
                  variant="outline"
                  onClick={() => {
                    setShowDetails(false);
                    setSelectedRequest(null);
                  }}
                  className="rounded-full w-8 h-8 p-0"
                >
                  ×
                </Button>
              </div>
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-xs font-semibold text-gray-600 mb-1">Test Type</p>
                    <p className="text-sm text-gray-900">{selectedRequest.testType}</p>
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-gray-600 mb-1">Status</p>
                    {getStatusBadge(selectedRequest.status)}
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-gray-600 mb-1">Urgency</p>
                    {getUrgencyBadge(selectedRequest.urgencyLevel)}
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-gray-600 mb-1">Ordered On</p>
                    <p className="text-sm text-gray-900">
                      {selectedRequest.createdAt
                        ? new Date(selectedRequest.createdAt).toLocaleString('en-IN')
                        : 'N/A'}
                    </p>
                  </div>
                </div>
                {selectedRequest.symptoms && (
                  <div>
                    <p className="text-xs font-semibold text-gray-600 mb-1">Symptoms</p>
                    <p className="text-sm text-gray-900">{selectedRequest.symptoms}</p>
                  </div>
                )}
                {selectedRequest.notes && (
                  <div>
                    <p className="text-xs font-semibold text-gray-600 mb-1">Notes</p>
                    <p className="text-sm text-gray-900">{selectedRequest.notes}</p>
                  </div>
                )}
              </div>
            </div>
          </Card>
        </div>
      )}
    </div>
  );
};

export default LabDashboard;
