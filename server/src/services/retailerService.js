const FeedSale = require('../models/FeedSale');
const User = require('../models/User');
const Animal = require('../models/Animal');
const FarmerProfile = require('../models/FarmerProfile');

/**
 * Calculate Feed Risk Score based on quality indicators
 */
const calculateFeedRiskScore = (feedData) => {
  let score = 0;
  
  // Feed Source (0-3 points)
  if (feedData.feedSource === 'certified_manufacturer') {
    score += 0;
  } else if (feedData.feedSource === 'local_supplier') {
    score += 2;
  } else {
    score += 3;
  }
  
  // Stock Age (0-3 points)
  if (feedData.stockAge === 'fresh') {
    score += 0;
  } else if (feedData.stockAge === 'medium') {
    score += 1.5;
  } else {
    score += 3;
  }
  
  // Smell/Mold (0-4 points)
  if (feedData.hasSmellMold) {
    score += 4;
  }
  
  // Ensure score is between 0-10
  return Math.min(10, Math.max(0, score));
};

/**
 * Calculate Contamination Probability
 */
const calculateContaminationProbability = (feedData) => {
  let probability = 0;
  
  // Base probability from feed source
  if (feedData.feedSource === 'certified_manufacturer') {
    probability = 5;
  } else if (feedData.feedSource === 'local_supplier') {
    probability = 25;
  } else {
    probability = 50;
  }
  
  // Add based on stock age
  if (feedData.stockAge === 'medium') {
    probability += 15;
  } else if (feedData.stockAge === 'old') {
    probability += 30;
  }
  
  // Add based on smell/mold
  if (feedData.hasSmellMold) {
    probability += 20;
  }
  
  return Math.min(100, Math.max(0, probability));
};

/**
 * Calculate Expected AMR Impact
 */
const calculateAMRImpact = (riskScore, contaminationProbability) => {
  const combinedScore = (riskScore * 10) + contaminationProbability;
  
  if (combinedScore >= 80) {
    return 'critical';
  } else if (combinedScore >= 60) {
    return 'high';
  } else if (combinedScore >= 40) {
    return 'medium';
  } else {
    return 'low';
  }
};

/**
 * Get Preferred Sampling Suggestion
 */
const getPreferredSamplingSuggestion = (amrImpact, riskScore) => {
  if (amrImpact === 'critical' || riskScore >= 8) {
    return 'Immediate sampling recommended. High risk of contamination detected.';
  } else if (amrImpact === 'high' || riskScore >= 6) {
    return 'Sampling recommended within 7 days. Monitor feed quality closely.';
  } else if (amrImpact === 'medium' || riskScore >= 4) {
    return 'Routine sampling recommended within 30 days.';
  } else {
    return 'Standard monitoring. Low risk detected.';
  }
};

/**
 * Search farmer by phone, card ID, or name
 */
const searchFarmer = async (searchTerm) => {
  try {
    // Try to find by phone
    let farmer = await User.findOne({
      role: 'farmer',
      phone: { $regex: searchTerm, $options: 'i' },
    });

    if (farmer) {
      const profile = await FarmerProfile.findOne({ farmerId: farmer._id });
      const animals = await Animal.find({ farmerId: farmer._id, isActive: true });
      
      return {
        success: true,
        data: {
          farmer: {
            _id: farmer._id,
            name: farmer.name,
            phone: farmer.phone,
            email: farmer.email,
            farmerId: profile?.farmerId || '',
            cardId: profile?.aadhaarNumber || '',
          },
          animalCount: animals.length,
          animalTypes: [...new Set(animals.map(a => a.species?.toLowerCase()).filter(Boolean))],
        },
      };
    }

    // Try to find by farmerId (card ID) or Aadhaar
    const profile = await FarmerProfile.findOne({
      $or: [
        { aadhaarNumber: { $regex: searchTerm, $options: 'i' } },
      ],
    }).populate('farmerId');

    if (profile && profile.farmerId) {
      const animals = await Animal.find({ farmerId: profile.farmerId._id, isActive: true });
      
      return {
        success: true,
        data: {
          farmer: {
            _id: profile.farmerId._id,
            name: profile.farmerId.name,
            phone: profile.farmerId.phone,
            email: profile.farmerId.email,
            farmerId: profile?.farmerId || '',
            cardId: profile?.aadhaarNumber || '',
          },
          animalCount: animals.length,
          animalTypes: [...new Set(animals.map(a => a.species?.toLowerCase()).filter(Boolean))],
        },
      };
    }

    // Try to find by name
    farmer = await User.findOne({
      role: 'farmer',
      name: { $regex: searchTerm, $options: 'i' },
    });

    if (farmer) {
      const profile = await FarmerProfile.findOne({ farmerId: farmer._id });
      const animals = await Animal.find({ farmerId: farmer._id, isActive: true });
      
      return {
        success: true,
        data: {
          farmer: {
            _id: farmer._id,
            name: farmer.name,
            phone: farmer.phone,
            email: farmer.email,
            farmerId: profile?.farmerId || '',
            cardId: profile?.aadhaarNumber || '',
          },
          animalCount: animals.length,
          animalTypes: [...new Set(animals.map(a => a.species?.toLowerCase()).filter(Boolean))],
        },
      };
    }

    return {
      success: false,
      message: 'Farmer not found',
    };
  } catch (error) {
    console.error('Error searching farmer:', error);
    throw new Error('Error searching farmer');
  }
};

/**
 * Create feed sale entry
 */
const createFeedSale = async (retailerId, feedSaleData) => {
  try {
    // Get retailer info for shopId
    const retailer = await User.findById(retailerId);
    if (!retailer) {
      throw new Error('Retailer not found');
    }

    // Calculate risk metrics
    const feedRiskScore = calculateFeedRiskScore(feedSaleData);
    const contaminationProbability = calculateContaminationProbability(feedSaleData);
    const expectedAMRImpact = calculateAMRImpact(feedRiskScore, contaminationProbability);
    const preferredSamplingSuggestion = getPreferredSamplingSuggestion(expectedAMRImpact, feedRiskScore);

    // Create feed sale
    const feedSale = new FeedSale({
      ...feedSaleData,
      retailerId,
      shopId: retailer.phone || `SHOP-${retailer._id.toString().slice(-6)}`,
      feedRiskScore,
      contaminationProbability,
      expectedAMRImpact,
      preferredSamplingSuggestion,
    });

    await feedSale.save();

    return {
      success: true,
      message: 'Feed sale recorded successfully',
      data: feedSale,
    };
  } catch (error) {
    console.error('Error creating feed sale:', error);
    throw error;
  }
};

/**
 * Get retailer dashboard stats
 */
const getRetailerDashboard = async (retailerId) => {
  try {
    const retailer = await User.findById(retailerId);
    if (!retailer) {
      throw new Error('Retailer not found');
    }

    const shopId = retailer.phone || `SHOP-${retailer._id.toString().slice(-6)}`;

    // Get today's sales
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const todaySales = await FeedSale.countDocuments({
      retailerId,
      dateOfSale: { $gte: today },
    });

    // Get total sales count
    const totalSales = await FeedSale.countDocuments({ retailerId });

    // Get high risk sales (risk score >= 6)
    const highRiskSales = await FeedSale.countDocuments({
      retailerId,
      feedRiskScore: { $gte: 6 },
    });

    // Get recent sales
    const recentSales = await FeedSale.find({ retailerId })
      .populate('farmerId', 'name phone')
      .sort({ dateOfSale: -1 })
      .limit(10)
      .select('farmerName feedType brandSupplier quantitySold dateOfSale feedRiskScore expectedAMRImpact');

    return {
      success: true,
      data: {
        retailerName: retailer.name,
        shopId,
        todayDate: new Date().toLocaleDateString('en-IN', {
          weekday: 'long',
          year: 'numeric',
          month: 'long',
          day: 'numeric',
        }),
        stats: {
          todaySales,
          totalSales,
          highRiskSales,
        },
        recentSales,
      },
    };
  } catch (error) {
    console.error('Error getting retailer dashboard:', error);
    throw error;
  }
};

/**
 * Get feed sales history
 */
const getFeedSalesHistory = async (retailerId, filters = {}) => {
  try {
    const query = { retailerId };

    if (filters.farmerId) {
      query.farmerId = filters.farmerId;
    }

    if (filters.startDate || filters.endDate) {
      query.dateOfSale = {};
      if (filters.startDate) {
        query.dateOfSale.$gte = new Date(filters.startDate);
      }
      if (filters.endDate) {
        query.dateOfSale.$lte = new Date(filters.endDate);
      }
    }

    if (filters.feedType) {
      query.feedType = filters.feedType;
    }

    const sales = await FeedSale.find(query)
      .populate('farmerId', 'name phone')
      .sort({ dateOfSale: -1 })
      .limit(filters.limit || 50);

    return {
      success: true,
      data: sales,
    };
  } catch (error) {
    console.error('Error getting feed sales history:', error);
    throw error;
  }
};

/**
 * Get retailer analytics data for charts
 */
const getRetailerAnalytics = async (retailerId, dateRange = 'Last 30 Days') => {
  try {
    // Calculate date range
    let startDate = new Date();
    switch (dateRange) {
      case 'Daily':
        startDate.setDate(startDate.getDate() - 1);
        break;
      case 'Last 7 Days':
        startDate.setDate(startDate.getDate() - 7);
        break;
      case 'Last 30 Days':
        startDate.setDate(startDate.getDate() - 30);
        break;
      case 'Last 90 Days':
        startDate.setDate(startDate.getDate() - 90);
        break;
      case 'Last Year':
        startDate.setFullYear(startDate.getFullYear() - 1);
        break;
      default:
        startDate.setDate(startDate.getDate() - 30);
    }

    // Get all sales in date range
    const sales = await FeedSale.find({
      retailerId,
      dateOfSale: { $gte: startDate },
    }).sort({ dateOfSale: 1 });

    // 1. Feed Sales Trend (Daily)
    const salesTrend = {};
    sales.forEach(sale => {
      const date = new Date(sale.dateOfSale).toISOString().split('T')[0];
      if (!salesTrend[date]) {
        salesTrend[date] = { date, sales: 0, quantity: 0, riskScore: 0, count: 0 };
      }
      salesTrend[date].sales += 1;
      salesTrend[date].quantity += sale.quantitySold || 0;
      salesTrend[date].riskScore += sale.feedRiskScore || 0;
      salesTrend[date].count += 1;
    });

    const salesTrendData = Object.values(salesTrend).map(item => ({
      date: new Date(item.date).toLocaleDateString('en-IN', { month: 'short', day: 'numeric' }),
      sales: item.sales,
      quantity: Math.round(item.quantity * 100) / 100,
      avgRiskScore: item.count > 0 ? Math.round((item.riskScore / item.count) * 100) / 100 : 0,
    }));

    // 2. Feed Type Distribution (Pie Chart)
    const feedTypeDistribution = {};
    sales.forEach(sale => {
      const type = sale.feedType || 'other';
      if (!feedTypeDistribution[type]) {
        feedTypeDistribution[type] = { type: type.replace('_', ' '), count: 0, quantity: 0 };
      }
      feedTypeDistribution[type].count += 1;
      feedTypeDistribution[type].quantity += sale.quantitySold || 0;
    });

    const feedTypeData = Object.values(feedTypeDistribution).map(item => ({
      name: item.type.charAt(0).toUpperCase() + item.type.slice(1),
      value: item.count,
      quantity: Math.round(item.quantity * 100) / 100,
    }));

    // 3. Risk Score Distribution
    const riskDistribution = {
      low: { label: 'Low (0-3)', count: 0, color: '#10b981' },
      medium: { label: 'Medium (4-6)', count: 0, color: '#f59e0b' },
      high: { label: 'High (7-8)', count: 0, color: '#f97316' },
      critical: { label: 'Critical (9-10)', count: 0, color: '#ef4444' },
    };

    sales.forEach(sale => {
      const score = sale.feedRiskScore || 0;
      if (score <= 3) {
        riskDistribution.low.count += 1;
      } else if (score <= 6) {
        riskDistribution.medium.count += 1;
      } else if (score <= 8) {
        riskDistribution.high.count += 1;
      } else {
        riskDistribution.critical.count += 1;
      }
    });

    const riskDistributionData = Object.values(riskDistribution).map(item => ({
      name: item.label,
      value: item.count,
      fill: item.color,
    }));

    // 4. AMR Impact Distribution
    const amrImpactDistribution = {
      low: { label: 'Low', count: 0, color: '#10b981' },
      medium: { label: 'Medium', count: 0, color: '#f59e0b' },
      high: { label: 'High', count: 0, color: '#f97316' },
      critical: { label: 'Critical', count: 0, color: '#ef4444' },
    };

    sales.forEach(sale => {
      const impact = sale.expectedAMRImpact || 'low';
      if (amrImpactDistribution[impact]) {
        amrImpactDistribution[impact].count += 1;
      }
    });

    const amrImpactData = Object.values(amrImpactDistribution).map(item => ({
      name: item.label,
      value: item.count,
      fill: item.color,
    }));

    // 5. Feed Source Distribution
    const feedSourceDistribution = {};
    sales.forEach(sale => {
      const source = sale.feedSource || 'unknown';
      const sourceLabel = source === 'certified_manufacturer' ? 'Certified' : 
                         source === 'local_supplier' ? 'Local Supplier' : 'Unknown';
      if (!feedSourceDistribution[sourceLabel]) {
        feedSourceDistribution[sourceLabel] = 0;
      }
      feedSourceDistribution[sourceLabel] += 1;
    });

    const feedSourceData = Object.entries(feedSourceDistribution).map(([name, value]) => ({
      name,
      value,
    }));

    // 6. Top Farmers (by sales count)
    const farmerSales = {};
    sales.forEach(sale => {
      const farmerId = sale.farmerId?.toString() || 'unknown';
      if (!farmerSales[farmerId]) {
        farmerSales[farmerId] = {
          farmerId: sale.farmerId,
          farmerName: sale.farmerName || 'Unknown',
          count: 0,
          totalQuantity: 0,
        };
      }
      farmerSales[farmerId].count += 1;
      farmerSales[farmerId].totalQuantity += sale.quantitySold || 0;
    });

    const topFarmersData = Object.values(farmerSales)
      .sort((a, b) => b.count - a.count)
      .slice(0, 5)
      .map((item, index) => ({
        rank: index + 1,
        name: item.farmerName,
        sales: item.count,
        quantity: Math.round(item.totalQuantity * 100) / 100,
      }));

    // 7. Risk Score Trend (Weekly)
    const weeklyRiskTrend = {};
    sales.forEach(sale => {
      const date = new Date(sale.dateOfSale);
      const weekStart = new Date(date);
      weekStart.setDate(date.getDate() - date.getDay()); // Start of week
      const weekKey = weekStart.toISOString().split('T')[0];
      
      if (!weeklyRiskTrend[weekKey]) {
        weeklyRiskTrend[weekKey] = { week: weekKey, riskScore: 0, count: 0 };
      }
      weeklyRiskTrend[weekKey].riskScore += sale.feedRiskScore || 0;
      weeklyRiskTrend[weekKey].count += 1;
    });

    const weeklyRiskData = Object.values(weeklyRiskTrend)
      .sort((a, b) => new Date(a.week) - new Date(b.week))
      .map(item => ({
        week: new Date(item.week).toLocaleDateString('en-IN', { month: 'short', day: 'numeric' }),
        avgRiskScore: item.count > 0 ? Math.round((item.riskScore / item.count) * 100) / 100 : 0,
      }));

    return {
      success: true,
      data: {
        salesTrend: salesTrendData,
        feedTypeDistribution: feedTypeData,
        riskDistribution: riskDistributionData,
        amrImpactDistribution: amrImpactData,
        feedSourceDistribution: feedSourceData,
        topFarmers: topFarmersData,
        weeklyRiskTrend: weeklyRiskData,
      },
    };
  } catch (error) {
    console.error('Error getting retailer analytics:', error);
    throw error;
  }
};

module.exports = {
  searchFarmer,
  createFeedSale,
  getRetailerDashboard,
  getFeedSalesHistory,
  getRetailerAnalytics,
};

