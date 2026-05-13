require('dotenv').config();
const mongoose = require('mongoose');
const MRLData = require('../src/models/MRLData');
const connectDB = require('../src/config/db');

/**
 * Seed script for MRL (Maximum Residue Limit) Master Data
 * Inserts comprehensive MRL data for various substances in milk samples
 */

const mrlData = [
  { substance: 'Tetracycline', species: 'Cow/Buffalo', sample: 'Milk', mrl: 100, unit: 'ppb', defaultWithdrawalHours: 72 },
  { substance: 'Oxytetracycline', species: 'Cow/Buffalo', sample: 'Milk', mrl: 100, unit: 'ppb', defaultWithdrawalHours: 96 },
  { substance: 'Chlortetracycline', species: 'Cow/Buffalo', sample: 'Milk', mrl: 100, unit: 'ppb', defaultWithdrawalHours: 96 },
  { substance: 'Penicillin G', species: 'Cow/Buffalo', sample: 'Milk', mrl: 4, unit: 'ppb', defaultWithdrawalHours: 48 },
  { substance: 'Amoxicillin', species: 'Cow/Buffalo', sample: 'Milk', mrl: 4, unit: 'ppb', defaultWithdrawalHours: 72 },
  { substance: 'Ampicillin', species: 'Cow/Buffalo', sample: 'Milk', mrl: 4, unit: 'ppb', defaultWithdrawalHours: 72 },
  { substance: 'Cefalexin', species: 'Cow/Buffalo', sample: 'Milk', mrl: 200, unit: 'ppb', defaultWithdrawalHours: 48 },
  { substance: 'Cefapirin', species: 'Cow/Buffalo', sample: 'Milk', mrl: 60, unit: 'ppb', defaultWithdrawalHours: 48 },
  { substance: 'Ceftiofur', species: 'Cow/Buffalo', sample: 'Milk', mrl: 100, unit: 'ppb', defaultWithdrawalHours: 72 },
  { substance: 'Erythromycin', species: 'Cow/Buffalo', sample: 'Milk', mrl: 40, unit: 'ppb', defaultWithdrawalHours: 48 },
  { substance: 'Tylosin', species: 'Cow/Buffalo', sample: 'Milk', mrl: 50, unit: 'ppb', defaultWithdrawalHours: 72 },
  { substance: 'Enrofloxacin', species: 'Cow/Buffalo', sample: 'Milk', mrl: 100, unit: 'ppb', defaultWithdrawalHours: 72 },
  { substance: 'Ciprofloxacin', species: 'Cow/Buffalo', sample: 'Milk', mrl: 100, unit: 'ppb', defaultWithdrawalHours: 72 },
  { substance: 'Gentamicin', species: 'Cow/Buffalo', sample: 'Milk', mrl: 200, unit: 'ppb', defaultWithdrawalHours: 96 },
  { substance: 'Neomycin', species: 'Cow/Buffalo', sample: 'Milk', mrl: 1500, unit: 'ppb', defaultWithdrawalHours: 120 },
  { substance: 'Ivermectin', species: 'Cow/Buffalo', sample: 'Milk', mrl: 10, unit: 'ppb', defaultWithdrawalHours: 168 },
  { substance: 'Albendazole', species: 'Cow/Buffalo', sample: 'Milk', mrl: 100, unit: 'ppb', defaultWithdrawalHours: 120 },
  { substance: 'Aflatoxin M1', species: 'Cow/Buffalo', sample: 'Milk', mrl: 0.5, unit: 'ppb', defaultWithdrawalHours: 0 },
];

const seedMRLData = async () => {
  try {
    await connectDB();
    console.log('✅ Connected to database');

    // Clear existing MRL data
    await MRLData.deleteMany({});
    console.log('✅ Cleared existing MRL data');

    // Insert MRL data
    const inserted = await MRLData.insertMany(mrlData);
    console.log(`✅ Inserted ${inserted.length} MRL data records`);

    // Display summary
    console.log('\n📊 MRL Data Summary:');
    console.log('─────────────────────────────────────────');
    mrlData.forEach((record, index) => {
      console.log(`${index + 1}. ${record.substance} - ${record.mrl} ${record.unit} (${record.species} ${record.sample})`);
    });

    console.log('\n✅ MRL data seeding completed successfully!');
    process.exit(0);
  } catch (error) {
    console.error('❌ Error seeding MRL data:', error);
    process.exit(1);
  }
};

// Run seed script
seedMRLData();

