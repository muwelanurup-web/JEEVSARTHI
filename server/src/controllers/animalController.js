const Animal = require('../models/Animal');
const Treatment = require('../models/Treatment');
const { SUCCESS, NOT_FOUND, BAD_REQUEST } = require('../constants/statusCodes');
const { verifyQRToken } = require('../utils/hmac');
const jsQR = require('jsqr');
const sharp = require('sharp');
const { BrowserMultiFormatReader } = require('@zxing/library');

/**
 * Scan barcode from image buffer using ZXing
 * @param {Buffer} imageBuffer - Image buffer
 * @param {number} width - Image width
 * @param {number} height - Image height
 * @returns {Promise<string|null>} Barcode data or null
 */
const scanBarcodeFromImage = async (imageBuffer, width, height) => {
  try {
    const zxing = require('@zxing/library');
    const { MultiFormatReader, RGBLuminanceSource, BinaryBitmap, HybridBinarizer, DecodeHintType, BarcodeFormat } = zxing;
    
    // Get grayscale image data with better processing for barcode detection
    const processedImage = await sharp(imageBuffer)
      .greyscale()
      .normalize()
      .sharpen({ sigma: 1.5 })
      .raw()
      .toBuffer();
    
    // Get actual dimensions
    const metadata = await sharp(imageBuffer).metadata();
    const imgWidth = metadata.width || width;
    const imgHeight = metadata.height || height;
    const pixelCount = imgWidth * imgHeight;
    
    // Convert to Uint8ClampedArray
    const imageData = new Uint8ClampedArray(processedImage);
    
    // Create RGBLuminanceSource (ZXing expects RGB but we have grayscale, so we'll replicate)
    // For better barcode detection, we'll use the grayscale value for all RGB channels
    const rgbData = new Uint8ClampedArray(pixelCount * 3);
    for (let i = 0; i < imageData.length && i < pixelCount; i++) {
      const gray = imageData[i];
      rgbData[i * 3] = gray;     // R
      rgbData[i * 3 + 1] = gray; // G
      rgbData[i * 3 + 2] = gray; // B
    }
    
    // Create luminance source
    const luminanceSource = new RGBLuminanceSource(rgbData, imgWidth, imgHeight);
    
    // Create binary bitmap
    const binaryBitmap = new BinaryBitmap(new HybridBinarizer(luminanceSource));
    
    // Create reader with hints for barcode formats
    const reader = new MultiFormatReader();
    const hints = new Map();
    
    // Set possible barcode formats (most common ones first)
    const formats = [
      BarcodeFormat.CODE_128,  // Most common for ear tags
      BarcodeFormat.CODE_39,
      BarcodeFormat.EAN_13,
      BarcodeFormat.EAN_8,
      BarcodeFormat.CODE_93,
      BarcodeFormat.CODABAR,
      BarcodeFormat.UPC_A,
      BarcodeFormat.UPC_E,
      BarcodeFormat.ITF,
    ];
    
    hints.set(DecodeHintType.POSSIBLE_FORMATS, formats);
    hints.set(DecodeHintType.TRY_HARDER, true); // Try harder to decode
    reader.setHints(hints);
    
    // Try to decode
    const result = reader.decode(binaryBitmap);
    
    if (result && result.getText) {
      const text = result.getText();
      if (text && text.trim().length > 0) {
        return text.trim();
      }
    }
    
    return null;
  } catch (error) {
    // Barcode not found or error - return null (don't log, it's expected to fail often)
    // Only log if it's an unexpected error
    if (error.message && !error.message.includes('NotFoundException')) {
      // Don't log NotFoundException as it's expected
    }
    return null;
  }
};

/**
 * Mask sensitive farmer data
 * @param {Object} animal - Animal object with populated farmerId
 * @returns {Object} Sanitized animal object
 */
const maskFarmerData = (animal) => {
  if (!animal.farmerId) return animal;
  
  const sanitized = { ...animal.toObject ? animal.toObject() : animal };
  
  if (sanitized.farmerId && typeof sanitized.farmerId === 'object') {
    // Mask phone number (show only last 4 digits)
    if (sanitized.farmerId.phone) {
      const phone = sanitized.farmerId.phone;
      sanitized.farmerId.phone = phone.length > 4 
        ? '****' + phone.slice(-4) 
        : '****';
    }
    
    // Remove sensitive fields
    delete sanitized.farmerId.password;
    delete sanitized.farmerId.resetPasswordToken;
    delete sanitized.farmerId.resetPasswordExpire;
    
    // Keep only essential farmer info
    sanitized.farmerId = {
      _id: sanitized.farmerId._id,
      name: sanitized.farmerId.name,
      email: sanitized.farmerId.email ? sanitized.farmerId.email.replace(/(.{2})(.*)(@.*)/, '$1***$3') : undefined,
      phone: sanitized.farmerId.phone,
    };
  }
  
  return sanitized;
};

/**
 * @route   GET /api/animal/scan
 * @desc    Get animal by tag ID (for QR scanning)
 */
exports.getByTag = async (req, res, next) => {
  try {
    const { tagId, token } = req.query;
    const logger = require('../config/logger');

    logger.info(`QR Scan request - tagId: ${tagId}, token: ${token ? 'provided' : 'not provided'}`);

    if (!tagId) {
      logger.warn('QR Scan: Tag ID is missing');
      return res.status(400).json({
        success: false,
        message: 'Tag ID is required',
      });
    }

    // Optional: Verify token if provided
    if (token && !verifyQRToken(tagId, token)) {
      logger.warn(`QR Scan: Invalid token for tagId: ${tagId}`);
      return res.status(401).json({
        success: false,
        message: 'Invalid token',
      });
    }

    // Try to normalize the tagId (handle both uppercase and numeric)
    let searchTagId = tagId;
    // If it's numeric (barcode), keep as is; otherwise uppercase
    if (!/^\d+$/.test(tagId)) {
      searchTagId = tagId.toUpperCase();
    }
    
    logger.info(`QR Scan: Searching for animal with tagId: ${searchTagId}`);

    // Find animal by tagId, pashuAadhaarId, or earTagNumber
    const animal = await Animal.findOne({
      $or: [
        { tagId: searchTagId },
        { pashuAadhaarId: searchTagId },
        { earTagNumber: searchTagId }, // Support barcode scanning
      ],
      isActive: true,
    })
      .populate('farmerId', 'name email phone')
      .populate('latestTreatment')
      .lean();

    if (!animal) {
      logger.warn(`QR Scan: Animal not found for tagId: ${searchTagId}`);
      
      // Check if animal exists but is inactive
      const inactiveAnimal = await Animal.findOne({
        $or: [
          { tagId: searchTagId },
          { pashuAadhaarId: searchTagId },
          { earTagNumber: searchTagId },
        ],
      }).lean();
      
      if (inactiveAnimal) {
        logger.warn(`QR Scan: Animal found but is inactive for tagId: ${searchTagId}`);
        return res.status(403).json({
          success: false,
          message: 'Animal tag has been deactivated',
        });
      }
      
      return res.status(NOT_FOUND).json({
        success: false,
        message: 'Animal not found. Please verify the QR code or barcode is correct.',
        tagId: searchTagId, // Include tagId for client-side pre-filling
      });
    }

    logger.info(`QR Scan: Animal found - ID: ${animal._id}, Name: ${animal.animalName || 'Unnamed'}`);

    // Sanitize response (mask sensitive data)
    const sanitizedAnimal = maskFarmerData(animal);

    // Log scan event (optional - for audit)
    // await logScanEvent(req.ip, tagId, animal._id);

    res.status(SUCCESS).json({
      success: true,
      animal: sanitizedAnimal,
    });
  } catch (error) {
    const logger = require('../config/logger');
    logger.error(`QR Scan Error: ${error.message}`, error);
    next(error);
  }
};

/**
 * @route   POST /api/animal/scan/image
 * @desc    Extract QR code from uploaded image and get animal details
 */
exports.scanFromImage = async (req, res, next) => {
  try {
    const logger = require('../config/logger');
    const { image } = req.body; // Base64 image string

    if (!image) {
      return res.status(BAD_REQUEST).json({
        success: false,
        message: 'Image is required',
      });
    }

    logger.info('QR Scan from Image: Processing image...');

    try {
      // Remove data URL prefix if present
      let base64Data = image;
      if (typeof image === 'string' && image.includes(',')) {
        base64Data = image.split(',')[1];
      }

      // Validate base64 string
      if (!base64Data || typeof base64Data !== 'string') {
        return res.status(BAD_REQUEST).json({
          success: false,
          message: 'Invalid image data format. Please provide a valid base64 image string.',
        });
      }

      // Convert base64 to buffer
      let imageBuffer;
      try {
        imageBuffer = Buffer.from(base64Data, 'base64');
        if (imageBuffer.length === 0) {
          throw new Error('Empty buffer');
        }
      } catch (bufferError) {
        logger.error(`QR Scan from Image: Invalid base64 data - ${bufferError.message}`);
        return res.status(BAD_REQUEST).json({
          success: false,
          message: 'Invalid base64 image data. Please ensure the image is properly encoded.',
        });
      }

      // Load and process image with Sharp
      const sharpImage = sharp(imageBuffer);
      const metadata = await sharpImage.metadata();
      const width = metadata.width;
      const height = metadata.height;

      // Get raw pixel data (RGBA format) for initial QR scan
      const { data, info } = await sharpImage
        .raw()
        .ensureAlpha()
        .toBuffer({ resolveWithObject: true });

      // Convert buffer to Uint8ClampedArray for jsQR
      const imageData = new Uint8ClampedArray(data);

      // Try to decode QR code first
      let code = jsQR(imageData, width, height);
      let scanType = 'qr';

      if (!code) {
        // If QR code not found, try image enhancement for better detection
        logger.info('QR Scan from Image: No QR code found, trying image enhancement...');
        
        try {
          // Create fresh sharp instances from original buffer for each enhancement attempt
          // Process all image variants first (needed for both QR and barcode scanning)
          
          // Method 1: Enhance contrast and sharpen
          const enhancedSharp = sharp(imageBuffer)
            .greyscale()
            .normalize()
            .sharpen();
          
          const enhancedBuffer = await enhancedSharp.toBuffer();
          const enhancedMetadata = await sharp(enhancedBuffer).metadata();
          const enhancedRaw = await sharp(enhancedBuffer)
            .raw()
            .ensureAlpha()
            .toBuffer();
          
          const enhancedImageData = new Uint8ClampedArray(enhancedRaw);
          code = jsQR(enhancedImageData, enhancedMetadata.width, enhancedMetadata.height);
          
          // Method 2: Convert to binary (black and white) for better barcode detection
          const binarySharp = sharp(imageBuffer)
            .greyscale()
            .threshold(128);
          
          const binaryBuffer = await binarySharp.toBuffer();
          const binaryMetadata = await sharp(binaryBuffer).metadata();
          const binaryRaw = await sharp(binaryBuffer)
            .raw()
            .ensureAlpha()
            .toBuffer();
          
          const binaryImageData = new Uint8ClampedArray(binaryRaw);
          if (!code) {
            code = jsQR(binaryImageData, binaryMetadata.width, binaryMetadata.height);
          }
          
          // Method 3: Invert colors (sometimes helps with barcodes)
          const invertedSharp = sharp(imageBuffer)
            .greyscale()
            .negate()
            .normalize();
          
          const invertedBuffer = await invertedSharp.toBuffer();
          const invertedMetadata = await sharp(invertedBuffer).metadata();
          const invertedRaw = await sharp(invertedBuffer)
            .raw()
            .ensureAlpha()
            .toBuffer();
          
          const invertedImageData = new Uint8ClampedArray(invertedRaw);
          if (!code) {
            code = jsQR(invertedImageData, invertedMetadata.width, invertedMetadata.height);
          }
          
          // If QR code still not found, try barcode scanning
          if (!code) {
            logger.info('QR Scan from Image: No QR code found, trying barcode scanning...');
            
            try {
              // Try barcode scanning on multiple processed versions of the image
              let barcodeData = null;
              
              // Method 1: Try on enhanced image (greyscale, normalized, sharpened)
              barcodeData = await scanBarcodeFromImage(enhancedBuffer, enhancedMetadata.width, enhancedMetadata.height);
              
              if (!barcodeData) {
                // Method 2: Try on binary image (black and white threshold)
                barcodeData = await scanBarcodeFromImage(binaryBuffer, binaryMetadata.width, binaryMetadata.height);
              }
              
              if (!barcodeData) {
                // Method 3: Try on inverted image
                barcodeData = await scanBarcodeFromImage(invertedBuffer, invertedMetadata.width, invertedMetadata.height);
              }
              
              if (!barcodeData) {
                // Method 4: Try with higher contrast
                const highContrastSharp = sharp(imageBuffer)
                  .greyscale()
                  .normalize({ lower: 10, upper: 240 })
                  .sharpen({ sigma: 2 });
                
                const highContrastBuffer = await highContrastSharp.toBuffer();
                const highContrastMetadata = await sharp(highContrastBuffer).metadata();
                barcodeData = await scanBarcodeFromImage(highContrastBuffer, highContrastMetadata.width, highContrastMetadata.height);
              }
              
              if (!barcodeData) {
                // Method 5: Try with different threshold (adaptive)
                const adaptiveBinarySharp = sharp(imageBuffer)
                  .greyscale()
                  .threshold(100); // Lower threshold for darker images
                
                const adaptiveBinaryBuffer = await adaptiveBinarySharp.toBuffer();
                const adaptiveBinaryMetadata = await sharp(adaptiveBinaryBuffer).metadata();
                barcodeData = await scanBarcodeFromImage(adaptiveBinaryBuffer, adaptiveBinaryMetadata.width, adaptiveBinaryMetadata.height);
              }
              
              if (!barcodeData) {
                // Method 6: Try on original image with resize (sometimes larger helps)
                const resizedSharp = sharp(imageBuffer)
                  .resize({ width: width * 2, height: height * 2, kernel: 'lanczos3' })
                  .greyscale()
                  .normalize();
                
                const resizedBuffer = await resizedSharp.toBuffer();
                const resizedMetadata = await sharp(resizedBuffer).metadata();
                barcodeData = await scanBarcodeFromImage(resizedBuffer, resizedMetadata.width, resizedMetadata.height);
              }
              
              if (barcodeData) {
                logger.info(`QR Scan from Image: Barcode extracted - ${barcodeData}`);
                // Use barcode data as tagId
                code = { data: barcodeData };
                scanType = 'barcode';
              }
            } catch (barcodeError) {
              logger.warn(`Barcode scan error: ${barcodeError.message}`, barcodeError);
            }
            
            if (!code) {
              logger.warn('QR Scan from Image: No QR code or barcode found after all attempts');
              return res.status(BAD_REQUEST).json({
                success: false,
                message: 'No QR code or barcode found in the image. Please ensure the image is clear and contains a valid code.',
                scanType: 'none',
                suggestion: 'Make sure the image is well-lit, the code is clearly visible, and try taking a new photo with better lighting.',
              });
            }
          }
        } catch (enhancementError) {
          logger.error(`Image enhancement error: ${enhancementError.message}`, enhancementError);
          return res.status(BAD_REQUEST).json({
            success: false,
            message: 'Failed to process image. Please ensure the image is clear and contains a valid QR code.',
            scanType: 'error',
          });
        }
      }

      const qrData = code.data;
      logger.info(`QR Scan from Image: Code extracted (${scanType}) - ${qrData}`);

      // Check if it's a farmer QR code (JSON format) - MUST check before tagId extraction
      let isFarmerQR = false;
      try {
        const parsedQR = JSON.parse(qrData);
        if (parsedQR && parsedQR.type === 'farmer_card' && parsedQR.farmer_id) {
          isFarmerQR = true;
          logger.info(`QR Scan from Image: Detected farmer QR code for farmer_id: ${parsedQR.farmer_id}`);
          // Return the QR data so frontend can use it with chemist API
          return res.status(SUCCESS).json({
            success: true,
            isFarmerQR: true,
            qrData: qrData, // Return the raw QR data for frontend to process
            farmerId: parsedQR.farmer_id,
          });
        }
      } catch (e) {
        // Not JSON or parse failed, continue with animal QR processing
        logger.debug(`QR Scan from Image: Not a farmer QR code (JSON parse failed or not JSON), continuing with animal QR processing`);
      }

      // Extract tagId from QR data (could be URL or plain tag)
      let tagId = qrData;
      let token = null;

      // Try to extract tagId from different QR formats
      // Format 1: Query parameter format - ?tagId=PASHU-123456
      if (qrData.includes('tagId=')) {
        const urlParams = new URLSearchParams(qrData.split('?')[1] || '');
        tagId = urlParams.get('tagId') || qrData;
        token = urlParams.get('token');
      }
      // Format 2: Path-based URL - /VERIFY/PASHU-123456 or /verify/PASHU-123456
      else if (qrData.match(/\/verify\/?/i)) {
        // Extract the last segment after /verify/ or /VERIFY/
        const match = qrData.match(/\/verify\/?([^/?]+)/i);
        if (match && match[1]) {
          tagId = match[1].trim();
        } else {
          // Fallback: try to extract from URL path
          try {
            const url = new URL(qrData);
            const pathParts = url.pathname.split('/').filter(p => p);
            // Get the last non-empty segment
            if (pathParts.length > 0) {
              tagId = pathParts[pathParts.length - 1];
            }
          } catch (e) {
            // If URL parsing fails, try regex on the whole string
            const pathMatch = qrData.match(/(?:^|\/)(PASHU-[A-Z0-9-]+)(?:\?|$|\/)/i);
            if (pathMatch && pathMatch[1]) {
              tagId = pathMatch[1];
            }
          }
        }
      }
      // Format 3: URL with /scan? format
      else if (qrData.includes('/scan?')) {
        try {
          const url = new URL(qrData);
          tagId = url.searchParams.get('tagId') || qrData;
          token = url.searchParams.get('token');
        } catch (e) {
          // If URL parsing fails, try to extract PASHU-XXXXX pattern
          const tagMatch = qrData.match(/(PASHU-[A-Z0-9-]+)/i);
          if (tagMatch && tagMatch[1]) {
            tagId = tagMatch[1];
          }
        }
      }
      // Format 4: Try to extract PASHU-XXXXX pattern from any string
      else {
        const tagMatch = qrData.match(/(PASHU-[A-Z0-9-]+)/i);
        if (tagMatch && tagMatch[1]) {
          tagId = tagMatch[1];
        }
      }

      // Clean up tagId (remove any trailing slashes, query params, etc.)
      if (tagId) {
        tagId = tagId.split('?')[0].split('/').pop().trim();
      }

      if (!tagId || tagId.length === 0) {
        logger.warn(`QR Scan from Image: Could not extract tagId from QR data: ${qrData}`);
        return res.status(BAD_REQUEST).json({
          success: false,
          message: 'Invalid QR code format. Could not extract tag ID.',
          qrData: qrData, // Include raw QR data for debugging
        });
      }

      // Now use the existing getByTag logic
      // Handle both numeric (barcode) and text (QR) tagIds
      let searchTagId = tagId;
      if (!/^\d+$/.test(tagId)) {
        searchTagId = tagId.toUpperCase();
      }
      
      logger.info(`QR Scan from Image: Searching for animal with tagId: ${searchTagId}`);

      const animal = await Animal.findOne({
        $or: [
          { tagId: searchTagId },
          { pashuAadhaarId: searchTagId },
          { earTagNumber: searchTagId }, // Support barcode scanning
        ],
        isActive: true,
      })
        .populate('farmerId', 'name email phone')
        .populate('latestTreatment')
        .lean();

      if (!animal) {
        logger.warn(`QR Scan from Image: Animal not found for tagId: ${searchTagId}`);
        return res.status(NOT_FOUND).json({
          success: false,
          message: 'Animal not found. Please verify the QR code is correct.',
          qrData: qrData, // Include raw QR data for client-side processing
          tagId: tagId, // Include extracted tagId for pre-filling form
        });
      }

      logger.info(`QR Scan from Image: Animal found - ID: ${animal._id}, Name: ${animal.animalName || 'Unnamed'}`);

      const sanitizedAnimal = maskFarmerData(animal);

      res.status(SUCCESS).json({
        success: true,
        data: sanitizedAnimal,
      });
    } catch (imageError) {
      logger.error(`QR Scan from Image Error: ${imageError.message}`, imageError);
      return res.status(BAD_REQUEST).json({
        success: false,
        message: 'Failed to process image. Please ensure it is a valid image file.',
      });
    }
  } catch (error) {
    const logger = require('../config/logger');
    logger.error(`QR Scan from Image Error: ${error.message}`, error);
    next(error);
  }
};

/**
 * @route   POST /api/animal/scan/log
 * @desc    Log scan event (for audit trail)
 */
exports.logScanEvent = async (req, res, next) => {
  try {
    const { tagId, animalId, scanType = 'qr' } = req.body;
    
    // TODO: Implement audit log storage
    // const auditLog = await AuditLog.create({
    //   tagId,
    //   animalId,
    //   scanType,
    //   scannedBy: req.user?.id,
    //   ipAddress: req.ip,
    //   timestamp: new Date(),
    // });

    res.status(SUCCESS).json({
      success: true,
      message: 'Scan event logged',
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @route   PATCH /api/animal/:id/deactivateTag
 * @desc    Deactivate animal tag
 */
exports.deactivateTag = async (req, res, next) => {
  try {
    const { id } = req.params;
    
    const animal = await Animal.findById(id);
    
    if (!animal) {
      return res.status(NOT_FOUND).json({
        success: false,
        message: 'Animal not found',
      });
    }

    // Check if user owns this animal
    if (animal.farmerId.toString() !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Access denied',
      });
    }

    animal.isActive = false;
    animal.tagId = null; // Remove tag ID
    await animal.save();

    res.status(SUCCESS).json({
      success: true,
      message: 'Tag deactivated successfully',
      data: animal,
    });
  } catch (error) {
    next(error);
  }
};

