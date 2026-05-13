/**
 * Test Script for ML Alert Generation
 * 
 * Usage:
 *   node scripts/test-ml-alerts.js
 * 
 * Environment Variables:
 *   API_URL=http://localhost:5000
 *   ADMIN_TOKEN=your_admin_token
 *   VET_TOKEN=your_vet_token (optional)
 */

const axios = require('axios');

const BASE_URL = process.env.API_URL || 'http://localhost:5000';
const ADMIN_TOKEN = process.env.ADMIN_TOKEN;
const VET_TOKEN = process.env.VET_TOKEN;

// Colors for console output
const colors = {
  reset: '\x1b[0m',
  green: '\x1b[32m',
  red: '\x1b[31m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  cyan: '\x1b[36m',
};

function log(message, color = 'reset') {
  console.log(`${colors[color]}${message}${colors.reset}`);
}

async function testMLAlertGeneration() {
  log('\n🧪 Testing ML Alert Generation System...\n', 'cyan');

  if (!ADMIN_TOKEN) {
    log('❌ ERROR: ADMIN_TOKEN environment variable is required', 'red');
    log('   Example: ADMIN_TOKEN=your_token node scripts/test-ml-alerts.js', 'yellow');
    process.exit(1);
  }

  // Step 1: Check ML Model Status
  log('1️⃣ Checking ML Model Status...', 'blue');
  try {
    const statusRes = await axios.get(`${BASE_URL}/api/admin/ml-verification/status`, {
      headers: { Authorization: `Bearer ${ADMIN_TOKEN}` },
      timeout: 10000,
    });

    if (statusRes.data.success && statusRes.data.data.status === 'connected') {
      log('   ✅ ML Model is connected and accessible', 'green');
      log(`   📍 ML Model URL: ${statusRes.data.data.mlModelUrl}`, 'cyan');
    } else {
      log('   ⚠️  ML Model status: ' + statusRes.data.data.status, 'yellow');
    }
  } catch (error) {
    log(`   ❌ ML Model Status Check Failed: ${error.message}`, 'red');
    if (error.response) {
      log(`   Status: ${error.response.status}`, 'red');
      log(`   Response: ${JSON.stringify(error.response.data)}`, 'red');
    }
    log('   ⚠️  Continuing with other tests...\n', 'yellow');
  }

  // Step 2: Test ML Prediction
  log('\n2️⃣ Testing ML Prediction Directly...', 'blue');
  try {
    const testRes = await axios.post(
      `${BASE_URL}/api/admin/ml-verification/test-prediction`,
      {
        drugName: 'Enrofloxacin',
        dosage: 5.0,
        frequency: 'twice',
        duration: 5,
        symptoms: 'Mastitis',
      },
      {
        headers: {
          Authorization: `Bearer ${ADMIN_TOKEN}`,
          'Content-Type': 'application/json',
        },
        timeout: 15000,
      }
    );

    if (testRes.data.success) {
      const mlPred = testRes.data.data.mlPrediction;
      if (mlPred.success) {
        log('   ✅ ML Prediction Test: SUCCESS', 'green');
        log(`   📊 Prediction Value: ${mlPred.data?.predictionValue || 'N/A'}`, 'cyan');
        log(`   📅 Withdrawal Range: ${mlPred.data?.withdrawalRange || 'N/A'}`, 'cyan');
        log(`   ⚠️  MRL Risk: ${mlPred.data?.mrlRisk || 'N/A'}`, 'cyan');
      } else {
        log('   ⚠️  ML Prediction returned but with errors', 'yellow');
        log(`   Error: ${mlPred.error || 'Unknown error'}`, 'yellow');
      }
    } else {
      log('   ❌ ML Prediction Test Failed', 'red');
      log(`   Error: ${testRes.data.message || 'Unknown error'}`, 'red');
    }
  } catch (error) {
    log(`   ❌ ML Prediction Test Failed: ${error.message}`, 'red');
    if (error.response) {
      log(`   Status: ${error.response.status}`, 'red');
      log(`   Response: ${JSON.stringify(error.response.data, null, 2)}`, 'red');
    }
  }

  // Step 3: Check Recent Alerts
  log('\n3️⃣ Checking Recent ML Alerts...', 'blue');
  try {
    const alertsRes = await axios.get(
      `${BASE_URL}/api/admin/ml-verification/recent-alerts?limit=5`,
      {
        headers: { Authorization: `Bearer ${ADMIN_TOKEN}` },
        timeout: 10000,
      }
    );

    if (alertsRes.data.success) {
      const data = alertsRes.data.data;
      log(`   ✅ Found ${data.alerts.length} recent alerts with ML predictions`, 'green');
      
      if (data.analysis) {
        log('\n   📊 Alert Analysis:', 'cyan');
        log(`      - Total: ${data.analysis.total}`, 'cyan');
        log(`      - Withdrawal Alerts: ${data.analysis.withWithdrawalAlert}`, 'cyan');
        log(`      - MRL Risk Alerts: ${data.analysis.withMRLRiskAlert}`, 'cyan');
        log(`      - AMU Risk Alerts: ${data.analysis.withAMURiskAlert}`, 'cyan');
      }

      if (data.alerts.length > 0) {
        log('\n   📋 Recent Alerts:', 'cyan');
        data.alerts.slice(0, 3).forEach((alert, index) => {
          log(`      ${index + 1}. ${alert.title}`, 'cyan');
          log(`         Type: ${alert.type} | Severity: ${alert.severity}`, 'cyan');
        });
      } else {
        log('   ⚠️  No recent alerts found. Create a prescription to test alert generation.', 'yellow');
      }
    } else {
      log('   ⚠️  Could not fetch recent alerts', 'yellow');
    }
  } catch (error) {
    log(`   ❌ Recent Alerts Check Failed: ${error.message}`, 'red');
    if (error.response) {
      log(`   Status: ${error.response.status}`, 'red');
    }
  }

  // Step 4: Summary and Recommendations
  log('\n📋 Test Summary:', 'cyan');
  log('   To verify alert generation:', 'yellow');
  log('   1. Create a prescription using the mobile app or API', 'yellow');
  log('   2. Check backend logs for "[Prescription Alert]" messages', 'yellow');
  log('   3. Query alerts in database or use verification API', 'yellow');
  log('   4. Verify alerts appear in farmer mobile app', 'yellow');

  log('\n✅ Test Complete!\n', 'green');
}

// Run tests
testMLAlertGeneration().catch((error) => {
  log('\n❌ Test script failed with error:', 'red');
  log(error.message, 'red');
  if (error.stack) {
    log('\nStack trace:', 'red');
    log(error.stack, 'red');
  }
  process.exit(1);
});

