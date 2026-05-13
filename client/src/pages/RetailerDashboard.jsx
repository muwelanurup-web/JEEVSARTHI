import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { retailerAPI } from '../services/api';
import { toast } from 'react-hot-toast';
import {
  FiSearch,
  FiUser,
  FiShoppingCart,
  FiCalendar,
  FiPackage,
  FiAlertTriangle,
  FiCheckCircle,
  FiTrendingUp,
  FiActivity,
} from 'react-icons/fi';

const RetailerDashboard = () => {
  const { user } = useAuth();
  const [dashboardData, setDashboardData] = useState(null);
  const [loading, setLoading] = useState(true);
  
  // Section 1: Farmer Selection
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedFarmer, setSelectedFarmer] = useState(null);
  const [searching, setSearching] = useState(false);
  
  // Section 2: Feed Sales Entry
  const [feedForm, setFeedForm] = useState({
    feedType: 'cattle_feed',
    brandSupplier: '',
    quantitySold: '',
    quantityUnit: 'kg',
    dateOfSale: new Date().toISOString().split('T')[0],
    feedSource: 'certified_manufacturer',
    stockAge: 'fresh',
    hasSmellMold: false,
    notes: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [showResults, setShowResults] = useState(false);

  useEffect(() => {
    loadDashboard();
  }, []);

  const loadDashboard = async () => {
    try {
      setLoading(true);
      const response = await retailerAPI.getDashboard();
      if (response.data?.success) {
        setDashboardData(response.data.data);
      }
    } catch (error) {
      console.error('Failed to load dashboard:', error);
      toast.error('Failed to load dashboard');
    } finally {
      setLoading(false);
    }
  };


  const handleSearchFarmer = async () => {
    if (!searchTerm.trim()) {
      toast.error('Please enter a search term');
      return;
    }

    try {
      setSearching(true);
      const response = await retailerAPI.searchFarmer(searchTerm.trim());
      
      if (response.data?.success) {
        setSelectedFarmer(response.data.data);
        setShowResults(true);
        toast.success('Farmer found!');
        
        setFeedForm(prev => ({
          ...prev,
          animalCount: response.data.data.animalCount,
        }));
      } else {
        toast.error(response.data?.message || 'Farmer not found');
        setSelectedFarmer(null);
        setShowResults(false);
      }
    } catch (error) {
      console.error('Error searching farmer:', error);
      toast.error('Error searching farmer');
      setSelectedFarmer(null);
      setShowResults(false);
    } finally {
      setSearching(false);
    }
  };

  const handleFeedFormChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFeedForm(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value,
    }));
  };

  const handleSubmitFeedSale = async (e) => {
    e.preventDefault();
    
    if (!selectedFarmer) {
      toast.error('Please select a farmer first');
      return;
    }

    if (!feedForm.brandSupplier || !feedForm.quantitySold) {
      toast.error('Please fill all required fields');
      return;
    }

    try {
      setSubmitting(true);
      const feedSaleData = {
        farmerId: selectedFarmer.farmer._id,
        farmerName: selectedFarmer.farmer.name,
        farmerPhone: selectedFarmer.farmer.phone,
        farmerCardId: selectedFarmer.farmer.cardId,
        animalCount: selectedFarmer.animalCount,
        animalTypes: selectedFarmer.animalTypes,
        ...feedForm,
        quantitySold: parseFloat(feedForm.quantitySold),
      };

      const response = await retailerAPI.createFeedSale(feedSaleData);
      
      if (response.data?.success) {
        toast.success('Feed sale recorded successfully!');
        
        setFeedForm({
          feedType: 'cattle_feed',
          brandSupplier: '',
          quantitySold: '',
          quantityUnit: 'kg',
          dateOfSale: new Date().toISOString().split('T')[0],
          feedSource: 'certified_manufacturer',
          stockAge: 'fresh',
          hasSmellMold: false,
          notes: '',
        });
        setSelectedFarmer(null);
        setSearchTerm('');
        setShowResults(false);
        
        loadDashboard();
      } else {
        toast.error(response.data?.message || 'Failed to record feed sale');
      }
    } catch (error) {
      console.error('Error submitting feed sale:', error);
      toast.error('Error submitting feed sale');
    } finally {
      setSubmitting(false);
    }
  };

  const getRiskColor = (score) => {
    if (score >= 8) return 'text-red-600 bg-red-50';
    if (score >= 6) return 'text-orange-600 bg-orange-50';
    if (score >= 4) return 'text-yellow-600 bg-yellow-50';
    return 'text-green-600 bg-green-50';
  };

  const getAMRImpactColor = (impact) => {
    switch (impact) {
      case 'critical':
        return 'text-red-600 bg-red-50';
      case 'high':
        return 'text-orange-600 bg-orange-50';
      case 'medium':
        return 'text-yellow-600 bg-yellow-50';
      default:
        return 'text-green-600 bg-green-50';
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-green-50">
      {/* Top Bar */}
      <div className="bg-white shadow-md border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div className="flex items-center gap-6">
              <div>
                <h1 className="text-2xl font-bold text-gray-900">{dashboardData?.retailerName || user?.name}</h1>
                <p className="text-sm text-gray-600">Retailer Dashboard</p>
              </div>
              <div className="hidden md:block h-8 w-px bg-gray-300"></div>
              <div>
                <p className="text-xs text-gray-500">Shop ID</p>
                <p className="text-sm font-semibold text-gray-900">{dashboardData?.shopId || 'N/A'}</p>
              </div>
            </div>
            <div className="flex items-center gap-4">
              <div className="text-right">
                <p className="text-xs text-gray-500">Today's Date</p>
                <p className="text-sm font-semibold text-gray-900">{dashboardData?.todayDate || new Date().toLocaleDateString()}</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-100">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Today's Sales</p>
                <p className="text-3xl font-bold text-gray-900 mt-2">{dashboardData?.stats?.todaySales || 0}</p>
                <p className="text-green-600 text-sm font-medium flex items-center gap-1 mt-2">
                  <FiTrendingUp className="w-4 h-4" />
                  Active
                </p>
              </div>
              <div className="p-3 bg-blue-100 rounded-lg">
                <FiShoppingCart className="w-6 h-6 text-blue-600" />
              </div>
            </div>
          </div>
          
          <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-100">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Total Sales</p>
                <p className="text-3xl font-bold text-gray-900 mt-2">{dashboardData?.stats?.totalSales || 0}</p>
                <p className="text-blue-600 text-sm font-medium flex items-center gap-1 mt-2">
                  <FiActivity className="w-4 h-4" />
                  All Time
                </p>
              </div>
              <div className="p-3 bg-green-100 rounded-lg">
                <FiPackage className="w-6 h-6 text-green-600" />
              </div>
            </div>
          </div>
          
          <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-100">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">High Risk Sales</p>
                <p className="text-3xl font-bold text-gray-900 mt-2">{dashboardData?.stats?.highRiskSales || 0}</p>
                <p className="text-red-600 text-sm font-medium flex items-center gap-1 mt-2">
                  <FiAlertTriangle className="w-4 h-4" />
                  Requires Attention
                </p>
              </div>
              <div className="p-3 bg-red-100 rounded-lg">
                <FiAlertTriangle className="w-6 h-6 text-red-600" />
              </div>
            </div>
          </div>
        </div>

        {/* Farmer Selection and Feed Entry */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-8">
          {/* Section 1: Farmer Selection */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
            <div className="flex items-center gap-3 mb-6">
              <div className="p-2 bg-blue-100 rounded-lg">
                <FiUser className="w-5 h-5 text-blue-600" />
              </div>
              <h2 className="text-xl font-bold text-gray-900">Farmer Selection</h2>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Search Farmer (Phone no., Pashu Card ID, or Farmer Name)
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    onKeyPress={(e) => e.key === 'Enter' && handleSearchFarmer()}
                    placeholder="Enter phone, card ID, or name"
                    className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                  <button
                    onClick={handleSearchFarmer}
                    disabled={searching}
                    className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
                  >
                    <FiSearch className="w-4 h-4" />
                    {searching ? 'Searching...' : 'Search'}
                  </button>
                </div>
              </div>

              {showResults && selectedFarmer && (
                <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                  <div className="flex items-start gap-3">
                    <FiCheckCircle className="w-5 h-5 text-green-600 mt-0.5" />
                    <div className="flex-1">
                      <h3 className="font-semibold text-gray-900">{selectedFarmer.farmer.name}</h3>
                      <div className="mt-2 space-y-1 text-sm text-gray-600">
                        {selectedFarmer.farmer.phone && (
                          <p>Phone: {selectedFarmer.farmer.phone}</p>
                        )}
                        {selectedFarmer.farmer.cardId && (
                          <p>Card ID: {selectedFarmer.farmer.cardId}</p>
                        )}
                        <p className="font-medium text-gray-900 mt-2">
                          Animal Count: {selectedFarmer.animalCount}
                        </p>
                        {selectedFarmer.animalTypes.length > 0 && (
                          <p className="text-gray-700">
                            Animal Types: {selectedFarmer.animalTypes.join(', ')}
                          </p>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Section 2: Feed Sales Entry */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
            <div className="flex items-center gap-3 mb-6">
              <div className="p-2 bg-green-100 rounded-lg">
                <FiShoppingCart className="w-5 h-5 text-green-600" />
              </div>
              <h2 className="text-xl font-bold text-gray-900">Feed Sales Entry</h2>
            </div>

            <form onSubmit={handleSubmitFeedSale} className="space-y-4">
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Feed Type <span className="text-red-500">*</span>
                  </label>
                  <select
                    name="feedType"
                    value={feedForm.feedType}
                    onChange={handleFeedFormChange}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    required
                  >
                    <option value="cattle_feed">Cattle Feed</option>
                    <option value="poultry_feed">Poultry Feed</option>
                    <option value="goat_feed">Goat Feed</option>
                    <option value="other">Other</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Brand / Supplier Name <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    name="brandSupplier"
                    value={feedForm.brandSupplier}
                    onChange={handleFeedFormChange}
                    placeholder="Enter brand or supplier name"
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    required
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Quantity Sold <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="number"
                      name="quantitySold"
                      value={feedForm.quantitySold}
                      onChange={handleFeedFormChange}
                      placeholder="0"
                      min="0"
                      step="0.01"
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Unit
                    </label>
                    <select
                      name="quantityUnit"
                      value={feedForm.quantityUnit}
                      onChange={handleFeedFormChange}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    >
                      <option value="kg">kg</option>
                      <option value="g">g</option>
                      <option value="ton">ton</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Date of Sale <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="date"
                    name="dateOfSale"
                    value={feedForm.dateOfSale}
                    onChange={handleFeedFormChange}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    required
                  />
                </div>
              </div>

              <div className="border-t border-gray-200 pt-4 mt-4">
                <h3 className="text-sm font-semibold text-gray-900 mb-4">Feed Quality/Source Indicators</h3>
                
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Feed Source <span className="text-red-500">*</span>
                    </label>
                    <select
                      name="feedSource"
                      value={feedForm.feedSource}
                      onChange={handleFeedFormChange}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      required
                    >
                      <option value="certified_manufacturer">Certified Manufacturer</option>
                      <option value="local_supplier">Local Supplier</option>
                      <option value="unknown">Unknown</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Fresh or Old Stock <span className="text-red-500">*</span>
                    </label>
                    <select
                      name="stockAge"
                      value={feedForm.stockAge}
                      onChange={handleFeedFormChange}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      required
                    >
                      <option value="fresh">Fresh (&lt;30 days)</option>
                      <option value="medium">Medium (30-90 days)</option>
                      <option value="old">Old (&gt;90 days)</option>
                    </select>
                  </div>

                  <div className="flex items-center gap-3">
                    <input
                      type="checkbox"
                      name="hasSmellMold"
                      checked={feedForm.hasSmellMold}
                      onChange={handleFeedFormChange}
                      className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                    />
                    <label className="text-sm font-medium text-gray-700">
                      Any smell/mold?
                    </label>
                  </div>
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting || !selectedFarmer}
                className="w-full py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed font-medium transition-colors"
              >
                {submitting ? 'Submitting...' : 'Record Feed Sale'}
              </button>
            </form>
          </div>
        </div>

        {/* Recent Sales */}
        {dashboardData?.recentSales && dashboardData.recentSales.length > 0 && (
          <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
            <h2 className="text-xl font-bold text-gray-900 mb-4">Recent Sales</h2>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-gray-200">
                    <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700">Farmer</th>
                    <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700">Feed Type</th>
                    <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700">Brand</th>
                    <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700">Quantity</th>
                    <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700">Date</th>
                    <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700">Risk Score</th>
                    <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700">AMR Impact</th>
                  </tr>
                </thead>
                <tbody>
                  {dashboardData.recentSales.map((sale, index) => (
                    <tr key={index} className="border-b border-gray-100 hover:bg-gray-50">
                      <td className="py-3 px-4 text-sm text-gray-900">{sale.farmerName}</td>
                      <td className="py-3 px-4 text-sm text-gray-600 capitalize">{sale.feedType?.replace('_', ' ')}</td>
                      <td className="py-3 px-4 text-sm text-gray-600">{sale.brandSupplier}</td>
                      <td className="py-3 px-4 text-sm text-gray-600">{sale.quantitySold} kg</td>
                      <td className="py-3 px-4 text-sm text-gray-600">
                        {new Date(sale.dateOfSale).toLocaleDateString()}
                      </td>
                      <td className="py-3 px-4">
                        <span className={`px-2 py-1 rounded-full text-xs font-semibold ${getRiskColor(sale.feedRiskScore)}`}>
                          {sale.feedRiskScore}/10
                        </span>
                      </td>
                      <td className="py-3 px-4">
                        <span className={`px-2 py-1 rounded-full text-xs font-semibold capitalize ${getAMRImpactColor(sale.expectedAMRImpact)}`}>
                          {sale.expectedAMRImpact}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default RetailerDashboard;
