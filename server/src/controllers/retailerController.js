const retailerService = require('../services/retailerService');
const { SUCCESS, BAD_REQUEST, NOT_FOUND } = require('../constants/statusCodes');

/**
 * Search farmer by phone, card ID, or name
 */
const searchFarmer = async (req, res) => {
  try {
    const { searchTerm } = req.params;

    if (!searchTerm || searchTerm.trim().length === 0) {
      return res.status(BAD_REQUEST).json({
        success: false,
        message: 'Search term is required',
      });
    }

    const result = await retailerService.searchFarmer(searchTerm.trim());

    if (!result.success) {
      return res.status(NOT_FOUND).json(result);
    }

    res.status(SUCCESS).json(result);
  } catch (error) {
    console.error('Error in searchFarmer controller:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Error searching farmer',
    });
  }
};

/**
 * Create feed sale entry
 */
const createFeedSale = async (req, res) => {
  try {
    const retailerId = req.user._id;
    const feedSaleData = req.body;

    // Validate required fields
    if (!feedSaleData.farmerId) {
      return res.status(BAD_REQUEST).json({
        success: false,
        message: 'Farmer ID is required',
      });
    }

    if (!feedSaleData.feedType || !feedSaleData.brandSupplier || !feedSaleData.quantitySold) {
      return res.status(BAD_REQUEST).json({
        success: false,
        message: 'Feed type, brand/supplier, and quantity are required',
      });
    }

    const result = await retailerService.createFeedSale(retailerId, feedSaleData);

    res.status(SUCCESS).json(result);
  } catch (error) {
    console.error('Error in createFeedSale controller:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Error creating feed sale',
    });
  }
};

/**
 * Get retailer dashboard
 */
const getRetailerDashboard = async (req, res) => {
  try {
    const retailerId = req.user._id;
    const result = await retailerService.getRetailerDashboard(retailerId);

    res.status(SUCCESS).json(result);
  } catch (error) {
    console.error('Error in getRetailerDashboard controller:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Error getting retailer dashboard',
    });
  }
};

/**
 * Get feed sales history
 */
const getFeedSalesHistory = async (req, res) => {
  try {
    const retailerId = req.user._id;
    const filters = req.query;

    const result = await retailerService.getFeedSalesHistory(retailerId, filters);

    res.status(SUCCESS).json(result);
  } catch (error) {
    console.error('Error in getFeedSalesHistory controller:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Error getting feed sales history',
    });
  }
};

/**
 * Get retailer analytics for charts
 */
const getRetailerAnalytics = async (req, res) => {
  try {
    const retailerId = req.user._id;
    const { dateRange = 'Last 30 Days' } = req.query;

    const result = await retailerService.getRetailerAnalytics(retailerId, dateRange);

    res.status(SUCCESS).json(result);
  } catch (error) {
    console.error('Error in getRetailerAnalytics controller:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Error getting retailer analytics',
    });
  }
};

module.exports = {
  searchFarmer,
  createFeedSale,
  getRetailerDashboard,
  getFeedSalesHistory,
  getRetailerAnalytics,
};

