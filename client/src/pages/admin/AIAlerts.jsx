import { useState, useEffect } from 'react';
import { adminAPI, treatmentAPI } from '../../services/api';
import { toast } from 'react-hot-toast';
import { AlertTriangle, Eye, Search, Filter, Calendar, CheckCircle, XCircle, Clock, X, User, PawPrint, TestTube, Pill, MapPin, Phone, Mail } from 'lucide-react';
import { Card } from '../../components/ui/card';
import { Input } from '../../components/ui/input';
import { Button } from '../../components/ui/button';
import { Badge } from '../../components/ui/badge';

const AIAlerts = () => {
  const [loading, setLoading] = useState(true);
  const [alerts, setAlerts] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterType, setFilterType] = useState('');
  const [filterSeverity, setFilterSeverity] = useState('');
  const [dateRange, setDateRange] = useState('month');
  const [summaryStats, setSummaryStats] = useState({
    total: 0,
    critical: 0,
    warning: 0,
    actionRequired: 0,
  });
  const [selectedAlert, setSelectedAlert] = useState(null);
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [alertDetails, setAlertDetails] = useState(null);
  const [loadingDetails, setLoadingDetails] = useState(false);

  useEffect(() => {
    loadAlerts();
  }, [searchTerm, filterType, filterSeverity, dateRange]);

  useEffect(() => {
    calculateSummaryStats();
  }, [alerts]);

  const loadAlerts = async () => {
    try {
      setLoading(true);
      const response = await adminAPI.getAIAlerts({
        search: searchTerm,
        type: filterType,
        severity: filterSeverity,
        dateRange,
      });
      if (response.data.success) {
        setAlerts(response.data.data || []);
      } else {
        toast.error('Failed to load alerts');
        setAlerts([]);
      }
    } catch (error) {
      console.error('Error loading alerts:', error);
      toast.error('Failed to load alerts');
      setAlerts([]);
    } finally {
      setLoading(false);
    }
  };

  const calculateSummaryStats = () => {
    const total = alerts.length;
    const critical = alerts.filter(a => a.severity === 'critical').length;
    const warning = alerts.filter(a => a.severity === 'high' || a.severity === 'warning').length;
    const actionRequired = alerts.filter(a => a.actionRequired && !a.actionTaken).length;

    setSummaryStats({
      total,
      critical,
      warning,
      actionRequired,
    });
  };

  const handleViewDetails = async (alert) => {
    setSelectedAlert(alert);
    setShowDetailsModal(true);
    setLoadingDetails(true);
    setAlertDetails(null);

    try {
      // Set alert details (treatment details will be shown from alert data if available)
      setAlertDetails(alert);
    } catch (error) {
      console.error('Error loading alert details:', error);
      setAlertDetails(alert);
    } finally {
      setLoadingDetails(false);
    }
  };

  const getAlertColor = (severity) => {
    switch (severity) {
      case 'critical':
        return 'border-red-500 bg-red-50 dark:bg-red-900/20 dark:border-red-600';
      case 'warning':
        return 'border-yellow-500 bg-yellow-50 dark:bg-yellow-900/20 dark:border-yellow-600';
      default:
        return 'border-green-500 bg-green-50 dark:bg-green-900/20 dark:border-green-600';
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
      <div>
        <h1 className="text-3xl font-bold text-gray-900 dark:text-white flex items-center gap-3">
          <AlertTriangle className="w-8 h-8 text-red-600 dark:text-red-400" />
          AI Alerts Monitoring
        </h1>
        <p className="text-gray-600 dark:text-gray-400 mt-1">Monitor AI-generated alerts and notifications</p>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <Card className="p-6 bg-white dark:bg-gray-800 rounded-xl shadow-md">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-600 dark:text-gray-400 text-sm font-medium">Total Alerts</p>
              <p className="text-3xl font-bold text-blue-600 dark:text-blue-400 mt-2">
                {summaryStats.total.toLocaleString()}
              </p>
            </div>
            <div className="p-3 bg-blue-100 dark:bg-blue-900/30 rounded-lg">
              <AlertTriangle className="w-8 h-8 text-blue-600 dark:text-blue-400" />
            </div>
          </div>
        </Card>

        <Card className="p-6 bg-white dark:bg-gray-800 rounded-xl shadow-md">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-600 dark:text-gray-400 text-sm font-medium">Critical</p>
              <p className="text-3xl font-bold text-red-600 dark:text-red-400 mt-2">
                {summaryStats.critical.toLocaleString()}
              </p>
            </div>
            <div className="p-3 bg-red-100 dark:bg-red-900/30 rounded-lg">
              <XCircle className="w-8 h-8 text-red-600 dark:text-red-400" />
            </div>
          </div>
        </Card>

        <Card className="p-6 bg-white dark:bg-gray-800 rounded-xl shadow-md">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-600 dark:text-gray-400 text-sm font-medium">Warnings</p>
              <p className="text-3xl font-bold text-yellow-600 dark:text-yellow-400 mt-2">
                {summaryStats.warning.toLocaleString()}
              </p>
            </div>
            <div className="p-3 bg-yellow-100 dark:bg-yellow-900/30 rounded-lg">
              <Clock className="w-8 h-8 text-yellow-600 dark:text-yellow-400" />
            </div>
          </div>
        </Card>

        <Card className="p-6 bg-white dark:bg-gray-800 rounded-xl shadow-md">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-600 dark:text-gray-400 text-sm font-medium">Action Required</p>
              <p className="text-3xl font-bold text-orange-600 dark:text-orange-400 mt-2">
                {summaryStats.actionRequired.toLocaleString()}
              </p>
            </div>
            <div className="p-3 bg-orange-100 dark:bg-orange-900/30 rounded-lg">
              <CheckCircle className="w-8 h-8 text-orange-600 dark:text-orange-400" />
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
              placeholder="Search alerts by message or title..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10 rounded-xl"
            />
          </div>
          <select
            value={filterType}
            onChange={(e) => setFilterType(e.target.value)}
            className="flex h-10 w-full rounded-xl border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white px-3 py-2 text-sm"
          >
            <option value="">All Types</option>
            <option value="overdose">Overdose</option>
            <option value="withdrawal_violation">Withdrawal Violation</option>
            <option value="mrl_violation">MRL Violation</option>
            <option value="amr_risk_spike">AMR Risk Spike</option>
          </select>
          <select
            value={filterSeverity}
            onChange={(e) => setFilterSeverity(e.target.value)}
            className="flex h-10 w-full rounded-xl border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white px-3 py-2 text-sm"
          >
            <option value="">All Severity</option>
            <option value="critical">Critical</option>
            <option value="high">High</option>
            <option value="medium">Medium</option>
            <option value="low">Low</option>
          </select>
          <select
            value={dateRange}
            onChange={(e) => setDateRange(e.target.value)}
            className="flex h-10 w-full rounded-xl border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white px-3 py-2 text-sm"
          >
            <option value="week">Last Week</option>
            <option value="month">Last Month</option>
            <option value="quarter">Last Quarter</option>
            <option value="year">Last Year</option>
          </select>
        </div>
      </Card>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {alerts.length === 0 ? (
          <Card className="p-8 col-span-full text-center">
            <p className="text-gray-500 dark:text-gray-400">No alerts found</p>
          </Card>
        ) : (
          alerts.map((alert) => (
            <Card
              key={alert._id}
              className={`p-6 rounded-xl shadow-md border-l-4 ${getAlertColor(alert.severity)}`}
            >
              <div className="flex items-start justify-between mb-4">
                <Badge
                  className={
                    alert.severity === 'critical'
                      ? 'bg-red-500 text-white'
                      : alert.severity === 'warning'
                      ? 'bg-yellow-500 text-white'
                      : 'bg-green-500 text-white'
                  }
                >
                  {alert.severity || 'Info'}
                </Badge>
                <span className="text-xs text-gray-500">
                  {new Date(alert.createdAt).toLocaleDateString()}
                </span>
              </div>
              <h3 className="font-semibold text-lg mb-2 dark:text-white">{alert.title || 'Alert'}</h3>
              <p className="text-gray-700 dark:text-gray-300 mb-4 text-sm">{alert.message}</p>
              
              <div className="space-y-2 text-sm dark:text-gray-300 mb-4 border-t pt-3">
                {alert.data?.farmerName && (
                  <p className="flex items-center gap-2">
                    <strong className="text-gray-600 dark:text-gray-400">Farmer:</strong>
                    <span>{alert.data.farmerName}</span>
                  </p>
                )}
                {alert.data?.animalId && alert.data.animalId !== 'N/A' && (
                  <p className="flex items-center gap-2">
                    <strong className="text-gray-600 dark:text-gray-400">Animal ID:</strong>
                    <span>{alert.data.animalId}</span>
                    {alert.data?.animalSpecies && (
                      <Badge variant="outline" className="text-xs">
                        {alert.data.animalSpecies}
                      </Badge>
                    )}
                  </p>
                )}
                {alert.data?.drug && alert.data.drug !== 'N/A' && (
                  <p className="flex items-center gap-2">
                    <strong className="text-gray-600 dark:text-gray-400">Drug:</strong>
                    <span>{alert.data.drug}</span>
                    {alert.data?.dosage && alert.data.dosage !== 'N/A' && (
                      <Badge variant="outline" className="text-xs">
                        {alert.data.dosage} mg/kg
                      </Badge>
                    )}
                  </p>
                )}
                {alert.data?.mrlValue && (
                  <p className="flex items-center gap-2">
                    <strong className="text-gray-600 dark:text-gray-400">MRL Value:</strong>
                    <span>{alert.data.mrlValue} mg/kg</span>
                  </p>
                )}
                {alert.actionRequired && (
                  <div className="mt-2">
                    <Badge className={alert.actionTaken ? 'bg-green-500' : 'bg-orange-500'}>
                      {alert.actionTaken ? 'Action Taken' : 'Action Required'}
                    </Badge>
                  </div>
                )}
              </div>
              
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  className="flex-1 rounded-xl"
                  onClick={() => handleViewDetails(alert)}
                >
                  <Eye className="w-4 h-4 mr-2" />
                  View Details
                </Button>
              </div>
            </Card>
          ))
        )}
      </div>

      {/* Alert Details Modal */}
      {showDetailsModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <Card className="bg-white dark:bg-gray-800 rounded-xl shadow-xl max-w-4xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6">
              <div className="flex justify-between items-center mb-6">
                <div className="flex items-center gap-3">
                  <AlertTriangle className="w-6 h-6 text-red-600 dark:text-red-400" />
                  <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
                    Alert Details
                  </h2>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setShowDetailsModal(false);
                    setSelectedAlert(null);
                    setAlertDetails(null);
                  }}
                >
                  <X className="w-5 h-5" />
                </Button>
              </div>

              {loadingDetails ? (
                <div className="text-center py-12">
                  <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-gray-900 dark:border-white mx-auto mb-4"></div>
                  <p className="text-gray-600 dark:text-gray-400">Loading details...</p>
                </div>
              ) : alertDetails ? (
                <div className="space-y-6">
                  {/* Alert Information */}
                  <div className={`p-4 rounded-lg border-l-4 ${getAlertColor(alertDetails.severity)}`}>
                    <div className="flex items-center justify-between mb-2">
                      <Badge
                        className={
                          alertDetails.severity === 'critical'
                            ? 'bg-red-500 text-white'
                            : alertDetails.severity === 'high'
                            ? 'bg-orange-500 text-white'
                            : alertDetails.severity === 'medium'
                            ? 'bg-yellow-500 text-white'
                            : 'bg-green-500 text-white'
                        }
                      >
                        {alertDetails.severity?.toUpperCase() || 'INFO'}
                      </Badge>
                      <span className="text-xs text-gray-500 dark:text-gray-400">
                        {new Date(alertDetails.createdAt).toLocaleString()}
                      </span>
                    </div>
                    <h3 className="font-semibold text-lg mb-2 dark:text-white">{alertDetails.title}</h3>
                    <p className="text-gray-700 dark:text-gray-300">{alertDetails.message}</p>
                    {alertDetails.actionRequired && (
                      <div className="mt-3">
                        <Badge className={alertDetails.actionTaken ? 'bg-green-500' : 'bg-orange-500'}>
                          {alertDetails.actionTaken ? '✓ Action Taken' : '⚠ Action Required'}
                        </Badge>
                      </div>
                    )}
                  </div>

                  {/* Farmer Information */}
                  {alertDetails.data?.farmerName && (
                    <Card className="p-4 bg-blue-50 dark:bg-blue-900/20">
                      <div className="flex items-center gap-2 mb-3">
                        <User className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                        <h3 className="font-semibold text-gray-900 dark:text-white">Farmer Information</h3>
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm">
                        <div>
                          <span className="text-gray-600 dark:text-gray-400">Name:</span>{' '}
                          <span className="font-medium dark:text-white">{alertDetails.data.farmerName}</span>
                        </div>
                        {alertDetails.data?.farmerId && (
                          <div>
                            <span className="text-gray-600 dark:text-gray-400">Farmer ID:</span>{' '}
                            <span className="font-medium dark:text-white font-mono text-xs">
                              {alertDetails.data.farmerId.toString().slice(-8)}
                            </span>
                          </div>
                        )}
                      </div>
                    </Card>
                  )}

                  {/* Animal Information */}
                  {alertDetails.data?.animalId && alertDetails.data.animalId !== 'N/A' && (
                    <Card className="p-4 bg-green-50 dark:bg-green-900/20">
                      <div className="flex items-center gap-2 mb-3">
                        <PawPrint className="w-5 h-5 text-green-600 dark:text-green-400" />
                        <h3 className="font-semibold text-gray-900 dark:text-white">Animal Information</h3>
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm">
                        <div>
                          <span className="text-gray-600 dark:text-gray-400">Animal ID:</span>{' '}
                          <span className="font-medium dark:text-white">{alertDetails.data.animalId}</span>
                        </div>
                        {alertDetails.data?.animalSpecies && (
                          <div>
                            <span className="text-gray-600 dark:text-gray-400">Species:</span>{' '}
                            <Badge variant="outline" className="ml-1">
                              {alertDetails.data.animalSpecies}
                            </Badge>
                          </div>
                        )}
                        {alertDetails.data?.animalBreed && (
                          <div>
                            <span className="text-gray-600 dark:text-gray-400">Breed:</span>{' '}
                            <span className="font-medium dark:text-white capitalize">
                              {alertDetails.data.animalBreed}
                            </span>
                          </div>
                        )}
                      </div>
                    </Card>
                  )}

                  {/* Treatment Information */}
                  {alertDetails.data?.drug && alertDetails.data.drug !== 'N/A' && (
                    <Card className="p-4 bg-purple-50 dark:bg-purple-900/20">
                      <div className="flex items-center gap-2 mb-3">
                        <Pill className="w-5 h-5 text-purple-600 dark:text-purple-400" />
                        <h3 className="font-semibold text-gray-900 dark:text-white">Treatment Information</h3>
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm">
                        <div>
                          <span className="text-gray-600 dark:text-gray-400">Drug:</span>{' '}
                          <span className="font-medium dark:text-white">{alertDetails.data.drug}</span>
                        </div>
                        {alertDetails.data?.dosage && alertDetails.data.dosage !== 'N/A' && (
                          <div>
                            <span className="text-gray-600 dark:text-gray-400">Dosage:</span>{' '}
                            <span className="font-medium dark:text-white">
                              {alertDetails.data.dosage} mg/kg
                            </span>
                          </div>
                        )}
                        {alertDetails.treatmentDetails && (
                          <>
                            {alertDetails.treatmentDetails.frequency && (
                              <div>
                                <span className="text-gray-600 dark:text-gray-400">Frequency:</span>{' '}
                                <span className="font-medium dark:text-white capitalize">
                                  {alertDetails.treatmentDetails.frequency}
                                </span>
                              </div>
                            )}
                            {alertDetails.treatmentDetails.duration && (
                              <div>
                                <span className="text-gray-600 dark:text-gray-400">Duration:</span>{' '}
                                <span className="font-medium dark:text-white">
                                  {alertDetails.treatmentDetails.duration} days
                                </span>
                              </div>
                            )}
                            {alertDetails.treatmentDetails.dateGiven && (
                              <div>
                                <span className="text-gray-600 dark:text-gray-400">Date Given:</span>{' '}
                                <span className="font-medium dark:text-white">
                                  {new Date(alertDetails.treatmentDetails.dateGiven).toLocaleDateString()}
                                </span>
                              </div>
                            )}
                            {alertDetails.treatmentDetails.symptoms && (
                              <div className="col-span-2">
                                <span className="text-gray-600 dark:text-gray-400">Symptoms:</span>{' '}
                                <span className="font-medium dark:text-white">
                                  {alertDetails.treatmentDetails.symptoms}
                                </span>
                              </div>
                            )}
                            {alertDetails.treatmentDetails.notes && (
                              <div className="col-span-2">
                                <span className="text-gray-600 dark:text-gray-400">Notes:</span>{' '}
                                <span className="font-medium dark:text-white">
                                  {alertDetails.treatmentDetails.notes}
                                </span>
                              </div>
                            )}
                          </>
                        )}
                      </div>
                    </Card>
                  )}

                  {/* Lab Test Information */}
                  {alertDetails.data?.mrlValue && (
                    <Card className="p-4 bg-orange-50 dark:bg-orange-900/20">
                      <div className="flex items-center gap-2 mb-3">
                        <TestTube className="w-5 h-5 text-orange-600 dark:text-orange-400" />
                        <h3 className="font-semibold text-gray-900 dark:text-white">Lab Test Information</h3>
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm">
                        <div>
                          <span className="text-gray-600 dark:text-gray-400">MRL Value:</span>{' '}
                          <span className="font-medium dark:text-white">
                            {alertDetails.data.mrlValue} mg/kg
                          </span>
                        </div>
                        {alertDetails.data?.drug && (
                          <div>
                            <span className="text-gray-600 dark:text-gray-400">Medicine Tested:</span>{' '}
                            <span className="font-medium dark:text-white">{alertDetails.data.drug}</span>
                          </div>
                        )}
                      </div>
                    </Card>
                  )}

                  {/* Metadata */}
                  {alertDetails.metadata && Object.keys(alertDetails.metadata).length > 0 && (
                    <Card className="p-4 bg-gray-50 dark:bg-gray-700/50">
                      <h3 className="font-semibold text-gray-900 dark:text-white mb-3">Additional Information</h3>
                      <div className="space-y-2 text-sm">
                        {Object.entries(alertDetails.metadata).map(([key, value]) => (
                          <div key={key} className="flex items-center gap-2">
                            <span className="text-gray-600 dark:text-gray-400 capitalize">
                              {key.replace(/([A-Z])/g, ' $1').trim()}:
                            </span>
                            <span className="font-medium dark:text-white">
                              {typeof value === 'object' ? JSON.stringify(value) : String(value)}
                            </span>
                          </div>
                        ))}
                      </div>
                    </Card>
                  )}

                  {/* Action Buttons */}
                  <div className="flex gap-3 pt-4 border-t">
                    <Button
                      variant="outline"
                      onClick={() => {
                        setShowDetailsModal(false);
                        setSelectedAlert(null);
                        setAlertDetails(null);
                      }}
                      className="flex-1"
                    >
                      Close
                    </Button>
                    {alertDetails.actionRequired && !alertDetails.actionTaken && (
                      <Button
                        onClick={() => {
                          toast.success('Action marked as taken');
                          // TODO: Implement API call to mark action as taken
                          setShowDetailsModal(false);
                          loadAlerts(); // Refresh alerts
                        }}
                        className="flex-1 bg-green-600 hover:bg-green-700"
                      >
                        <CheckCircle className="w-4 h-4 mr-2" />
                        Mark Action Taken
                      </Button>
                    )}
                  </div>
                </div>
              ) : (
                <div className="text-center py-12 text-gray-500 dark:text-gray-400">
                  No details available
                </div>
              )}
            </div>
          </Card>
        </div>
      )}
    </div>
  );
};

export default AIAlerts;

