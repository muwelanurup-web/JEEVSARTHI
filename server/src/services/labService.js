const LabTest = require('../models/LabTest');
const TestOrder = require('../models/TestOrder');
const LabReport = require('../models/LabReport');
const Animal = require('../models/Animal');
const Alert = require('../models/Alert');
const BlockchainRecord = require('../models/BlockchainRecord');
const Notification = require('../models/Notification');
const { generateHash } = require('../config/blockchain');
const { sendMRLViolationAlert } = require('../utils/sms');
const { sendMRLViolationEmail } = require('../utils/email');
const User = require('../models/User');

/**
 * Upload lab test result
 */
const uploadTestResult = async (testData) => {
  const {
    sampleId,
    animalId,
    farmerId,
    labOfficerId,
    medicineTested,
    mrlValue,
    allowedLimit,
    reportUrl,
    notes,
  } = testData;

  // Determine status
  const status = mrlValue > allowedLimit ? 'fail' : 'pass';

  // Create lab test
  const labTest = await LabTest.create({
    sampleId,
    animalId,
    farmerId,
    labOfficerId,
    medicineTested,
    mrlValue,
    allowedLimit,
    status,
    reportUrl,
    notes,
  });

  // Generate blockchain hash
  const hashData = {
    type: 'labtest',
    testId: labTest._id,
    sampleId: labTest.sampleId,
    animalId: labTest.animalId,
    medicineTested: labTest.medicineTested,
    mrlValue: labTest.mrlValue,
    allowedLimit: labTest.allowedLimit,
    status: labTest.status,
    timestamp: new Date(),
  };

  const blockchainHash = generateHash(hashData);
  labTest.blockchainHash = blockchainHash;
  await labTest.save();

  // Save to blockchain record
  await BlockchainRecord.create({
    hash: blockchainHash,
    type: 'labtest',
    referenceId: labTest._id,
    referenceModel: 'LabTest',
    data: hashData,
  });

  // Create alert if MRL violation
  if (status === 'fail') {
    await Alert.create({
      farmerId,
      animalId,
      labTestId: labTest._id,
      type: 'violation',
      title: 'MRL Violation Detected',
      message: `MRL violation for ${medicineTested}. Detected: ${mrlValue} mg/kg, Allowed: ${allowedLimit} mg/kg. Stop selling milk/meat immediately.`,
      severity: 'critical',
      actionRequired: true,
    });

    // Send notifications
    await sendViolationNotifications(farmerId, animalId, {
      medicine: medicineTested,
      mrlValue,
      allowedLimit,
    });
  } else {
    // Safe alert
    await Alert.create({
      farmerId,
      animalId,
      labTestId: labTest._id,
      type: 'safe',
      title: 'MRL Test Passed',
      message: `MRL test passed for ${medicineTested}. Value: ${mrlValue} mg/kg within safe limits.`,
      severity: 'low',
    });
  }

  return {
    success: true,
    message: 'Test result uploaded successfully',
    data: labTest,
  };
};

/**
 * Order a lab test (from vet)
 */
const orderTest = async (testData, vetId) => {
  const { animalId, testType, symptoms, notes, urgencyLevel, expectedDueTime } = testData;

  // Get animal to find farmer
  const animal = await Animal.findById(animalId).populate('farmerId');
  if (!animal) {
    throw new Error('Animal not found');
  }

  const testOrder = await TestOrder.create({
    animalId,
    farmerId: animal.farmerId._id || animal.farmerId,
    vetId,
    testType,
    symptoms,
    notes: notes || '',
    urgencyLevel: urgencyLevel || 'normal',
    expectedDueTime: expectedDueTime ? new Date(expectedDueTime) : null,
    status: 'pending',
  });

  // Populate and return
  await testOrder.populate([
    { path: 'animalId', select: 'pashuAadhaarId animalName species' },
    { path: 'farmerId', select: 'name email phone' },
    { path: 'vetId', select: 'name email' },
  ]);

  // Create notification for lab officers
  // In a real system, you'd notify all lab officers or nearby labs
  try {
    await Notification.create({
      userId: null, // Will be sent to all lab officers
      type: 'test_order',
      title: 'New Lab Test Order',
      message: `New ${testType} test ordered for ${animal.animalName || 'animal'}`,
      data: { testOrderId: testOrder._id },
      urgency: urgencyLevel || 'normal',
    });
  } catch (notifError) {
    console.error('Error creating notification:', notifError);
    // Continue even if notification fails
  }

  return {
    success: true,
    message: 'Test order created successfully',
    data: testOrder,
  };
};

/**
 * Get lab tests (both MRL tests and test orders)
 */
const getLabTests = async (filters = {}) => {
  // Get test orders
  const testOrderQuery = {};
  
  if (filters.status) {
    testOrderQuery.status = filters.status;
  }
  if (filters.animalId) {
    testOrderQuery.animalId = filters.animalId;
  }
  if (filters.farmerId) {
    testOrderQuery.farmerId = filters.farmerId;
  }

  const testOrders = await TestOrder.find(testOrderQuery)
    .populate('animalId', 'pashuAadhaarId animalName species')
    .populate('farmerId', 'name email phone')
    .populate('vetId', 'name email')
    .sort({ createdAt: -1 });

  // Also get MRL tests if needed
  const mrlQuery = {};
  if (filters.animalId) {
    mrlQuery.animalId = filters.animalId;
  }
  if (filters.status && ['pass', 'fail'].includes(filters.status)) {
    mrlQuery.status = filters.status;
  }

  const labTests = await LabTest.find(mrlQuery)
    .populate('animalId', 'pashuAadhaarId species')
    .populate('farmerId', 'name email phone')
    .populate('labOfficerId', 'name email')
    .sort({ testDate: -1 });

  // Combine and return test orders (prioritize test orders for lab dashboard)
  return {
    success: true,
    data: testOrders,
  };
};

/**
 * Get test details
 */
const getTestDetails = async (testId) => {
  const testOrder = await TestOrder.findById(testId)
    .populate('animalId')
    .populate('farmerId', 'name email phone aadhaarNumber')
    .populate('vetId', 'name email')
    .populate('prescriptionId');

  if (!testOrder) {
    throw new Error('Test order not found');
  }

  return {
    success: true,
    data: testOrder,
  };
};

/**
 * Update test status
 */
const updateTestStatus = async (testId, status, labOfficerId) => {
  const testOrder = await TestOrder.findById(testId);
  if (!testOrder) {
    throw new Error('Test order not found');
  }

  const oldStatus = testOrder.status;
  testOrder.status = status;

  if (status === 'sample_received') {
    testOrder.sampleReceivedAt = new Date();
    testOrder.labOfficerId = labOfficerId;

    // Notify vet and farmer
    try {
      await Notification.create({
        userId: testOrder.vetId,
        type: 'test_status_update',
        title: 'Sample Received',
        message: `Sample for ${testOrder.testType} has been received by lab`,
        data: { testOrderId: testOrder._id },
      });

      await Notification.create({
        userId: testOrder.farmerId,
        type: 'test_status_update',
        title: 'Sample Received',
        message: `Your sample for ${testOrder.testType} has been received. Report will be ready soon.`,
        data: { testOrderId: testOrder._id },
      });
    } catch (notifError) {
      console.error('Error creating notifications:', notifError);
      // Continue even if notifications fail
    }
  }

  await testOrder.save();

  await testOrder.populate([
    { path: 'animalId', select: 'pashuAadhaarId animalName species' },
    { path: 'farmerId', select: 'name email phone' },
    { path: 'vetId', select: 'name email' },
  ]);

  return {
    success: true,
    message: 'Test status updated successfully',
    data: testOrder,
  };
};

/**
 * Upload lab report
 */
const uploadLabReport = async (reportData, files) => {
  const {
    testId,
    animalId,
    testType,
    testName, // Frontend sends testName
    sampleType,
    testDate,
    resultStatus,
    values,
    notes,
  } = reportData;

  // Use testName if testType is not provided
  const finalTestType = testType || testName;

  // Get animal to find farmer
  const animal = await Animal.findById(animalId).populate('farmerId');
  if (!animal) {
    throw new Error('Animal not found');
  }

  // Handle file uploads
  let reportFileUrl = '';
  let microscopeImageUrl = '';

  if (files) {
    if (files.reportFile) {
      reportFileUrl = `/uploads/lab-reports/${files.reportFile[0].filename}`;
    }
    if (files.microscopeImage) {
      microscopeImageUrl = `/uploads/lab-reports/${files.microscopeImage[0].filename}`;
    }
  }

  // Create lab report
  const labReport = await LabReport.create({
    testOrderId: testId || null,
    animalId,
    farmerId: animal.farmerId._id || animal.farmerId,
    labOfficerId: reportData.labOfficerId,
    testType: finalTestType,
    sampleType,
    testDate: testDate ? new Date(testDate) : new Date(),
    resultStatus,
    values: values || {},
    reportFileUrl,
    microscopeImageUrl,
    notes: notes || '',
  });

  // Update test order status if linked
  if (testId) {
    await TestOrder.findByIdAndUpdate(testId, {
      status: 'completed',
      labOfficerId: reportData.labOfficerId,
    });
  }

  // Generate blockchain hash
  const hashData = {
    type: 'labreport',
    reportId: labReport._id,
    animalId: labReport.animalId,
    testType: finalTestType,
    resultStatus: labReport.resultStatus,
    timestamp: new Date(),
  };

  const blockchainHash = generateHash(hashData);
  labReport.blockchainHash = blockchainHash;
  await labReport.save();

  // Save to blockchain record
  await BlockchainRecord.create({
    hash: blockchainHash,
    type: 'labreport',
    referenceId: labReport._id,
    referenceModel: 'LabReport',
    data: hashData,
  });

  // Notify vet and farmer
  try {
    if (testId) {
      const testOrder = await TestOrder.findById(testId).populate('vetId');
      if (testOrder && testOrder.vetId) {
        await Notification.create({
          userId: testOrder.vetId._id || testOrder.vetId,
          type: 'lab_report_ready',
          title: 'Lab Report Ready',
          message: `Lab report for ${finalTestType} is now available. Animal: ${animal.animalName || 'Unknown'}`,
          data: { reportId: labReport._id, testOrderId: testId },
        });
      }
    }

    await Notification.create({
      userId: animal.farmerId._id || animal.farmerId,
      type: 'lab_report_ready',
      title: 'Lab Report Available',
      message: `Your lab report for ${animal.animalName || 'animal'} is now available. Please consult your vet for treatment.`,
      data: { reportId: labReport._id },
    });
  } catch (notifError) {
    console.error('Error creating notifications:', notifError);
    // Continue even if notifications fail
  }

  await labReport.populate([
    { path: 'animalId', select: 'pashuAadhaarId animalName species' },
    { path: 'farmerId', select: 'name email phone' },
    { path: 'labOfficerId', select: 'name email' },
  ]);

  return {
    success: true,
    message: 'Lab report uploaded successfully',
    data: labReport,
  };
};

/**
 * Get lab dashboard stats
 */
const getLabDashboard = async (labOfficerId) => {
  // Count test orders by status
  const pendingTestOrders = await TestOrder.countDocuments({
    status: { $in: ['pending', 'awaiting_sample'] },
  });
  const completedTestOrders = await TestOrder.countDocuments({
    status: 'completed',
    labOfficerId,
  });
  const urgentSamples = await TestOrder.countDocuments({
    status: { $in: ['pending', 'awaiting_sample'] },
    urgencyLevel: 'emergency',
  });

  // Count today's reports
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const reportsCompletedToday = await LabReport.countDocuments({
    labOfficerId,
    createdAt: { $gte: today },
  });

  // Count animals sent for tests
  const animalsSentForTests = await TestOrder.distinct('animalId').length;

  // MRL tests stats
  const totalMRLTests = await LabTest.countDocuments({ labOfficerId });
  const passedMRLTests = await LabTest.countDocuments({
    labOfficerId,
    status: 'pass',
  });
  const failedMRLTests = await LabTest.countDocuments({
    labOfficerId,
    status: 'fail',
  });

  return {
    success: true,
    data: {
      stats: {
        pendingTests: pendingTestOrders,
        reportsCompletedToday,
        animalsSentForTests,
        urgentSamples,
        totalMRLTests,
        passedMRLTests,
        failedMRLTests,
      },
    },
  };
};

/**
 * Send violation notifications
 */
const sendViolationNotifications = async (farmerId, animalId, data) => {
  try {
    const farmer = await User.findById(farmerId);

    if (!farmer) return;

    // SMS
    if (farmer.phone) {
      await sendMRLViolationAlert(farmer.phone, animalId, data.medicine);
    }

    // Email
    if (farmer.email) {
      await sendMRLViolationEmail(farmer.email, animalId, data.medicine);
    }
  } catch (error) {
    console.error('Notification sending error:', error);
  }
};

module.exports = {
  uploadTestResult,
  orderTest,
  getLabTests,
  getTestDetails,
  updateTestStatus,
  uploadLabReport,
  getLabDashboard,
};

