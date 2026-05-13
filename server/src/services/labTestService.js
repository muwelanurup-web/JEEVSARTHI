const LabTestNew = require('../models/LabTestNew');
const Animal = require('../models/Animal');
const User = require('../models/User');
const mrlService = require('./mrlService');

/**
 * Lab Test Service - Handles lab test operations
 */

/**
 * Create a new lab test order (by Vet)
 */
const createLabTest = async (testData, vetId) => {
  try {
    // Validate animal exists
    const animal = await Animal.findById(testData.animalId);
    if (!animal) {
      throw new Error('Animal not found');
    }

    // Create lab test
    const labTest = await LabTestNew.create({
      animalId: testData.animalId,
      orderedByVetId: vetId,
      testType: testData.testType,
      testNames: Array.isArray(testData.testNames) ? testData.testNames : [testData.testNames],
      sampleType: testData.sampleType,
      urgency: testData.urgency || 'Normal',
      expectedDueTime: testData.expectedDueTime ? new Date(testData.expectedDueTime) : null,
      status: 'PENDING',
      notes: testData.notes || '',
    });

    // Populate and return
    await labTest.populate([
      { path: 'animalId', select: 'animalName species pashuAadhaarId tagId' },
      { path: 'orderedByVetId', select: 'name email' },
    ]);

    return {
      success: true,
      message: 'Lab test ordered successfully',
      data: labTest,
    };
  } catch (error) {
    console.error('Error creating lab test:', error);
    throw error;
  }
};

/**
 * Get lab tests with filters
 */
const getLabTests = async (filters = {}) => {
  try {
    const query = {};

    // Filter by status
    if (filters.status) {
      query.status = filters.status;
    }

    // Filter by animal ID
    if (filters.animalId) {
      query.animalId = filters.animalId;
    }

    // Filter by vet ID
    if (filters.vetId) {
      query.orderedByVetId = filters.vetId;
    }

    // Filter by lab ID
    if (filters.labId) {
      query.labId = filters.labId;
    }

    // Get tests
    const tests = await LabTestNew.find(query)
      .populate('animalId', 'animalName species pashuAadhaarId tagId')
      .populate('orderedByVetId', 'name email phone')
      .populate('labId', 'name email')
      .populate('result.reportedByLabUserId', 'name email')
      .sort({ createdAt: -1 })
      .lean();

    return {
      success: true,
      data: tests,
      count: tests.length,
    };
  } catch (error) {
    console.error('Error getting lab tests:', error);
    throw error;
  }
};

/**
 * Get a single lab test by ID
 */
const getLabTestById = async (testId) => {
  try {
    const test = await LabTestNew.findById(testId)
      .populate('animalId', 'animalName species pashuAadhaarId tagId farmerId')
      .populate('orderedByVetId', 'name email phone')
      .populate('labId', 'name email')
      .populate('result.reportedByLabUserId', 'name email')
      .lean();

    if (!test) {
      throw new Error('Lab test not found');
    }

    return {
      success: true,
      data: test,
    };
  } catch (error) {
    console.error('Error getting lab test:', error);
    throw error;
  }
};

/**
 * Update lab test result (by Lab Technician)
 */
const updateLabTestResult = async (testId, resultData, labUserId) => {
  try {
    const test = await LabTestNew.findById(testId);
    if (!test) {
      throw new Error('Lab test not found');
    }

    if (test.status === 'COMPLETED') {
      throw new Error('Test result already submitted');
    }

    // Process residue results if present
    let processedResidues = [];
    if (resultData.residues && Array.isArray(resultData.residues) && resultData.residues.length > 0) {
      processedResidues = await mrlService.processResidueResults(
        test.animalId,
        resultData.residues,
        test.sampleType
      );
    }

    // Update test result
    test.result = {
      reportedAt: new Date(),
      reportedByLabUserId: labUserId,
      values: resultData.values || {},
      residues: processedResidues,
      overallInterpretation: resultData.overallInterpretation || '',
    };

    test.status = 'COMPLETED';
    test.labId = labUserId;

    await test.save();

    // Populate and return
    await test.populate([
      { path: 'animalId', select: 'animalName species pashuAadhaarId tagId' },
      { path: 'orderedByVetId', select: 'name email' },
      { path: 'labId', select: 'name email' },
      { path: 'result.reportedByLabUserId', select: 'name email' },
    ]);

    return {
      success: true,
      message: 'Test result submitted successfully',
      data: test,
    };
  } catch (error) {
    console.error('Error updating lab test result:', error);
    throw error;
  }
};

/**
 * Cancel a lab test
 */
const cancelLabTest = async (testId, userId) => {
  try {
    const test = await LabTestNew.findById(testId);
    if (!test) {
      throw new Error('Lab test not found');
    }

    // Only vet who ordered or lab tech can cancel
    if (
      test.orderedByVetId.toString() !== userId.toString() &&
      (!test.labId || test.labId.toString() !== userId.toString())
    ) {
      throw new Error('Unauthorized to cancel this test');
    }

    if (test.status === 'COMPLETED') {
      throw new Error('Cannot cancel completed test');
    }

    test.status = 'CANCELLED';
    await test.save();

    return {
      success: true,
      message: 'Lab test cancelled successfully',
      data: test,
    };
  } catch (error) {
    console.error('Error cancelling lab test:', error);
    throw error;
  }
};

module.exports = {
  createLabTest,
  getLabTests,
  getLabTestById,
  updateLabTestResult,
  cancelLabTest,
};

