import { useState, useEffect } from 'react';
import { adminAPI } from '../../services/api';
import { toast } from 'react-hot-toast';
import {
  MapPin,
  Search,
  Eye,
  Ban,
  CheckCircle,
  X,
  Copy,
  QrCode,
  Shield,
  Activity,
  Calendar,
  FileText,
  Users,
} from 'lucide-react';
import { Card } from '../../components/ui/card';
import { Input } from '../../components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../../components/ui/table';
import { Badge } from '../../components/ui/badge';
import { Button } from '../../components/ui/button';
import { treatmentAPI } from '../../services/api';

const FarmAnimalRegistry = () => {
  const [loading, setLoading] = useState(true);
  const [farms, setFarms] = useState([]);
  const [selectedFarm, setSelectedFarm] = useState(null);
  const [selectedAnimal, setSelectedAnimal] = useState(null);
  const [showAnimalModal, setShowAnimalModal] = useState(false);
  const [showFarmAnimalsModal, setShowFarmAnimalsModal] = useState(false);
  const [farmAnimals, setFarmAnimals] = useState([]);
  const [loadingFarmAnimals, setLoadingFarmAnimals] = useState(false);
  const [animalTreatments, setAnimalTreatments] = useState([]);
  const [loadingTreatments, setLoadingTreatments] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterState, setFilterState] = useState('');
  const [filterDistrict, setFilterDistrict] = useState('');
  const [districts, setDistricts] = useState([]);
  const [states, setStates] = useState([]);
  const [summaryStats, setSummaryStats] = useState({
    totalAnimals: 0,
    totalFarmers: 0,
  });

  useEffect(() => {
    loadFarms();
    loadStates();
  }, [searchTerm, filterState, filterDistrict]);

  useEffect(() => {
    loadDistricts();
    loadSummaryStats();
  }, [filterState, filterDistrict]);

  const loadDistricts = async () => {
    try {
      // Get unique districts from farms (filtered by state if selected)
      const response = await adminAPI.getFarmsList({
        state: filterState,
      });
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
        state: filterState,
        district: filterDistrict,
      });
      if (response.data.success) {
        // Farms already have totalAnimals from backend
        const farmsWithDetails = response.data.data.map((farm) => {
          // Calculate AMU risk score (based on compliance score)
          const amuRiskScore = farm.amuComplianceScore || 100;
          const riskLevel = amuRiskScore >= 80 ? 'Low' : amuRiskScore >= 60 ? 'Medium' : 'High';

          return {
            ...farm,
            totalAnimals: farm.totalAnimals || 0,
            amuRiskScore: amuRiskScore.toFixed(1),
            riskLevel,
            compliance: farm.amuComplianceScore || 100,
          };
        });
        setFarms(farmsWithDetails);
      }
    } catch (error) {
      toast.error('Failed to load farms');
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const loadSummaryStats = async () => {
    try {
      const response = await adminAPI.getFarmsList({
        state: filterState,
        district: filterDistrict,
      });
      if (response.data.success) {
        const farms = response.data.data || [];
        const totalFarmers = farms.length;
        const totalAnimals = farms.reduce((sum, farm) => sum + (farm.totalAnimals || 0), 0);
        
        setSummaryStats({
          totalAnimals,
          totalFarmers,
        });
      }
    } catch (error) {
      console.error('Error loading summary stats:', error);
    }
  };

  const loadStates = async () => {
    try {
      const response = await adminAPI.getFarmsList({});
      if (response.data.success) {
        const uniqueStates = [...new Set(response.data.data.map(farm => farm.state).filter(Boolean))].sort();
        setStates(uniqueStates);
      }
    } catch (error) {
      console.error('Error loading states:', error);
    }
  };

  const loadAnimalDetails = async (animalId) => {
    try {
      setLoadingTreatments(true);
      // Load animal treatments
      const treatmentsResponse = await treatmentAPI.getTreatments({ animalId });
      if (treatmentsResponse.data.success) {
        setAnimalTreatments(treatmentsResponse.data.data || []);
      }
    } catch (error) {
      console.error('Error loading animal treatments:', error);
      setAnimalTreatments([]);
    } finally {
      setLoadingTreatments(false);
    }
  };

  const handleViewFarm = async (farm) => {
    setSelectedFarm(farm);
    setShowFarmAnimalsModal(true);
    await loadFarmAnimals(farm.farmerId?._id || farm.farmerId);
  };

  const loadFarmAnimals = async (farmerId) => {
    try {
      setLoadingFarmAnimals(true);
      const response = await adminAPI.getFarmAnimals(farmerId);
      if (response.data.success) {
        setFarmAnimals(response.data.data || []);
      }
    } catch (error) {
      toast.error('Failed to load animals');
      console.error(error);
      setFarmAnimals([]);
    } finally {
      setLoadingFarmAnimals(false);
    }
  };

  const handleViewAnimal = async (animal) => {
    setSelectedAnimal(animal);
    setShowAnimalModal(true);
    setShowFarmAnimalsModal(false);
    await loadAnimalDetails(animal._id);
  };

  const handleBlockFarm = async (farmId, isBlocked) => {
    try {
      const farmerId = farmId;
      const response = await adminAPI.blockUnblockFarm(farmerId, isBlocked);
      if (response.data.success) {
        toast.success(response.data.message || (isBlocked ? 'Farm unblocked successfully' : 'Farm blocked successfully'));
        loadFarms();
      } else {
        toast.error(response.data.message || 'Failed to update farm status');
      }
    } catch (error) {
      console.error('Error blocking/unblocking farm:', error);
      toast.error(error.response?.data?.message || 'Failed to update farm status');
    }
  };

  const copyToClipboard = (text) => {
    navigator.clipboard.writeText(text);
    toast.success('Copied to clipboard');
  };

  const getRiskColor = (riskLevel) => {
    switch (riskLevel) {
      case 'Low':
        return 'bg-green-500';
      case 'Medium':
        return 'bg-yellow-500';
      case 'High':
        return 'bg-red-500';
      default:
        return 'bg-gray-500';
    }
  };

  const getComplianceColor = (score) => {
    if (score >= 80) return 'bg-green-500';
    if (score >= 60) return 'bg-yellow-500';
    return 'bg-red-500';
  };

  const formatDate = (dateString) => {
    if (!dateString) return 'N/A';
    return new Date(dateString).toLocaleDateString('en-GB');
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-bg-light dark:bg-gray-900">
        <div className="text-lg text-gray-900 dark:text-white">Loading farms...</div>
      </div>
    );
  }

  return (
    <div className="space-y-6 p-6 bg-bg-light dark:bg-gray-900 min-h-screen">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white flex items-center gap-3">
            <MapPin className="w-8 h-8 text-green-600 dark:text-green-400" />
            Farm & Animal Registry
          </h1>
          <p className="text-gray-600 dark:text-gray-400 mt-1">
            Full control over farms and animal registrations
          </p>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
        <Card className="p-6 bg-white dark:bg-gray-800 rounded-xl shadow-md">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-600 dark:text-gray-400 text-sm font-medium">Total Animals</p>
              <p className="text-3xl font-bold text-green-600 dark:text-green-400 mt-2">
                {summaryStats.totalAnimals.toLocaleString()}
              </p>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                {filterState ? `In ${filterState}` : 'All States'}
                {filterDistrict ? ` > ${filterDistrict}` : ''}
              </p>
            </div>
            <div className="p-3 bg-green-100 dark:bg-green-900/30 rounded-lg">
              <span className="text-3xl">🐄</span>
            </div>
          </div>
        </Card>

        <Card className="p-6 bg-white dark:bg-gray-800 rounded-xl shadow-md">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-600 dark:text-gray-400 text-sm font-medium">Total Farmers</p>
              <p className="text-3xl font-bold text-blue-600 dark:text-blue-400 mt-2">
                {summaryStats.totalFarmers.toLocaleString()}
              </p>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                {filterState ? `In ${filterState}` : 'All States'}
                {filterDistrict ? ` > ${filterDistrict}` : ''}
              </p>
            </div>
            <div className="p-3 bg-blue-100 dark:bg-blue-900/30 rounded-lg">
              <Users className="w-8 h-8 text-blue-600 dark:text-blue-400" />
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
              placeholder="Search by farm name or farmer name..."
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
          <Button onClick={loadFarms} variant="outline">
            Refresh
          </Button>
        </div>
      </Card>

      {/* Farms Table */}
      <Card className="p-6 bg-white dark:bg-gray-800 rounded-xl shadow-md">
        <h3 className="text-xl font-semibold mb-4 dark:text-white">Registered Farms</h3>
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Farm Name</TableHead>
                <TableHead>Farmer Name</TableHead>
                <TableHead>Total Animals</TableHead>
                <TableHead>District</TableHead>
                <TableHead>AMU Risk Score</TableHead>
                <TableHead>Compliance %</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {farms.length > 0 ? (
                farms.map((farm) => (
                  <TableRow key={farm._id}>
                  <TableCell className="font-medium">
                    {farm.farmRegistrationId || farm.farmName || 'N/A'}
                  </TableCell>
                  <TableCell>
                    {farm.farmerId?.name || farm.fullName || 'N/A'}
                  </TableCell>
                  <TableCell>
                    <Badge variant="outline">{farm.totalAnimals || 0}</Badge>
                  </TableCell>
                  <TableCell>{farm.district || 'N/A'}</TableCell>
                  <TableCell>
                    <Badge className={getRiskColor(farm.riskLevel)}>
                      {farm.amuRiskScore} ({farm.riskLevel})
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <Badge className={getComplianceColor(farm.compliance)}>
                      {farm.compliance?.toFixed(1) || 0}%
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <Badge className={farm.isActive !== false ? 'bg-green-500' : 'bg-red-500'}>
                      {farm.isActive !== false ? 'Active' : 'Blocked'}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <div className="flex gap-2">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleViewFarm(farm)}
                      >
                        <Eye className="w-4 h-4 mr-1" />
                        View
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleBlockFarm(farm.farmerId?._id || farm.farmerId, farm.isActive === false)}
                        className={farm.isActive === false ? 'text-green-600' : 'text-red-600'}
                      >
                        <Ban className="w-4 h-4 mr-1" />
                        {farm.isActive === false ? 'Unblock' : 'Block'}
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
                ))
              ) : (
                <TableRow>
                  <TableCell colSpan={8} className="text-center text-gray-500 dark:text-gray-400 py-8">
                    No farms found
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>
      </Card>

      {/* Animal Details Modal */}
      {showAnimalModal && selectedAnimal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <Card className="bg-white dark:bg-gray-800 rounded-xl shadow-xl max-w-4xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6">
              <div className="flex justify-between items-center mb-6">
                <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
                  Animal Details
                </h2>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setShowAnimalModal(false);
                    setSelectedAnimal(null);
                    setAnimalTreatments([]);
                    setShowFarmAnimalsModal(true);
                  }}
                >
                  <X className="w-5 h-5" />
                </Button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Basic Information */}
                <div className="space-y-4">
                  <h3 className="text-lg font-semibold text-gray-900 dark:text-white border-b pb-2">
                    Basic Information
                  </h3>
                  <div className="space-y-3">
                    <div>
                      <label className="text-sm text-gray-600 dark:text-gray-400">Animal ID</label>
                      <div className="flex items-center gap-2 mt-1">
                        <p className="font-mono text-sm font-medium dark:text-white">
                          {selectedAnimal.pashuAadhaarId || selectedAnimal._id?.slice(-8) || 'N/A'}
                        </p>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => copyToClipboard(selectedAnimal.pashuAadhaarId || selectedAnimal._id)}
                        >
                          <Copy className="w-4 h-4" />
                        </Button>
                      </div>
                    </div>
                    <div>
                      <label className="text-sm text-gray-600 dark:text-gray-400">Species</label>
                      <p className="font-medium dark:text-white">{selectedAnimal.species || 'N/A'}</p>
                    </div>
                    <div>
                      <label className="text-sm text-gray-600 dark:text-gray-400">Breed</label>
                      <p className="font-medium dark:text-white">{selectedAnimal.breed || 'N/A'}</p>
                    </div>
                    <div>
                      <label className="text-sm text-gray-600 dark:text-gray-400">Health Status</label>
                      <Badge
                        className={
                          selectedAnimal.healthStatus === 'healthy'
                            ? 'bg-green-500'
                            : selectedAnimal.healthStatus === 'sick'
                            ? 'bg-red-500'
                            : 'bg-yellow-500'
                        }
                      >
                        {selectedAnimal.healthStatus?.toUpperCase() || 'UNKNOWN'}
                      </Badge>
                    </div>
                    <div>
                      <label className="text-sm text-gray-600 dark:text-gray-400">Date of Birth</label>
                      <p className="font-medium dark:text-white">
                        {formatDate(selectedAnimal.dateOfBirth)}
                      </p>
                    </div>
                  </div>
                </div>

                {/* QR Code & Blockchain */}
                <div className="space-y-4">
                  <h3 className="text-lg font-semibold text-gray-900 dark:text-white border-b pb-2">
                    Verification
                  </h3>
                  <div className="space-y-3">
                    <div>
                      <label className="text-sm text-gray-600 dark:text-gray-400 flex items-center gap-2">
                        <QrCode className="w-4 h-4" />
                        QR Code
                      </label>
                      <div className="mt-2 p-4 bg-gray-100 dark:bg-gray-700 rounded-lg">
                        <p className="font-mono text-xs break-all dark:text-white">
                          {selectedAnimal.pashuAadhaarId || selectedAnimal._id || 'N/A'}
                        </p>
                        <Button
                          size="sm"
                          variant="outline"
                          className="mt-2"
                          onClick={() => copyToClipboard(selectedAnimal.pashuAadhaarId || selectedAnimal._id)}
                        >
                          <Copy className="w-4 h-4 mr-1" />
                          Copy QR Data
                        </Button>
                      </div>
                    </div>
                    <div>
                      <label className="text-sm text-gray-600 dark:text-gray-400 flex items-center gap-2">
                        <Shield className="w-4 h-4" />
                        Blockchain Hash
                      </label>
                      {selectedAnimal.blockchainHash ? (
                        <div className="mt-2">
                          <div className="flex items-center gap-2 p-2 bg-gray-100 dark:bg-gray-700 rounded">
                            <p className="font-mono text-xs flex-1 break-all dark:text-white">
                              {selectedAnimal.blockchainHash}
                            </p>
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => copyToClipboard(selectedAnimal.blockchainHash)}
                            >
                              <Copy className="w-4 h-4" />
                            </Button>
                          </div>
                          <Badge className="bg-green-500 mt-2">
                            <CheckCircle className="w-3 h-3 mr-1" />
                            Verified
                          </Badge>
                        </div>
                      ) : (
                        <p className="text-sm text-gray-500 dark:text-gray-400 mt-2">
                          No blockchain hash available
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {/* Treatment History */}
              <div className="mt-6">
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white border-b pb-2 mb-4 flex items-center gap-2">
                  <FileText className="w-5 h-5" />
                  Treatment History
                </h3>
                {loadingTreatments ? (
                  <p className="text-gray-500 dark:text-gray-400">Loading treatments...</p>
                ) : animalTreatments.length > 0 ? (
                  <div className="overflow-x-auto">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Date</TableHead>
                          <TableHead>Medicine</TableHead>
                          <TableHead>Dosage</TableHead>
                          <TableHead>Status</TableHead>
                          <TableHead>Blockchain</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {animalTreatments.map((treatment) => (
                          <TableRow key={treatment._id}>
                            <TableCell>{formatDate(treatment.dateGiven)}</TableCell>
                            <TableCell className="font-medium">{treatment.medicine}</TableCell>
                            <TableCell>
                              {treatment.dosage} {treatment.dosageUnit || 'mg'}
                            </TableCell>
                            <TableCell>
                              <Badge
                                className={
                                  treatment.status === 'active'
                                    ? 'bg-green-500'
                                    : treatment.status === 'completed'
                                    ? 'bg-blue-500'
                                    : 'bg-yellow-500'
                                }
                              >
                                {treatment.status?.toUpperCase()}
                              </Badge>
                            </TableCell>
                            <TableCell>
                              {treatment.blockchainHash ? (
                                <Badge className="bg-green-500">
                                  <Shield className="w-3 h-3 mr-1" />
                                  Verified
                                </Badge>
                              ) : (
                                <Badge className="bg-gray-500">No Hash</Badge>
                              )}
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                ) : (
                  <p className="text-gray-500 dark:text-gray-400">No treatment history available</p>
                )}
              </div>
            </div>
          </Card>
        </div>
      )}

      {/* Farm Animals Modal (when View is clicked) */}
      {showFarmAnimalsModal && selectedFarm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <Card className="bg-white dark:bg-gray-800 rounded-xl shadow-xl max-w-4xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6">
              <div className="flex justify-between items-center mb-6">
                <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
                  Animals - {selectedFarm.farmRegistrationId || selectedFarm.farmName || 'N/A'}
                </h2>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setSelectedFarm(null);
                    setShowFarmAnimalsModal(false);
                    setFarmAnimals([]);
                  }}
                >
                  <X className="w-5 h-5" />
                </Button>
              </div>
              <p className="text-gray-600 dark:text-gray-400 mb-4">
                Click on any animal to view detailed information
              </p>
              {loadingFarmAnimals ? (
                <div className="text-center py-8 text-gray-500 dark:text-gray-400">
                  Loading animals...
                </div>
              ) : farmAnimals.length > 0 ? (
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Animal ID</TableHead>
                        <TableHead>Name</TableHead>
                        <TableHead>Species</TableHead>
                        <TableHead>Breed</TableHead>
                        <TableHead>Health Status</TableHead>
                        <TableHead>Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {farmAnimals.map((animal) => (
                        <TableRow key={animal._id}>
                          <TableCell className="font-mono text-xs">
                            {animal.pashuAadhaarId || animal._id?.slice(-8)}
                          </TableCell>
                          <TableCell className="font-medium">{animal.animalName || 'N/A'}</TableCell>
                          <TableCell>{animal.species || 'N/A'}</TableCell>
                          <TableCell>{animal.breed || 'N/A'}</TableCell>
                          <TableCell>
                            <Badge
                              className={
                                animal.healthStatus === 'healthy'
                                  ? 'bg-green-500'
                                  : animal.healthStatus === 'sick'
                                  ? 'bg-red-500'
                                  : 'bg-yellow-500'
                              }
                            >
                              {animal.healthStatus?.toUpperCase() || 'UNKNOWN'}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => handleViewAnimal(animal)}
                            >
                              <Eye className="w-4 h-4 mr-1" />
                              View Details
                            </Button>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              ) : (
                <div className="text-center py-8 text-gray-500 dark:text-gray-400">
                  No animals found for this farm
                </div>
              )}
            </div>
          </Card>
        </div>
      )}
    </div>
  );
};

export default FarmAnimalRegistry;

