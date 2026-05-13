const MRLData = require('../models/MRLData');
const LabTestNew = require('../models/LabTestNew');
const Animal = require('../models/Animal');

/**
 * MRL Service - Handles MRL data management and compliance checking
 */

/**
 * Find MRL limit for a given substance, species, and sample type
 */
const findMRLLimit = async (substance, species, sample) => {
  try {
    const mrlRecord = await MRLData.findMRL(substance, species, sample);
    return mrlRecord;
  } catch (error) {
    console.error('Error finding MRL limit:', error);
    return null;
  }
};

/**
 * Check residue against MRL and determine status
 * @param {Object} residueData - { substance, value, unit, species, sample }
 * @returns {Object} - { status, mrlLimit, withdrawalHours, withdrawalEndAt }
 */
const checkMRLCompliance = async (residueData) => {
  const { substance, value, unit, species, sample } = residueData;

  try {
    // Find MRL record
    const mrlRecord = await findMRLLimit(substance, species, sample);

    if (!mrlRecord) {
      return {
        status: 'UNKNOWN',
        mrlLimit: null,
        withdrawalHours: null,
        withdrawalEndAt: null,
        message: `No MRL data found for ${substance} in ${species} ${sample}`,
      };
    }

    // Normalize units for comparison (convert to ppb)
    const normalizedValue = normalizeUnit(value, unit);
    const normalizedMRL = normalizeUnit(mrlRecord.mrl, mrlRecord.unit);

    // Check if value exceeds MRL
    const isAboveMRL = normalizedValue > normalizedMRL;

    // Calculate withdrawal period
    const withdrawalHours = mrlRecord.defaultWithdrawalHours;
    const withdrawalEndAt = isAboveMRL
      ? new Date(Date.now() + withdrawalHours * 60 * 60 * 1000)
      : null;

    return {
      status: isAboveMRL ? 'ABOVE_MRL' : 'SAFE',
      mrlLimit: mrlRecord.mrl,
      mrlUnit: mrlRecord.unit,
      withdrawalHours: isAboveMRL ? withdrawalHours : null,
      withdrawalEndAt,
      message: isAboveMRL
        ? `Residue exceeds MRL limit. Withdrawal period: ${withdrawalHours} hours`
        : 'Residue within safe limits',
    };
  } catch (error) {
    console.error('Error checking MRL compliance:', error);
    return {
      status: 'UNKNOWN',
      mrlLimit: null,
      withdrawalHours: null,
      withdrawalEndAt: null,
      message: 'Error checking MRL compliance',
    };
  }
};

/**
 * Normalize units to ppb for comparison
 */
const normalizeUnit = (value, unit) => {
  const unitMap = {
    ppb: 1,
    'μg/kg': 1, // Same as ppb
    ppm: 1000, // 1 ppm = 1000 ppb
    'mg/kg': 1000000, // 1 mg/kg = 1,000,000 ppb
  };

  return value * (unitMap[unit] || 1);
};

/**
 * Process residue results and check MRL compliance
 * @param {String} animalId - Animal ID to get species
 * @param {Array} residues - Array of residue test results
 * @param {String} sampleType - Sample type
 * @returns {Array} - Processed residues with MRL status
 */
const processResidueResults = async (animalId, residues, sampleType) => {
  try {
    // Get animal to determine species
    const animal = await Animal.findById(animalId).select('species');
    if (!animal) {
      throw new Error('Animal not found');
    }

    const species = animal.species || 'Cow/Buffalo'; // Default fallback

    // Process each residue
    const processedResidues = await Promise.all(
      residues.map(async (residue) => {
        const compliance = await checkMRLCompliance({
          substance: residue.substance,
          value: residue.value,
          unit: residue.unit,
          species,
          sample: sampleType,
        });

        return {
          substance: residue.substance,
          value: residue.value,
          unit: residue.unit,
          mrlLimit: compliance.mrlLimit,
          status: compliance.status,
          withdrawalHours: compliance.withdrawalHours,
          withdrawalEndAt: compliance.withdrawalEndAt,
        };
      })
    );

    return processedResidues;
  } catch (error) {
    console.error('Error processing residue results:', error);
    throw error;
  }
};

/**
 * Get MRL dashboard statistics
 */
const getMRLDashboardStats = async () => {
  try {
    // Get all completed tests with residues
    const completedTests = await LabTestNew.find({
      status: 'COMPLETED',
      'result.residues': { $exists: true, $ne: [] },
    })
      .populate('animalId', 'animalName species')
      .populate('orderedByVetId', 'name')
      .lean();

    // Calculate statistics
    const totalTests = completedTests.length;
    const unsafeSamples = completedTests.filter((test) =>
      test.result.residues.some((r) => r.status === 'ABOVE_MRL')
    ).length;

    // Active withdrawal cases (withdrawalEndAt is in the future)
    const now = new Date();
    const activeWithdrawals = completedTests.filter((test) => {
      return test.result.residues.some(
        (r) => r.withdrawalEndAt && new Date(r.withdrawalEndAt) > now
      );
    }).length;

    // Most common residues above MRL
    const residueViolations = [];
    completedTests.forEach((test) => {
      test.result.residues.forEach((r) => {
        if (r.status === 'ABOVE_MRL') {
          residueViolations.push(r.substance);
        }
      });
    });

    const residueCounts = residueViolations.reduce((acc, substance) => {
      acc[substance] = (acc[substance] || 0) + 1;
      return acc;
    }, {});

    const mostCommonResidues = Object.entries(residueCounts)
      .map(([substance, count]) => ({ substance, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 10);

    // Animals with MRL violations
    const animalsWithViolations = [];
    const animalMap = new Map();

    completedTests.forEach((test) => {
      const hasViolation = test.result.residues.some((r) => r.status === 'ABOVE_MRL');
      if (hasViolation && test.animalId) {
        const animalId = test.animalId._id.toString();
        if (!animalMap.has(animalId)) {
          animalMap.set(animalId, {
            animal: test.animalId,
            violations: [],
            testCount: 0,
          });
        }
        const entry = animalMap.get(animalId);
        entry.violations.push(...test.result.residues.filter((r) => r.status === 'ABOVE_MRL'));
        entry.testCount++;
      }
    });

    animalsWithViolations.push(...Array.from(animalMap.values()));

    // Recent violations (last 30 days)
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
    const recentViolations = completedTests
      .filter((test) => {
        const hasViolation = test.result.residues.some((r) => r.status === 'ABOVE_MRL');
        const testDate = test.result.reportedAt || test.createdAt;
        return hasViolation && new Date(testDate) >= thirtyDaysAgo;
      })
      .map((test) => ({
        testId: test._id,
        animalName: test.animalId?.animalName || 'Unknown',
        animalId: test.animalId?._id,
        substances: test.result.residues
          .filter((r) => r.status === 'ABOVE_MRL')
          .map((r) => r.substance),
        reportedAt: test.result.reportedAt || test.createdAt,
        vetName: test.orderedByVetId?.name || 'Unknown',
      }))
      .sort((a, b) => new Date(b.reportedAt) - new Date(a.reportedAt))
      .slice(0, 20);

    // Tests over time (last 30 days, grouped by day)
    const testsOverTime = await LabTestNew.aggregate([
      {
        $match: {
          status: 'COMPLETED',
          'result.reportedAt': { $gte: thirtyDaysAgo },
        },
      },
      {
        $group: {
          _id: {
            $dateToString: { format: '%Y-%m-%d', date: '$result.reportedAt' },
          },
          totalTests: { $sum: 1 },
          unsafeTests: {
            $sum: {
              $cond: [
                {
                  $anyElementTrue: {
                    $map: {
                      input: '$result.residues',
                      as: 'res',
                      in: { $eq: ['$$res.status', 'ABOVE_MRL'] },
                    },
                  },
                },
                1,
                0,
              ],
            },
          },
        },
      },
      { $sort: { _id: 1 } },
    ]);

    return {
      totalTests,
      unsafeSamples,
      activeWithdrawals,
      mostCommonResidues,
      animalsWithViolations: animalsWithViolations.slice(0, 20), // Top 20
      recentViolations,
      testsOverTime: testsOverTime.map((item) => ({
        date: item._id,
        total: item.totalTests,
        unsafe: item.unsafeTests,
        safe: item.totalTests - item.unsafeTests,
      })),
      complianceRate: totalTests > 0 ? ((totalTests - unsafeSamples) / totalTests * 100).toFixed(2) : 100,
    };
  } catch (error) {
    console.error('Error getting MRL dashboard stats:', error);
    throw error;
  }
};

module.exports = {
  findMRLLimit,
  checkMRLCompliance,
  processResidueResults,
  getMRLDashboardStats,
  normalizeUnit,
};

