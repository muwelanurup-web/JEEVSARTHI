const News = require('../models/News');
const { SUCCESS, CREATED, NOT_FOUND, BAD_REQUEST, SERVER_ERROR } = require('../constants/statusCodes');
const multer = require('multer');
const path = require('path');
const fs = require('fs');

// Configure multer for news image uploads
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    const uploadDir = 'uploads/news';
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    cb(null, uploadDir);
  },
  filename: function (req, file, cb) {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
    cb(null, `news-${uniqueSuffix}${path.extname(file.originalname)}`);
  },
});

const fileFilter = (req, file, cb) => {
  // Accept images only
  if (file.mimetype.startsWith('image/')) {
    cb(null, true);
  } else {
    cb(new Error('Only image files are allowed'), false);
  }
};

const upload = multer({
  storage: storage,
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB
  },
  fileFilter: fileFilter,
});

// Middleware for handling file uploads
exports.uploadImage = upload.single('image');

/**
 * @route   GET /api/news
 * @desc    Get all news with pagination and filters
 * @access  Public
 */
exports.getAllNews = async (req, res) => {
  try {
    const { page = 1, limit = 12, category, search, status } = req.query;
    const skip = (parseInt(page) - 1) * parseInt(limit);

    // Build query
    let query = {};
    
    // If user is admin (authenticated), they can see all news or filter by status
    // Otherwise, only show published news
    const isAdmin = req.user && ['super_admin', 'state_admin', 'district_admin'].includes(req.user.role);
    
    if (status && status !== 'all') {
      query.status = status;
    } else if (status === 'all' && isAdmin) {
      // Admin wants to see all statuses - don't filter by status
      // (query.status remains undefined, so all news will be returned)
    } else if (!isAdmin) {
      // Non-admin users (or unauthenticated) only see published news
      query.status = 'published';
    }
    // If admin and no status specified, don't filter by status (show all)
    
    if (category && category !== 'all') {
      query.category = category;
    }

    if (search) {
      query.$or = [
        { title: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } },
        { tags: { $in: [new RegExp(search, 'i')] } }
      ];
    }

    // Get news
    const news = await News.find(query)
      .sort({ priority: -1, createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit))
      .select('-fullDescription') // Don't send full description in list
      .populate('createdBy', 'name email')
      .lean();

    const total = await News.countDocuments(query);

    // Convert image URLs to full URLs
    const baseUrl = req.protocol + '://' + req.get('host');
    const newsWithFullUrls = news.map(item => ({
      ...item,
      imageUrl: item.imageUrl.startsWith('http') 
        ? item.imageUrl 
        : `${baseUrl}${item.imageUrl.startsWith('/') ? '' : '/'}${item.imageUrl}`
    }));

    res.status(SUCCESS).json({
      success: true,
      data: newsWithFullUrls,
      total,
      page: parseInt(page),
      limit: parseInt(limit),
      totalPages: Math.ceil(total / parseInt(limit))
    });
  } catch (error) {
    console.error('Error getting news:', error);
    res.status(SERVER_ERROR).json({
      success: false,
      message: 'Error fetching news',
      error: error.message
    });
  }
};

/**
 * @route   GET /api/news/search
 * @desc    Search news (alias for getAllNews)
 * @access  Public
 */
exports.searchNews = exports.getAllNews;

/**
 * @route   GET /api/news/announcements
 * @desc    Get all announcements (news with isAnnouncement: true)
 * @access  Public
 */
exports.getAnnouncements = async (req, res) => {
  try {
    const announcements = await News.find({
      isAnnouncement: true,
      status: 'published'
    })
      .sort({ priority: -1, createdAt: -1 })
      .select('title description category createdAt')
      .lean();

    // Convert image URLs to full URLs
    const baseUrl = req.protocol + '://' + req.get('host');
    const announcementsWithFullUrls = announcements.map(item => ({
      ...item,
      imageUrl: item.imageUrl?.startsWith('http') 
        ? item.imageUrl 
        : item.imageUrl 
          ? `${baseUrl}${item.imageUrl.startsWith('/') ? '' : '/'}${item.imageUrl}`
          : null
    }));

    res.status(SUCCESS).json({
      success: true,
      data: announcementsWithFullUrls
    });
  } catch (error) {
    console.error('Error getting announcements:', error);
    res.status(SERVER_ERROR).json({
      success: false,
      message: 'Error fetching announcements',
      error: error.message
    });
  }
};

/**
 * @route   GET /api/news/:id
 * @desc    Get single news by ID
 * @access  Public
 */
exports.getNewsById = async (req, res) => {
  try {
    const news = await News.findById(req.params.id)
      .populate('createdBy', 'name email')
      .lean();

    if (!news) {
      return res.status(NOT_FOUND).json({
        success: false,
        message: 'News not found'
      });
    }

    // Only return published news unless user is admin
    if (news.status !== 'published' && (!req.user || !['super_admin', 'state_admin', 'district_admin'].includes(req.user.role))) {
      return res.status(NOT_FOUND).json({
        success: false,
        message: 'News not found'
      });
    }

    // Convert image URL to full URL
    const baseUrl = req.protocol + '://' + req.get('host');
    news.imageUrl = news.imageUrl.startsWith('http') 
      ? news.imageUrl 
      : `${baseUrl}${news.imageUrl.startsWith('/') ? '' : '/'}${news.imageUrl}`;

    res.status(SUCCESS).json({
      success: true,
      data: news
    });
  } catch (error) {
    console.error('Error getting news by ID:', error);
    res.status(SERVER_ERROR).json({
      success: false,
      message: 'Error fetching news',
      error: error.message
    });
  }
};

/**
 * @route   POST /api/admin/news
 * @desc    Create news (Admin only)
 * @access  Private (Admin)
 */
exports.createNews = async (req, res) => {
  try {
    const { title, description, fullDescription, category, tags, priority, status } = req.body;

    // Validation
    if (!title || !description || !category) {
      return res.status(BAD_REQUEST).json({
        success: false,
        message: 'Title, description, and category are required'
      });
    }

    // Handle image upload
    let imageUrl = '';
    if (req.file) {
      imageUrl = `/uploads/news/${req.file.filename}`;
    } else if (req.body.imageUrl) {
      imageUrl = req.body.imageUrl;
    } else {
      return res.status(BAD_REQUEST).json({
        success: false,
        message: 'Image is required'
      });
    }

    // Parse tags if it's a string
    let parsedTags = [];
    if (tags) {
      parsedTags = typeof tags === 'string' ? JSON.parse(tags) : tags;
    }

    const news = await News.create({
      title,
      description,
      fullDescription: fullDescription || description,
      category: category.toLowerCase(),
      imageUrl,
      tags: parsedTags,
      priority: priority ? parseInt(priority) : 0,
      status: status || 'published',
      createdBy: req.user.id
    });

    const populatedNews = await News.findById(news._id)
      .populate('createdBy', 'name email')
      .lean();

    // Convert image URL to full URL
    const baseUrl = req.protocol + '://' + req.get('host');
    populatedNews.imageUrl = populatedNews.imageUrl.startsWith('http') 
      ? populatedNews.imageUrl 
      : `${baseUrl}${populatedNews.imageUrl.startsWith('/') ? '' : '/'}${populatedNews.imageUrl}`;

    res.status(CREATED).json({
      success: true,
      data: populatedNews
    });
  } catch (error) {
    console.error('Error creating news:', error);
    
    // Delete uploaded file if news creation failed
    if (req.file && req.file.path) {
      try {
        fs.unlinkSync(req.file.path);
      } catch (unlinkError) {
        console.error('Error deleting uploaded file:', unlinkError);
      }
    }

    res.status(SERVER_ERROR).json({
      success: false,
      message: 'Error creating news',
      error: error.message
    });
  }
};

/**
 * @route   PUT /api/admin/news/:id
 * @desc    Update news (Admin only)
 * @access  Private (Admin)
 */
exports.updateNews = async (req, res) => {
  try {
    const news = await News.findById(req.params.id);

    if (!news) {
      return res.status(NOT_FOUND).json({
        success: false,
        message: 'News not found'
      });
    }

    // Get updates from req.body (FormData fields)
    const updates = {};
    
    // Update title if provided
    if (req.body.title) {
      updates.title = req.body.title;
    }
    
    // Update description if provided
    if (req.body.description) {
      updates.description = req.body.description;
    }
    
    // Update fullDescription if provided
    if (req.body.fullDescription !== undefined) {
      updates.fullDescription = req.body.fullDescription;
    }
    
    // Update category if provided
    if (req.body.category) {
      updates.category = req.body.category.toLowerCase();
    }
    
    // Update status if provided
    if (req.body.status) {
      updates.status = req.body.status;
    }
    
    // Update priority if provided
    if (req.body.priority !== undefined) {
      updates.priority = parseInt(req.body.priority) || 0;
    }
    
    // Update isAnnouncement if provided
    if (req.body.isAnnouncement !== undefined) {
      updates.isAnnouncement = req.body.isAnnouncement === 'true' || req.body.isAnnouncement === true;
    }
    
    // Handle tags if provided
    if (req.body.tags) {
      try {
        if (typeof req.body.tags === 'string') {
          updates.tags = JSON.parse(req.body.tags);
        } else if (Array.isArray(req.body.tags)) {
          updates.tags = req.body.tags;
        }
      } catch (parseError) {
        console.error('Error parsing tags:', parseError);
      }
    }
    
    // Handle image upload if provided
    if (req.file) {
      // Delete old image if exists
      if (news.imageUrl && !news.imageUrl.startsWith('http')) {
        const oldImagePath = news.imageUrl.startsWith('/') 
          ? news.imageUrl.slice(1) 
          : news.imageUrl;
        const fullPath = path.join(process.cwd(), oldImagePath);
        if (fs.existsSync(fullPath)) {
          try {
            fs.unlinkSync(fullPath);
          } catch (unlinkError) {
            console.error('Error deleting old image:', unlinkError);
          }
        }
      }
      updates.imageUrl = `/uploads/news/${req.file.filename}`;
    } else if (req.body.imageUrl) {
      // If no new file but imageUrl is provided, use it
      updates.imageUrl = req.body.imageUrl;
    }
    // If neither file nor imageUrl provided, keep existing imageUrl

    // Update news with all changes
    Object.keys(updates).forEach(key => {
      news[key] = updates[key];
    });
    
    await news.save();

    const updatedNews = await News.findById(news._id)
      .populate('createdBy', 'name email')
      .lean();

    // Convert image URL to full URL
    const baseUrl = req.protocol + '://' + req.get('host');
    updatedNews.imageUrl = updatedNews.imageUrl.startsWith('http') 
      ? updatedNews.imageUrl 
      : `${baseUrl}${updatedNews.imageUrl.startsWith('/') ? '' : '/'}${updatedNews.imageUrl}`;

    res.status(SUCCESS).json({
      success: true,
      data: updatedNews
    });
  } catch (error) {
    console.error('Error updating news:', error);
    
    // Delete uploaded file if update failed
    if (req.file && req.file.path) {
      try {
        fs.unlinkSync(req.file.path);
      } catch (unlinkError) {
        console.error('Error deleting uploaded file:', unlinkError);
      }
    }

    res.status(SERVER_ERROR).json({
      success: false,
      message: 'Error updating news',
      error: error.message
    });
  }
};

/**
 * @route   DELETE /api/admin/news/:id
 * @desc    Delete news (Admin only)
 * @access  Private (Admin)
 */
exports.deleteNews = async (req, res) => {
  try {
    const news = await News.findById(req.params.id);
    
    if (!news) {
      return res.status(NOT_FOUND).json({
        success: false,
        message: 'News not found'
      });
    }

    // Delete image file if exists
    if (news.imageUrl && !news.imageUrl.startsWith('http')) {
      const imagePath = news.imageUrl.startsWith('/') 
        ? news.imageUrl.slice(1) 
        : news.imageUrl;
      const fullPath = path.join(process.cwd(), imagePath);
      if (fs.existsSync(fullPath)) {
        try {
          fs.unlinkSync(fullPath);
        } catch (unlinkError) {
          console.error('Error deleting image file:', unlinkError);
        }
      }
    }

    await News.findByIdAndDelete(req.params.id);

    res.status(SUCCESS).json({
      success: true,
      message: 'News deleted successfully'
    });
  } catch (error) {
    console.error('Error deleting news:', error);
    res.status(SERVER_ERROR).json({
      success: false,
      message: 'Error deleting news',
      error: error.message
    });
  }
};

