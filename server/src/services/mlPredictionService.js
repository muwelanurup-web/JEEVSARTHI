const axios = require('axios');

// Milk Model API Configuration - supports both local and deployed
const MILK_MODEL_URL = process.env.MILK_MODEL_URL || process.env.ML_SERVICE_URL || 'http://localhost:8000';
const MILK_MODEL_API_KEY = process.env.MILK_MODEL_API_KEY || '';

/**
 * Model-trained drug names (exact 11 drugs the model was trained on)
 * These are the exact drug names used during model training
 */
const MODEL_TRAINED_DRUGS = [
  'PenicillinG_Procaine',
  'Ivermectin',
  'Enrofloxacin',
  'Ceftiofur',
  'Oxytetracycline',
  'Amoxicillin',
  'Meloxicam',
  'Gentamicin',
  'Streptomycin',
  'Flunixin',
  'Tylosin',
];

/**
 * Map drug names to model-compatible names
 * The model was trained with specific drug names - map unknown drugs to known ones
 */
const DRUG_NAME_MAPPING = {
  // Direct mappings for common drugs to model-trained drugs
  'AMOXICILLIN': 'Amoxicillin',
  'AMPICILLIN': 'Amoxicillin',
  'OXYTETRACYCLINE': 'Oxytetracycline',
  'TETRACYCLINE': 'Oxytetracycline',
  'DOXYCYCLINE': 'Oxytetracycline',
  'PENICILLIN': 'PenicillinG_Procaine',
  'PENICILLIN_G_PROCAINE': 'PenicillinG_Procaine',
  'PENICILLIN_G': 'PenicillinG_Procaine',
  'CEFTRIAXONE': 'Ceftiofur',
  'CEFOTAXIME': 'Ceftiofur',
  'CEFTIOFUR': 'Ceftiofur',
  'CIPROFLOXACIN': 'Enrofloxacin',
  'GENTAMICIN': 'Gentamicin',
  'STREPTOMYCIN': 'Streptomycin',
  // Default fallback - use Enrofloxacin (most common)
  'DEFAULT': 'Enrofloxacin',
};

/**
 * Check if drug name is one of the model-trained drugs
 * @param {string} drugName - Drug name to check
 * @returns {boolean} True if drug is in model-trained list
 */
const isModelTrainedDrug = (drugName) => {
  if (!drugName || !drugName.trim()) {
    return false;
  }
  
  const normalizedName = drugName.trim();
  
  // Check exact match (case-insensitive)
  return MODEL_TRAINED_DRUGS.some(
    trainedDrug => trainedDrug.toLowerCase() === normalizedName.toLowerCase()
  );
};

/**
 * Get model-compatible drug name
 * If drug is not in model's encoder, map it to a known drug
 * Always returns a drug name that should be in the model's training data
 */
const getModelCompatibleDrugName = (drugName, drugCategory = 'antibiotic') => {
  // Default fallback
  const DEFAULT_DRUG = 'Enrofloxacin';
  
  if (!drugName || !drugName.trim()) {
    return DEFAULT_DRUG;
  }
  
  const normalizedName = drugName.trim();
  const upperDrugName = normalizedName.toUpperCase();
  
  // First check if it's already a model-trained drug (exact match)
  const exactMatch = MODEL_TRAINED_DRUGS.find(
    trainedDrug => trainedDrug.toLowerCase() === normalizedName.toLowerCase()
  );
  
  if (exactMatch) {
    console.log(`[ML Prediction] ✅ Drug "${drugName}" is a model-trained drug: ${exactMatch}`);
    return exactMatch;
  }
  
  // Check if we have a direct mapping
  if (DRUG_NAME_MAPPING[upperDrugName]) {
    console.log(`[ML Prediction] Drug "${drugName}" mapped to: ${DRUG_NAME_MAPPING[upperDrugName]}`);
    return DRUG_NAME_MAPPING[upperDrugName];
  }
  
  // Check partial matches (for cases like "AMOXICILLIN" matching "AMOXICILLIN")
  for (const [unknownDrug, mappedDrug] of Object.entries(DRUG_NAME_MAPPING)) {
    if (unknownDrug !== 'DEFAULT' && upperDrugName.includes(unknownDrug)) {
      console.log(`[ML Prediction] Drug "${drugName}" partially matched to: ${mappedDrug}`);
      return mappedDrug;
    }
  }
  
  // Check if any model-trained drug name is contained in the input
  for (const trainedDrug of MODEL_TRAINED_DRUGS) {
    if (normalizedName.toLowerCase().includes(trainedDrug.toLowerCase()) ||
        trainedDrug.toLowerCase().includes(normalizedName.toLowerCase())) {
      console.log(`[ML Prediction] Drug "${drugName}" matched to model-trained drug: ${trainedDrug}`);
      return trainedDrug;
    }
  }
  
  // Always return default to ensure model compatibility
  console.warn(`[ML Prediction] ⚠️ Drug "${drugName}" not recognized, using default: ${DEFAULT_DRUG}`);
  return DEFAULT_DRUG;
};

/**
 * Get ML prediction for withdrawal period, MRL risk, and AMU risk
 * @param {Object} treatmentData - Treatment data including animal and drug info
 * @returns {Promise<Object>} Prediction result with withdrawal info and risks
 */
const getMLPrediction = async (treatmentData) => {
  try {
    const {
      animal,
      drug,
      dosage,
      frequency,
      duration,
      symptoms = '',
    } = treatmentData;

    // Map animal age to years
    let ageYears = animal.age || 3;
    if (animal.ageUnit === 'months') {
      ageYears = animal.age / 12;
    }

    // Map breed - use animal breed or default, normalize for model
    let breed = animal.breed || 'CROSSBREED';
    // Normalize breed name (remove spaces, hyphens)
    if (breed) {
      breed = breed.replace(/\s+/g, '').replace(/-/g, '');
    }

    // Determine lactation stage based on age
    let lactationStage = 'mid'; // early, mid, late
    if (ageYears < 2) {
      lactationStage = 'early';
    } else if (ageYears > 8) {
      lactationStage = 'late';
    }

    // Convert animal weight to kg
    let weightKg = animal.weight || 300; // Default weight if not available
    if (animal.weightUnit === 'grams') {
      weightKg = weightKg / 1000;
    }

    // Convert dosage to mg/kg if needed
    let doseMgPerKg = dosage || 5.0;
    if (drug.dosageUnit === 'ml/kg') {
      // Assume 1ml ≈ 1mg for most liquid medications (simplified)
      doseMgPerKg = dosage;
    } else if (drug.dosageUnit === 'units/kg') {
      // Convert units to mg (simplified - may need drug-specific conversion)
      doseMgPerKg = dosage * 0.1; // Rough estimate
    }

    // Calculate number of doses based on frequency and duration
    const frequencyMap = {
      once: 1,
      twice: 2,
      thrice: 3,
      daily: duration || 1,
      weekly: Math.ceil((duration || 1) / 7),
    };
    const numberOfDoses = frequencyMap[frequency] || 1;

    // Dose interval in hours
    const doseIntervalMap = {
      once: 24,
      twice: 12,
      thrice: 8,
      daily: 24,
      weekly: 168,
    };
    const doseIntervalH = doseIntervalMap[frequency] || 24;

    // Calculate total dose in mg
    const totalDoseMg = (doseMgPerKg * weightKg * numberOfDoses);

    // Map species to animal_type (model expects: Cow, Buffalo, etc.)
    const animalTypeMap = {
      cow: 'Cow',
      buffalo: 'Buffalo',
      goat: 'Goat',
      sheep: 'Sheep',
      poultry: 'Poultry',
      other: 'Cow', // Default to Cow if unknown
    };
    const animalType = animalTypeMap[animal.species?.toLowerCase()] || 'Cow';

    // Determine infection type from symptoms or default
    let infectionType = 'Mastitis'; // Default
    const symptomsLower = (symptoms || '').toLowerCase();
    
    if (symptomsLower.includes('mastitis') || symptomsLower.includes('udder')) {
      infectionType = 'Mastitis';
    } else if (symptomsLower.includes('diarrhea') || symptomsLower.includes('diarrhoea')) {
      infectionType = 'Diarrhea';
    } else if (symptomsLower.includes('fever') || symptomsLower.includes('temperature')) {
      infectionType = 'Fever';
    } else if (symptomsLower.includes('respiratory') || symptomsLower.includes('cough')) {
      infectionType = 'Respiratory';
    } else if (symptomsLower.includes('wound') || symptomsLower.includes('cut')) {
      infectionType = 'Wound';
    }

    // Get model-compatible drug name (map unknown drugs to known ones)
    const originalDrugName = drug.drugName || drug.name || 'Enrofloxacin';
    const modelDrugName = getModelCompatibleDrugName(originalDrugName, drug.category);
    
    // Log if mapping occurred (for debugging)
    if (originalDrugName.toUpperCase() !== modelDrugName.toUpperCase()) {
      console.log(`[ML Prediction] Drug name mapped: "${originalDrugName}" → "${modelDrugName}"`);
    }

    // Prepare request payload matching new model API schema
    // Calculate additional pharmacokinetic parameters (simplified estimates)
    const milkYieldLPerDay = animal.milkYield || 15.0; // Default milk yield
    const vdLPerKg = 0.7; // Volume of distribution (L/kg) - typical for most drugs
    const kElimPerH = 0.05; // Elimination rate constant (per hour) - typical value
    const c0MgPerL = (doseMgPerKg * weightKg) / (vdLPerKg * weightKg); // Initial concentration
    const milkPlasmaRatio = 0.3; // Typical milk/plasma ratio
    const mrLMilkUgPerL = 200; // MRL limit for milk (μg/L)
    const mrLMeatUgPerKg = 500; // MRL limit for meat (μg/kg)
    const halfLifeH = Math.log(2) / kElimPerH; // Half-life in hours
    const halfLifeHLog = Math.log10(halfLifeH); // Log of half-life
    
    // Map infection_type to Infection field (capitalize first letter)
    const infectionField = infectionType.charAt(0).toUpperCase() + infectionType.slice(1).toLowerCase();
    
    // Determine route of administration (default to IM)
    const routeOfAdministration = drug.route || 'IM'; // IM, IV, Oral, etc.
    
    const payload = {
      breed: breed,
      weight_kg: parseFloat(weightKg),
      age_years: parseFloat(ageYears),
      lactation_stage: lactationStage.charAt(0).toUpperCase() + lactationStage.slice(1).toLowerCase(), // Capitalize first letter
      milk_yield_l_per_day: parseFloat(milkYieldLPerDay),
      drug_name: modelDrugName, // Use mapped drug name for model compatibility
      dose_mg_per_kg: parseFloat(doseMgPerKg),
      number_of_doses: parseFloat(numberOfDoses),
      dose_interval_h: parseFloat(doseIntervalH),
      total_dose_mg: parseFloat(totalDoseMg),
      Vd_L_per_kg: parseFloat(vdLPerKg),
      k_elim_per_h: parseFloat(kElimPerH),
      C0_mg_per_L: parseFloat(c0MgPerL),
      milk_plasma_ratio: parseFloat(milkPlasmaRatio),
      mrL_milk_ug_per_L: parseFloat(mrLMilkUgPerL),
      mrL_meat_ug_per_kg: parseFloat(mrLMeatUgPerKg),
      animal_type: animalType,
      Infection: infectionField,
      route_of_administration: routeOfAdministration,
      half_life_h_log: parseFloat(halfLifeHLog),
    };

    // Model's expected fields (from WithdrawalInput BaseModel)
    const modelExpectedFields = [
      'breed', 'weight_kg', 'age_years', 'lactation_stage', 'milk_yield_l_per_day',
      'drug_name', 'dose_mg_per_kg', 'number_of_doses', 'dose_interval_h', 'total_dose_mg',
      'Vd_L_per_kg', 'k_elim_per_h', 'C0_mg_per_L', 'milk_plasma_ratio',
      'mrL_milk_ug_per_L', 'mrL_meat_ug_per_kg', 'animal_type', 'Infection',
      'route_of_administration', 'half_life_h_log'
    ];

    // Verify all required fields are present
    const missingFields = modelExpectedFields.filter(field => payload[field] === undefined || payload[field] === null);
    const payloadFields = Object.keys(payload);

    // Log the payload being sent to model
    console.log("=".repeat(80));
    console.log(`[ML Prediction] 📤 PAYLOAD BEING SENT TO MODEL API:`);
    console.log(`[ML Prediction] Model URL: ${MILK_MODEL_URL}/predict`);
    console.log(`[ML Prediction] Full Payload:`, JSON.stringify(payload, null, 2));
    console.log(`[ML Prediction] Payload Fields Count: ${payloadFields.length}`);
    console.log(`[ML Prediction] Model Expected Fields Count: ${modelExpectedFields.length}`);
    
    // Validation check
    if (missingFields.length > 0) {
      console.error(`[ML Prediction] ❌ VALIDATION FAILED: Missing required fields:`, missingFields);
    } else {
      console.log(`[ML Prediction] ✅ VALIDATION PASSED: All required fields present`);
    }
    
    console.log(`[ML Prediction] Payload Fields Verification:`);
    modelExpectedFields.forEach(field => {
      const value = payload[field];
      const status = value !== undefined && value !== null ? '✅' : '❌';
      const type = typeof value;
      console.log(`  ${status} ${field}: ${value} (type: ${type})`);
    });
    
    console.log(`[ML Prediction] Data Source Mapping:`);
    console.log(`  - Animal Breed: ${animal.breed || 'N/A'} → Model Breed: ${breed}`);
    console.log(`  - Animal Weight: ${animal.weight || 'N/A'} ${animal.weightUnit || 'kg'} → ${weightKg} kg`);
    console.log(`  - Animal Age: ${animal.age || 'N/A'} ${animal.ageUnit || 'years'} → ${ageYears} years`);
    console.log(`  - Animal Species: ${animal.species || 'N/A'} → Animal Type: ${animalType}`);
    console.log(`  - Symptoms: "${symptoms || 'N/A'}" → Infection: ${infectionField}`);
    console.log(`  - Dosage: ${dosage || 'N/A'} → dose_mg_per_kg: ${doseMgPerKg}`);
    console.log(`  - Frequency: ${frequency || 'N/A'} → number_of_doses: ${numberOfDoses}, dose_interval_h: ${doseIntervalH}`);
    console.log(`  - Duration: ${duration || 'N/A'} days`);
    console.log(`  - Drug Name: ${originalDrugName} → ${modelDrugName} (model-compatible)`);
    console.log("=".repeat(80));

    // Prepare headers with API key if available
    const headers = {
      'Content-Type': 'application/json',
    };
    
    if (MILK_MODEL_API_KEY) {
      headers['X-API-Key'] = MILK_MODEL_API_KEY;
      console.log(`[ML Prediction] ✅ API Key included in headers`);
    } else {
      console.warn(`[ML Prediction] ⚠️ API Key not found in environment`);
    }

    // Call Milk Model API with retry logic for unknown drug names
    let response;
    let predictionValue;
    let usedFallbackDrug = false;

    try {
      response = await axios.post(
        `${MILK_MODEL_URL}/predict`,
        payload,
        {
          timeout: 15000, // 15 second timeout (longer for deployed service)
          headers: headers,
        }
      );
      
      // Log full ML model response for debugging
      console.log("=".repeat(80));
      console.log(`[ML Model Response] 📥 RAW RESPONSE FROM MODEL API:`);
      console.log(`[ML Model Response] URL: ${MILK_MODEL_URL}/predict`);
      console.log(`[ML Model Response] Status: ${response.status} ${response.statusText}`);
      console.log(`[ML Model Response] Full Response Data:`, JSON.stringify(response.data, null, 2));
      console.log(`[ML Model Response] Response Keys:`, Object.keys(response.data || {}));
      console.log(`[ML Model Response] predicted_category:`, response.data?.predicted_category);
      console.log(`[ML Model Response] predicted_withdrawal_days:`, response.data?.predicted_withdrawal_days);
      console.log(`[ML Model Response] predicted_withdrawal_days type:`, typeof response.data?.predicted_withdrawal_days);
      console.log("=".repeat(80));
      
      // New model API returns: { predicted_category, predicted_withdrawal_days }
      // Old model API returns: { prediction }
      predictionValue = response.data?.predicted_withdrawal_days || response.data?.prediction;
      
      console.log(`[ML Model Response] ✅ Extracted predictionValue:`, predictionValue);
      console.log(`[ML Model Response] predictionValue type:`, typeof predictionValue);
      console.log(`[ML Model Response] predictionValue is number:`, typeof predictionValue === 'number');
      
      if (predictionValue === undefined || predictionValue === null) {
        console.error(`[ML Model Response] ❌ Missing prediction value. Full response:`, response.data);
        throw new Error('Invalid response from ML service: missing prediction value');
      }
    } catch (apiError) {
      // Check if error is due to unknown drug name in encoder
      const errorDetail = apiError.response?.data?.detail || '';
      const isUnknownDrugError = errorDetail.includes('previously unseen labels') || 
                                 errorDetail.includes('unseen labels') ||
                                 errorDetail.toLowerCase().includes('drug');
      
      if (isUnknownDrugError && modelDrugName !== DRUG_NAME_MAPPING.DEFAULT) {
        // Try again with default drug name
        console.warn(`Drug name "${originalDrugName}" not recognized by model, using fallback: ${DRUG_NAME_MAPPING.DEFAULT}`);
        usedFallbackDrug = true;
        
        payload.drug_name = DRUG_NAME_MAPPING.DEFAULT;
        
        try {
          response = await axios.post(
            `${MILK_MODEL_URL}/predict`,
            payload,
            {
              timeout: 15000,
              headers: headers,
            }
          );
          
          // Log fallback response
          console.log(`[ML Model Response] Fallback response:`, JSON.stringify(response.data, null, 2));
          
          // New model API returns: { predicted_category, predicted_withdrawal_days }
          // Old model API returns: { prediction }
          predictionValue = response.data?.predicted_withdrawal_days || response.data?.prediction;
          
          console.log(`[ML Model Response] Fallback predictionValue:`, predictionValue);
          
          if (predictionValue === undefined || predictionValue === null) {
            console.error(`[ML Model Response] ❌ Missing prediction value in fallback. Full response:`, response.data);
            throw new Error('Invalid response from ML service: missing prediction value');
          }
        } catch (fallbackError) {
          // If even fallback fails, throw original error
          throw apiError;
        }
      } else {
        // Re-throw if not a drug name error
        throw apiError;
      }
    }

    // Log the raw predictionValue before mapping
    console.log(`[ML Model Response] Raw predictionValue received:`, predictionValue);
    console.log(`[ML Model Response] predictionValue type:`, typeof predictionValue);
    
    // predictionValue IS the withdrawal period in days directly from model
    // If predictionValue = 1, then withdrawal period = 1 day
    // If predictionValue = 2, then withdrawal period = 2 days
    // Use exact value from model - no ranges, no buffers
    const withdrawalDays = Math.round(predictionValue); // Round to nearest integer (days)
    
    // Ensure minimum 1 day and reasonable maximum
    const finalWithdrawalDays = Math.max(1, Math.min(withdrawalDays, 60)); // Between 1-60 days
    
    // Use exact days from model (no min/max range calculation)
    // Model gives exact days, so we use that exact value
    const withdrawalDaysExact = finalWithdrawalDays; // Exact days from model
    
    // For backward compatibility, keep min/max same as exact (no buffer)
    const withdrawalDaysMin = finalWithdrawalDays;
    const withdrawalDaysMax = finalWithdrawalDays;
    
    // Create withdrawal range string - use exact days format
    // Format: "2 days", "5 days", etc. (exact value from model)
    const withdrawalRange = `${finalWithdrawalDays}_days`;
    
    console.log(`[ML Model Response] Withdrawal period (exact days from model):`, finalWithdrawalDays);
    console.log(`[ML Model Response] Using exact value: ${finalWithdrawalDays} days (no range, no buffer)`);
    console.log(`[ML Model Response] withdrawalRange:`, withdrawalRange);

    // Determine risk levels based on withdrawal days (longer withdrawal = higher risk)
    // More days = higher MRL risk (medicine takes longer to clear)
    let mrlRisk = 'medium';
    let amuRisk = 'medium';
    
    if (finalWithdrawalDays >= 21) {
      // 21+ days = critical risk (very long withdrawal period)
      mrlRisk = 'critical';
      amuRisk = 'high';
    } else if (finalWithdrawalDays >= 14) {
      // 14-20 days = high risk
      mrlRisk = 'high';
      amuRisk = 'medium';
    } else if (finalWithdrawalDays >= 7) {
      // 7-13 days = medium risk
      mrlRisk = 'medium';
      amuRisk = 'medium';
    } else {
      // 1-6 days = low risk (short withdrawal period)
      mrlRisk = 'low';
      amuRisk = 'low';
    }
    
    console.log(`[ML Model Response] Risk levels - MRL:`, mrlRisk, `AMU:`, amuRisk);

    const result = {
      success: true,
      data: {
        withdrawalRange: withdrawalRange, // Format: "2_days", "5_days", etc.
        withdrawalDaysMin: withdrawalDaysMin, // Same as exact (no buffer)
        withdrawalDaysMax: withdrawalDaysMax, // Same as exact (no buffer)
        withdrawalDays: finalWithdrawalDays, // Exact days from model (e.g., 2, 5, 7)
        withdrawalDaysExact: finalWithdrawalDays, // Explicit exact value
        mrlRisk: mrlRisk,
        amuRisk: amuRisk,
        confidence: usedFallbackDrug ? 0.7 : 0.85, // Lower confidence if fallback drug used
        predictionValue: predictionValue, // Original value from ML model
        usedFallbackDrug: usedFallbackDrug, // Flag to indicate if fallback was used
        originalDrugName: originalDrugName, // Store original drug name
        modelDrugName: modelDrugName, // Store drug name used in model
      },
    };
    
    console.log(`[ML Model Response] Final processed result:`, JSON.stringify(result, null, 2));
    
    return result;
  } catch (error) {
    console.error('Milk Model Prediction Error:', error.message);
    if (error.response) {
      console.error('Response status:', error.response.status);
      console.error('Response data:', error.response.data);
    }
    
    // Return default values if ML service fails
    return {
      success: false,
      error: error.message,
      data: {
        withdrawalRange: '7-14_days', // Default conservative estimate
        withdrawalDaysMin: 7,
        withdrawalDaysMax: 14,
        withdrawalDays: 10,
        mrlRisk: 'medium',
        amuRisk: 'medium',
        confidence: 0.5,
        predictionValue: null,
      },
    };
  }
};

/**
 * Check if Milk Model service is available
 */
const checkMLServiceHealth = async () => {
  try {
    const headers = {};
    if (MILK_MODEL_API_KEY) {
      headers['X-API-Key'] = MILK_MODEL_API_KEY;
    }
    
    const response = await axios.get(`${MILK_MODEL_URL}/health`, {
      timeout: 5000,
      headers: headers,
    });
    return response.data.status === 'healthy' || response.data.status === 'ok';
  } catch (error) {
    // Try root endpoint as fallback
    try {
      const headers = {};
      if (MILK_MODEL_API_KEY) {
        headers['X-API-Key'] = MILK_MODEL_API_KEY;
      }
      
      const response = await axios.get(`${MILK_MODEL_URL}/`, {
        timeout: 5000,
        headers: headers,
      });
      return response.data.status === 'ok';
    } catch (fallbackError) {
      return false;
    }
  }
};

module.exports = {
  getMLPrediction,
  checkMLServiceHealth,
  getModelCompatibleDrugName, // Export for testing
  isModelTrainedDrug, // Export for validation
  MODEL_TRAINED_DRUGS, // Export model-trained drugs list
};

