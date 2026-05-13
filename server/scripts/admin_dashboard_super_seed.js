/**
 * 🚀 SUPER HEAVY 50+ Admin Dashboard Seed Script
 * 
 * यह script तुम्हारे Admin Dashboard के सभी sections के लिए
 * realistic 50+ records MongoDB में डाल देगा:
 * 
 * ✅ National Analytics
 * ✅ Live AMU Monitoring  
 * ✅ MRL Dashboard
 * ✅ State Ranking
 * ✅ Latest State Reports
 * ✅ Trends & Reports
 * 
 * Run: node server/scripts/admin_dashboard_super_seed.js
 * 
 * ⚠️ IMPORTANT: Backend OFF करो script चलाने से पहले
 */

require('dotenv').config();
const mongoose = require('mongoose');
const connectDB = require('../src/config/db');

// Import Models
const User = require('../src/models/User');
const Animal = require('../src/models/Animal');
const FarmerProfile = require('../src/models/FarmerProfile');
const Treatment = require('../src/models/Treatment');
const Prescription = require('../src/models/Prescription');
const LabTest = require('../src/models/LabTest');
const Drug = require('../src/models/Drug');
const Alert = require('../src/models/Alert');

// ============================================
// CONSTANTS - Indian States, Districts, Drugs
// ============================================

const STATES = [
  'Madhya Pradesh', 'Uttar Pradesh', 'Rajasthan', 'Gujarat',
  'Maharashtra', 'Punjab', 'Haryana', 'Bihar', 'Jharkhand',
  'Chhattisgarh', 'Odisha', 'West Bengal', 'Karnataka',
  'Tamil Nadu', 'Andhra Pradesh', 'Telangana', 'Kerala',
  'Assam', 'Himachal Pradesh', 'Uttarakhand'
];

const DISTRICTS_MP = [
  'Indore', 'Bhopal', 'Ujjain', 'Jabalpur', 'Rewa', 'Guna',
  'Satna', 'Gwalior', 'Raisen', 'Sehore', 'Vidisha', 'Ratlam',
  'Dhar', 'Khargone', 'Khandwa', 'Sagar', 'Chhindwara', 'Betul'
];

const DISTRICTS_UP = [
  'Lucknow', 'Kanpur', 'Agra', 'Meerut', 'Varanasi', 'Allahabad',
  'Ghaziabad', 'Noida', 'Bareilly', 'Moradabad', 'Aligarh', 'Saharanpur'
];

const DISTRICTS_RAJ = [
  'Jaipur', 'Jodhpur', 'Udaipur', 'Kota', 'Ajmer', 'Bikaner',
  'Alwar', 'Bharatpur', 'Sikar', 'Nagaur', 'Pali', 'Chittorgarh'
];

const DISTRICTS_GUJ = [
  'Ahmedabad', 'Surat', 'Vadodara', 'Rajkot', 'Gandhinagar',
  'Bhavnagar', 'Jamnagar', 'Junagadh', 'Anand', 'Bharuch'
];

const DISTRICTS_MAH = [
  'Mumbai', 'Pune', 'Nagpur', 'Aurangabad', 'Nashik',
  'Solapur', 'Kolhapur', 'Sangli', 'Amravati', 'Yavatmal'
];

// District mapping by state
const DISTRICTS_BY_STATE = {
  'Madhya Pradesh': DISTRICTS_MP,
  'Uttar Pradesh': DISTRICTS_UP,
  'Rajasthan': DISTRICTS_RAJ,
  'Gujarat': DISTRICTS_GUJ,
  'Maharashtra': DISTRICTS_MAH,
};

// All districts
const ALL_DISTRICTS = [
  ...DISTRICTS_MP, ...DISTRICTS_UP, ...DISTRICTS_RAJ,
  ...DISTRICTS_GUJ, ...DISTRICTS_MAH,
  'Unknown', 'N/A'
];

const DRUG_NAMES = [
  'Enrofloxacin', 'Amoxicillin', 'Oxytetracycline', 'Penicillin G Procaine',
  'Gentamicin', 'Ivermectin', 'Ceftiofur', 'Albendazole', 'Tylosin',
  'Ciprofloxacin', 'Chlortetracycline', 'Florfenicol', 'Doxycycline',
  'Streptomycin', 'Neomycin', 'Trimethoprim', 'Sulfadimethoxine',
  'Cloxacillin', 'Erythromycin', 'Chloramphenicol'
];

const DRUG_TYPES = ['antibiotic', 'antiparasitic', 'vaccine', 'vitamin', 'other'];

const DISEASES = [
  'Mastitis', 'Foot and Mouth Disease', 'Brucellosis', 'Anthrax',
  'Blackleg', 'Tuberculosis', 'Pneumonia', 'Diarrhea', 'Fever',
  'Wound Infection', 'Parasitic Infestation', 'Respiratory Infection',
  'Udder Infection', 'Lameness', 'Metabolic Disorder'
];

const SPECIES = ['cow', 'buffalo', 'goat', 'sheep', 'poultry'];
const BREEDS_COW = ['Holstein', 'Jersey', 'Sahiwal', 'Gir', 'Red Sindhi', 'Tharparkar'];
const BREEDS_BUFFALO = ['Murrah', 'Nili-Ravi', 'Surti', 'Jafrabadi', 'Mehsana'];

const VILLAGES = [
  'Village A', 'Village B', 'Village C', 'Gram Panchayat X',
  'Rural Block Y', 'Tehsil Z', 'Khurd', 'Kalan', 'Purana Gaon',
  'Naya Gaon', 'Devpura', 'Ram Nagar', 'Krishna Nagar'
];

// ============================================
// HELPER FUNCTIONS
// ============================================

function random(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function randomFloat(min, max, decimals = 2) {
  return parseFloat((Math.random() * (max - min) + min).toFixed(decimals));
}

function pick(arr) {
  return arr[random(0, arr.length - 1)];
}

function randomDate(start, end) {
  return new Date(start.getTime() + Math.random() * (end.getTime() - start.getTime()));
}

function generateAadhaar() {
  return String(random(100000000000, 999999999999));
}

function generatePhone() {
  return `+91${random(6000000000, 9999999999)}`;
}

// ============================================
// MAIN SEED FUNCTION
// ============================================

async function seedAdminDashboard() {
  try {
    // Connect to MongoDB
    await connectDB();
    console.log('🔥 Connected to MongoDB');

    const now = new Date();
    const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
    const oneYearAgo = new Date(now.getTime() - 365 * 24 * 60 * 60 * 1000);

    // Clear existing data (optional - comment out if you want to keep existing data)
    console.log('🧹 Clearing old data...');
    await User.deleteMany({ email: { $regex: /^(farmer|vet|lab|state_admin)/i } });
    await Animal.deleteMany({});
    await FarmerProfile.deleteMany({});
    await Treatment.deleteMany({});
    await Prescription.deleteMany({});
    await LabTest.deleteMany({});
    await Alert.deleteMany({});
    console.log('✅ Old data cleared');

    // Get or create Drug documents
    console.log('💊 Loading drugs...');
    let drugs = await Drug.find({});
    if (drugs.length === 0) {
      // Create some default drugs if none exist
      const drugData = [
        {
          drugName: 'ENROFLOXACIN',
          category: 'antibiotic',
          riskLevel: 'High',
          mrlLimit: 0.1,
          mrlLimitUnit: 'mg/kg',
          withdrawalPeriodMilk: 24,
          withdrawalPeriodMeat: 14,
          safeDosageMgKg: 5,
          dosageUnit: 'mg/kg',
        },
        {
          drugName: 'AMOXICILLIN',
          category: 'antibiotic',
          riskLevel: 'Medium',
          mrlLimit: 0.05,
          mrlLimitUnit: 'mg/kg',
          withdrawalPeriodMilk: 48,
          withdrawalPeriodMeat: 14,
          safeDosageMgKg: 10,
          dosageUnit: 'mg/kg',
        },
        {
          drugName: 'OXYTETRACYCLINE',
          category: 'antibiotic',
          riskLevel: 'High',
          mrlLimit: 0.2,
          mrlLimitUnit: 'mg/kg',
          withdrawalPeriodMilk: 72,
          withdrawalPeriodMeat: 28,
          safeDosageMgKg: 10,
          dosageUnit: 'mg/kg',
        },
        {
          drugName: 'IVERMECTIN',
          category: 'antiparasitic',
          riskLevel: 'Low',
          mrlLimit: 0.02,
          mrlLimitUnit: 'mg/kg',
          withdrawalPeriodMilk: 28,
          withdrawalPeriodMeat: 35,
          safeDosageMgKg: 0.2,
          dosageUnit: 'mg/kg',
        },
        {
          drugName: 'PENICILLIN G PROCAINE',
          category: 'antibiotic',
          riskLevel: 'Critical',
          mrlLimit: 0.05,
          mrlLimitUnit: 'mg/kg',
          withdrawalPeriodMilk: 72,
          withdrawalPeriodMeat: 14,
          safeDosageMgKg: 20000,
          dosageUnit: 'units/kg',
        },
        {
          drugName: 'GENTAMICIN',
          category: 'antibiotic',
          riskLevel: 'High',
          mrlLimit: 0.1,
          mrlLimitUnit: 'mg/kg',
          withdrawalPeriodMilk: 36,
          withdrawalPeriodMeat: 40,
          safeDosageMgKg: 5,
          dosageUnit: 'mg/kg',
        },
        {
          drugName: 'CEFTIOFUR',
          category: 'antibiotic',
          riskLevel: 'Critical',
          mrlLimit: 0.1,
          mrlLimitUnit: 'mg/kg',
          withdrawalPeriodMilk: 72,
          withdrawalPeriodMeat: 14,
          safeDosageMgKg: 1,
          dosageUnit: 'mg/kg',
        },
        {
          drugName: 'TYLOSIN',
          category: 'antibiotic',
          riskLevel: 'Medium',
          mrlLimit: 0.1,
          mrlLimitUnit: 'mg/kg',
          withdrawalPeriodMilk: 96,
          withdrawalPeriodMeat: 21,
          safeDosageMgKg: 10,
          dosageUnit: 'mg/kg',
        },
      ];
      drugs = await Drug.insertMany(drugData);
      console.log(`✅ Created ${drugs.length} drugs`);
    } else {
      console.log(`✅ Found ${drugs.length} existing drugs`);
    }

    // Create Drug map for quick lookup (case-insensitive)
    const drugMap = {};
    drugs.forEach(drug => {
      drugMap[drug.drugName.toLowerCase()] = drug;
    });

    // ============================================
    // 1. CREATE USERS (Farmers, Vets, Lab Officers, State Admins)
    // ============================================
    console.log('\n👥 Creating users...');
    
    const users = [];
    const farmers = [];
    const vets = [];
    const labOfficers = [];
    const stateAdmins = [];

    // Create 30 Farmers
    for (let i = 1; i <= 30; i++) {
      const state = pick(STATES);
      const districts = DISTRICTS_BY_STATE[state] || ALL_DISTRICTS;
      const district = pick(districts);
      
      const farmer = await User.create({
        name: `Farmer ${i}`,
        email: `farmer${i}@example.com`,
        password: 'password123', // Will be hashed by pre-save hook
        role: 'farmer',
        phone: generatePhone(),
        state,
        district,
        isActive: true,
      });
      farmers.push(farmer);
      users.push(farmer);
    }
    console.log(`✅ Created ${farmers.length} farmers`);

    // Create 10 Vets
    for (let i = 1; i <= 10; i++) {
      const state = pick(STATES);
      const districts = DISTRICTS_BY_STATE[state] || ALL_DISTRICTS;
      const district = pick(districts);
      
      const vet = await User.create({
        name: `Dr. Vet ${i}`,
        email: `vet${i}@example.com`,
        password: 'password123',
        role: 'vet',
        phone: generatePhone(),
        state,
        district,
        isActive: true,
      });
      vets.push(vet);
      users.push(vet);
    }
    console.log(`✅ Created ${vets.length} veterinarians`);

    // Create 5 Lab Officers
    for (let i = 1; i <= 5; i++) {
      const state = pick(STATES);
      const districts = DISTRICTS_BY_STATE[state] || ALL_DISTRICTS;
      const district = pick(districts);
      
      const labOfficer = await User.create({
        name: `Lab Officer ${i}`,
        email: `lab${i}@example.com`,
        password: 'password123',
        role: 'lab',
        phone: generatePhone(),
        state,
        district,
        isActive: true,
      });
      labOfficers.push(labOfficer);
      users.push(labOfficer);
    }
    console.log(`✅ Created ${labOfficers.length} lab officers`);

    // Create State Admins for 8 states
    const statesWithAdmins = STATES.slice(0, 8);
    for (let i = 0; i < statesWithAdmins.length; i++) {
      const state = statesWithAdmins[i];
      
      const stateAdmin = await User.create({
        name: `${state} Admin`,
        email: `state_admin_${state.toLowerCase().replace(/\s+/g, '_')}@example.com`,
        password: 'password123',
        role: 'state_admin',
        phone: generatePhone(),
        state,
        isActive: true,
      });
      stateAdmins.push(stateAdmin);
      users.push(stateAdmin);
    }
    console.log(`✅ Created ${stateAdmins.length} state admins`);

    // ============================================
    // 2. CREATE FARMER PROFILES
    // ============================================
    console.log('\n🏡 Creating farmer profiles...');
    
    const farmerProfiles = [];
    for (let i = 0; i < farmers.length; i++) {
      const farmer = farmers[i];
      const state = farmer.state;
      const districts = DISTRICTS_BY_STATE[state] || ALL_DISTRICTS;
      const district = pick(districts);
      
      const profile = await FarmerProfile.create({
        farmerId: farmer._id,
        fullName: farmer.name,
        mobileNumber: farmer.phone,
        aadhaarNumber: generateAadhaar(),
        state,
        district,
        blockTehsil: pick(['Block A', 'Block B', 'Block C', 'Tehsil X', 'Tehsil Y']),
        village: pick(VILLAGES),
        pinCode: String(random(100000, 999999)),
        farmType: pick(['dairy', 'poultry', 'goat', 'sheep', 'mixed']),
        farmRegistrationId: `FARM-${random(10000, 99999)}`,
        amuComplianceScore: random(75, 100),
        violationsHistory: {
          safe: random(0, 50),
          warning: random(0, 10),
          violation: random(0, 5),
        },
      });
      farmerProfiles.push(profile);
    }
    console.log(`✅ Created ${farmerProfiles.length} farmer profiles`);

    // ============================================
    // 3. CREATE ANIMALS
    // ============================================
    console.log('\n🐄 Creating animals...');
    
    const animals = [];
    for (let i = 0; i < farmers.length; i++) {
      const farmer = farmers[i];
      const numAnimals = random(2, 8); // 2-8 animals per farmer
      
      for (let j = 0; j < numAnimals; j++) {
        const species = pick(SPECIES);
        let breed = '';
        if (species === 'cow') breed = pick(BREEDS_COW);
        else if (species === 'buffalo') breed = pick(BREEDS_BUFFALO);
        else breed = `${species} breed ${j + 1}`;
        
        const animal = await Animal.create({
          farmerId: farmer._id,
          pashuAadhaarId: `PASHU-2025-${String(i * 10 + j + 1).padStart(4, '0')}`,
          animalName: `${species.charAt(0).toUpperCase() + species.slice(1)} ${j + 1}`,
          species,
          breed,
          age: random(1, 12),
          ageUnit: 'years',
          gender: pick(['male', 'female']),
          healthStatus: pick(['healthy', 'unhealthy']),
          weight: random(200, 600),
          weightUnit: 'kg',
          location: {
            village: pick(VILLAGES),
            district: farmer.district,
            state: farmer.state,
          },
          isActive: true,
        });
        animals.push(animal);
      }
    }
    console.log(`✅ Created ${animals.length} animals`);

    // ============================================
    // 4. CREATE PRESCRIPTIONS (AMU Data Source)
    // ============================================
    console.log('\n💊 Creating prescriptions...');
    
    const prescriptions = [];
    for (let i = 0; i < 60; i++) { // 60 prescriptions
      const farmer = pick(farmers);
      const farmerProfile = farmerProfiles.find(p => p.farmerId.toString() === farmer._id.toString());
      const animal = pick(animals.filter(a => a.farmerId.toString() === farmer._id.toString()));
      const vet = pick(vets);
      
      if (!animal) continue;
      
      const numMedicines = random(1, 3);
      const medicines = [];
      for (let j = 0; j < numMedicines; j++) {
        const drugName = pick(DRUG_NAMES);
        medicines.push({
          name: drugName,
          quantity: random(1, 20),
          dosage: `${random(50, 500)} mg`,
          days: random(3, 10),
          frequency: pick(['once', 'twice', 'thrice', 'daily']),
          notes: `Treatment for ${pick(DISEASES)}`,
        });
      }
      
      const createdAt = randomDate(thirtyDaysAgo, now);
      
      const prescription = await Prescription.create({
        animalId: animal._id,
        farmerId: farmer._id,
        vetId: vet._id,
        disease: pick(DISEASES),
        symptoms: [pick(['Fever', 'Loss of appetite', 'Coughing', 'Diarrhea', 'Swelling'])],
        medicines,
        diagnosis: `Diagnosed with ${pick(DISEASES)}`,
        notes: 'Prescription notes here',
        status: pick(['PENDING', 'DISPENSED']),
        createdAt,
        updatedAt: createdAt,
      });
      prescriptions.push(prescription);
    }
    console.log(`✅ Created ${prescriptions.length} prescriptions`);

    // ============================================
    // 5. CREATE TREATMENTS (Additional AMU Data)
    // ============================================
    console.log('\n🏥 Creating treatments...');
    
    const treatments = [];
    for (let i = 0; i < 50; i++) { // 50 treatments
      const farmer = pick(farmers);
      const animal = pick(animals.filter(a => a.farmerId.toString() === farmer._id.toString()));
      const vet = pick(vets);
      
      if (!animal) continue;
      
      const drugName = pick(DRUG_NAMES);
      const drugType = pick(DRUG_TYPES);
      const dateGiven = randomDate(thirtyDaysAgo, now);
      const duration = random(3, 10);
      const withdrawalPeriod = random(7, 28);
      const withdrawalEndDate = new Date(dateGiven.getTime() + withdrawalPeriod * 24 * 60 * 60 * 1000);
      
      const treatment = await Treatment.create({
        farmerId: farmer._id,
        animalId: animal._id,
        vetId: vet._id,
        medicine: drugName,
        drugType,
        dosage: random(50, 500),
        dosageUnit: 'mg',
        frequency: pick(['once', 'twice', 'thrice', 'daily']),
        duration,
        durationUnit: 'days',
        dateGiven,
        withdrawalPeriod,
        withdrawalPeriodUnit: 'days',
        withdrawalEndDate,
        status: pick(['active', 'completed', 'pending']),
        notes: `Treatment for ${pick(DISEASES)}`,
        symptoms: `${pick(['Fever', 'Cough', 'Diarrhea', 'Swelling'])}`,
        riskScore: random(0, 100),
        createdAt: dateGiven,
        updatedAt: dateGiven,
      });
      treatments.push(treatment);
    }
    console.log(`✅ Created ${treatments.length} treatments`);

    // ============================================
    // 6. CREATE LAB TESTS (MRL Data)
    // ============================================
    console.log('\n🧪 Creating lab tests...');
    
    const labTests = [];
    const sampleIdBase = new Date().getFullYear();
    
    for (let i = 0; i < 40; i++) { // 40 lab tests
      const farmer = pick(farmers);
      const animal = pick(animals.filter(a => a.farmerId.toString() === farmer._id.toString()));
      const labOfficer = pick(labOfficers);
      
      if (!animal) continue;
      
      const drugName = pick(DRUG_NAMES);
      const drug = drugMap[drugName.toLowerCase()] || { mrlLimit: 0.1 }; // Default limit
      const mrlLimit = drug.mrlLimit || 0.1;
      
      // Create some violations (about 20% failure rate)
      const isViolation = Math.random() < 0.2;
      const mrlValue = isViolation 
        ? randomFloat(mrlLimit * 1.1, mrlLimit * 3, 3) // Above limit
        : randomFloat(0, mrlLimit * 0.9, 3); // Below limit
      
      const testDate = randomDate(thirtyDaysAgo, now);
      
      const labTest = await LabTest.create({
        sampleId: `SAMPLE-${sampleIdBase}-${String(i + 1).padStart(4, '0')}`,
        animalId: animal._id,
        farmerId: farmer._id,
        labOfficerId: labOfficer._id,
        medicineTested: drugName,
        mrlValue,
        mrlUnit: 'mg/kg',
        allowedLimit: mrlLimit,
        status: isViolation ? 'fail' : 'pass',
        testDate,
        notes: isViolation ? 'MRL limit exceeded' : 'Within safe limits',
        createdAt: testDate,
        updatedAt: testDate,
      });
      labTests.push(labTest);
      
      // Create Alert for violations
      if (isViolation) {
        await Alert.create({
          farmerId: farmer._id,
          animalId: animal._id,
          type: 'violation',
          severity: pick(['high', 'critical']),
          title: `MRL Violation: ${drugName}`,
          message: `MRL value ${mrlValue.toFixed(3)} mg/kg exceeds limit of ${mrlLimit} mg/kg`,
          actionRequired: true,
          metadata: {
            sampleId: labTest.sampleId,
            drugName,
            mrlValue,
            allowedLimit: mrlLimit,
          },
          createdAt: testDate,
          updatedAt: testDate,
        });
      }
    }
    console.log(`✅ Created ${labTests.length} lab tests`);

    // ============================================
    // 7. CREATE ADDITIONAL ALERTS
    // ============================================
    console.log('\n⚠️ Creating alerts...');
    
    const alerts = [];
    for (let i = 0; i < 15; i++) {
      const farmer = pick(farmers);
      const animal = pick(animals.filter(a => a.farmerId.toString() === farmer._id.toString()));
      
      if (!animal) continue;
      
      const alertTypes = ['violation', 'warning', 'safe'];
      const alertType = pick(alertTypes);
      
      await Alert.create({
        farmerId: farmer._id,
        animalId: animal._id,
        type: alertType,
        severity: alertType === 'violation' ? pick(['high', 'critical']) : alertType === 'warning' ? pick(['medium', 'high']) : pick(['low', 'medium']),
        title: `Alert ${i + 1}: ${pick(['High Drug Usage', 'Withdrawal Period', 'Health Risk', 'Compliance Issue'])}`,
        message: `This is a ${alertType} alert for monitoring purposes`,
        actionRequired: alertType === 'violation',
        readStatus: Math.random() < 0.3, // 30% read
        createdAt: randomDate(thirtyDaysAgo, now),
        updatedAt: randomDate(thirtyDaysAgo, now),
      });
    }
    console.log(`✅ Created additional alerts`);

    // ============================================
    // SUMMARY
    // ============================================
    console.log('\n' + '='.repeat(60));
    console.log('🎉 ADMIN DASHBOARD SUPER SEED COMPLETE!');
    console.log('='.repeat(60));
    console.log(`✅ Users: ${users.length} (${farmers.length} farmers, ${vets.length} vets, ${labOfficers.length} labs)`);
    console.log(`✅ Farmer Profiles: ${farmerProfiles.length}`);
    console.log(`✅ Animals: ${animals.length}`);
    console.log(`✅ Prescriptions: ${prescriptions.length}`);
    console.log(`✅ Treatments: ${treatments.length}`);
    console.log(`✅ Lab Tests: ${labTests.length}`);
    console.log(`✅ Total Records: ${users.length + farmerProfiles.length + animals.length + prescriptions.length + treatments.length + labTests.length}`);
    console.log('\n📊 Dashboard Sections Ready:');
    console.log('   ✅ National Analytics');
    console.log('   ✅ Live AMU Monitoring');
    console.log('   ✅ MRL Dashboard');
    console.log('   ✅ State Ranking');
    console.log('   ✅ Latest State Reports');
    console.log('   ✅ Trends & Reports');
    console.log('\n🚀 Your Admin Dashboard is now ready with realistic data!');
    console.log('='.repeat(60) + '\n');

    process.exit(0);
  } catch (error) {
    console.error('❌ Error seeding data:', error);
    process.exit(1);
  }
}

// Run the seed
seedAdminDashboard();

