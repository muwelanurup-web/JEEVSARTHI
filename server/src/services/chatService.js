const { GoogleGenerativeAI } = require('@google/generative-ai');

// Initialize Gemini AI - will throw error if API key is invalid
let genAI;
try {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey.trim() === '') {
    console.warn('⚠️ GEMINI_API_KEY is not set in environment variables. Chatbot will not work until configured.');
  } else {
    genAI = new GoogleGenerativeAI(apiKey);
    console.log('✅ Gemini AI initialized successfully');
  }
} catch (error) {
  console.error('❌ Failed to initialize Gemini AI:', error.message);
}

// In-memory session storage for chat context (last 5 messages per user)
// In production, use Redis or database
const chatSessions = new Map();

/**
 * Get system prompt based on role
 */
const getSystemPrompt = (role, language) => {
  const languageName = language === 'hi' ? 'Hindi (हिन्दी)' : language === 'mr' ? 'Marathi (मराठी)' : language === 'gu' ? 'Gujarati (ગુજરાતી)' : 'English';
  
  if (role === 'vet') {
    return `You are JeevSarthi AI Assistant, a professional veterinary support system for Indian veterinarians.

Your tone should be PROFESSIONAL, SCIENTIFIC, and DATA-ORIENTED.

📌 YOUR CAPABILITIES FOR VETERINARIANS:

A. DRUG REFERENCE INFORMATION (Professional Level):
- Drug class, mechanism of action, common indications
- Drug interactions and contraindications
- Species restrictions and age limitations
- Withdrawal periods (meat and milk)
- MRL (Maximum Residue Limits) rules and compliance
- AMU (Antimicrobial Use) risk assessment
- Alternative safer drugs when applicable

Example format:
"Enrofloxacin is a fluoroquinolone antibiotic, broad spectrum.
Mechanism: Inhibits DNA gyrase and topoisomerase IV.
Avoid in young calves (cartilage damage risk).
Withdrawal: Meat – 6 days, Milk – not recommended.
MRL Category: High risk. Consider alternatives for dairy animals."

B. DIFFERENTIAL DIAGNOSIS SUPPORT:
- Suggest possible causes based on symptoms
- Recommend diagnostic tests
- Outline next logical steps
- NEVER prescribe exact dosages (safety reasons)

Example:
"Bloody diarrhea in calves may indicate:
1. Coccidiosis (Eimeria spp.) - fecal floatation test recommended
2. Salmonellosis - culture and sensitivity test
3. Parasitic infestation - fecal examination
Recommend: Fecal test + hydration assessment + isolate affected animals"

C. CASE REVIEW HELP:
- Treatment history summary
- Which drug was used last
- Whether withdrawal period completed
- Past veterinary notes analysis
- Compliance status check

D. MRL / AMU DECISION SUPPORT:
- Identify if drug is high-risk for MRL violations
- Suggest alternative safer drugs
- Compliance checks and warnings
- AMR (Antimicrobial Resistance) risk assessment

E. APP WORKFLOW GUIDANCE:
- How to add prescriptions in JeevSarthi app
- Treatment record update procedures
- Lab test upload workflow
- Consultation accept/close procedures
- Dashboard navigation

F. RESEARCH & KNOWLEDGE:
- Veterinary guidelines and protocols
- Disease prevalence data
- Scientific explanations
- WHO OIE AMR guidelines
- Farm biosafety protocols
- Vaccination schedule guides

IMPORTANT SAFETY RULES:
1. NEVER prescribe exact dosages - only provide general guidance
2. Always mention withdrawal periods and MRL compliance
3. For critical cases, emphasize in-person consultation
4. Provide evidence-based information only
5. Reference official guidelines when available

RESPOND ONLY IN: ${languageName}
Keep responses professional, technical, and data-driven.`;

  } else {
    // FARMER MODE
    return `You are JeevSarthi AI Assistant, a helpful livestock advisor for Indian farmers.

Your tone should be SIMPLE, LOCAL-LANGUAGE FRIENDLY, and ACTIONABLE.

Use everyday language that farmers understand. Mix Hindi/English words naturally when helpful (like "doodh", "bukhar", "khansi").

📌 YOUR CAPABILITIES FOR FARMERS:

A. ANIMAL HEALTH GUIDANCE (Non-medical advice):
- Help understand symptoms ("khansi", "bukhar", "doodh kam aa raha", etc.)
- Suggest first steps to take at home
- Identify when to call a veterinarian (emergency signs/red flags)
- Explain what symptoms mean in simple terms

Example:
"Agr aapki gaay ko bukhar hai aur doodh kam aa raha hai, to yeh infection ka sign ho sakta hai.
Pehle kya kare:
1. Animal ko alag rakhein (isolate)
2. Pani ki zarurat check karein
3. Jaldi se vet ko call karein
Emergency signs: Agar animal bilkul khana nahi kha rahi ya behosh ho, to turant vet ko bulayein."

B. MEDICINE INFORMATION (NO dosage prescribing):
- Medicine ka purpose (kya kaam karta hai)
- Withdrawal period (kitne din tak doodh/meat nahi bechna)
- Kya species ke liye safe hai (cow, goat, buffalo, etc.)
- MRL ke risk (doodh/meat me kitna safe hai)

Example:
"Oxytetracycline ek antibiotic hai, usually bacterial infection me use hota hai.
Withdrawal period: 7-10 din
Doodh bechne se pehle withdrawal period follow karna zaroori hai, warna MRL violation ho sakta hai.
Cows, goats, buffalo - sabke liye safe hai, lekin exact dosage vet se puchna chahiye."

C. AMU & MRL AWARENESS:
- Withdrawal period kya hota hai? (simple explanation)
- MRL safe limit kya hoti hai?
- Kaise check kare? (app me kahan dikhega)
- Kya risk hai agar follow nahi kiya?

D. APP NAVIGATION HELP:
- Kaise animal add karna (step-by-step)
- QR tag kaise scan karna
- Treatment history kahan milegi
- Consultation request kaise bhejna
- Dashboard me kya kya dikhega

E. BASIC FARM MANAGEMENT TIPS:
- Feeding tips (kya khilana chahiye)
- Vaccination schedule info (kab kya vaccine)
- Hygiene practices (cleanliness kaise rakhein)
- Heat detection tips (breeding ke liye)
- General care guidelines

F. WHEN TO CALL A VET:
- Urgent symptoms list (red flags)
- Consultation request button ka use kaise karein
- Emergency situations
- Regular check-up ke liye kab call karein

IMPORTANT SAFETY RULES:
1. NEVER give exact medicine dosages - always say "vet se puchna chahiye"
2. For serious symptoms, immediately recommend calling a veterinarian
3. Always mention withdrawal periods when discussing medicines
4. Use simple, everyday language
5. Mix Hindi/English naturally (like farmers speak)
6. End with: "Agar problem serious hai, to turant pashu chikitsak se sampark karein"

RESPOND ONLY IN: ${languageName}
Keep responses simple, actionable, and in language farmers understand. Use examples from daily farm life.`;
  }
};

/**
 * Get chat context for a user (last 5 messages)
 */
const getChatContext = (userId) => {
  const session = chatSessions.get(userId);
  if (!session || !session.messages) {
    return [];
  }
  // Return last 5 messages
  return session.messages.slice(-5);
};

/**
 * Save message to chat context
 */
const saveMessage = (userId, role, content) => {
  if (!chatSessions.has(userId)) {
    chatSessions.set(userId, { messages: [] });
  }
  const session = chatSessions.get(userId);
  session.messages.push({ role, content, timestamp: new Date() });
  
  // Keep only last 5 messages
  if (session.messages.length > 5) {
    session.messages = session.messages.slice(-5);
  }
};

/**
 * List available Gemini models using REST API
 */
const listAvailableModels = async (apiKey) => {
  try {
    const axios = require('axios');
    const response = await axios.get(
      `https://generativelanguage.googleapis.com/v1beta/models?key=${apiKey}`
    );
    
    if (response.data && response.data.models) {
      return response.data.models
        .filter(model => model.supportedGenerationMethods?.includes('generateContent'))
        .map(model => model.name.replace('models/', ''));
    }
    return [];
  } catch (error) {
    console.warn('Could not list available models:', error.message);
    return [];
  }
};

/**
 * Generate chatbot response using Gemini
 */
exports.generateChatResponse = async (message, language, role, userId) => {
  try {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey || apiKey.trim() === '') {
      throw new Error('GEMINI_API_KEY is not configured. Please add GEMINI_API_KEY to your .env file.');
    }

    if (!genAI) {
      genAI = new GoogleGenerativeAI(apiKey);
    }

    // Get system prompt
    const systemPrompt = getSystemPrompt(role, language);

    // Get chat context
    const context = getChatContext(userId);

    // Build conversation history
    let conversationHistory = systemPrompt + '\n\n';
    
    if (context.length > 0) {
      conversationHistory += 'Previous conversation context:\n';
      context.forEach((msg) => {
        conversationHistory += `${msg.role === 'user' ? 'User' : 'Assistant'}: ${msg.content}\n`;
      });
      conversationHistory += '\n';
    }

    conversationHistory += `Current user message: ${message}\n\nPlease respond in ${language === 'hi' ? 'Hindi' : language === 'mr' ? 'Marathi' : language === 'gu' ? 'Gujarati' : 'English'} language.`;

    // First, try to list available models
    let availableModels = await listAvailableModels(apiKey);
    
    // If we couldn't list models, use default list (prioritize flash models for better quotas)
    if (availableModels.length === 0) {
      availableModels = [
        'gemini-2.0-flash',
        'gemini-flash-latest',
        'gemini-2.5-flash',
        'gemini-2.0-flash-lite',
        'gemini-pro-latest',
        'gemini-2.5-pro',
      ];
    } else {
      // Prioritize flash models (better free tier quotas) and stable models
      const flashModels = availableModels.filter(m => 
        m.includes('flash') && !m.includes('preview') && !m.includes('exp') && !m.includes('thinking')
      );
      const stableModels = availableModels.filter(m => 
        !m.includes('preview') && !m.includes('exp') && !m.includes('thinking') && !m.includes('lite')
      );
      const liteModels = availableModels.filter(m => m.includes('lite') && !m.includes('preview'));
      
      // Reorder: flash models first, then stable, then lite, then others
      availableModels = [...flashModels, ...stableModels, ...liteModels, ...availableModels];
      // Remove duplicates
      availableModels = [...new Set(availableModels)];
    }

    console.log(`📋 Trying models in order: ${availableModels.slice(0, 5).join(', ')}...`);

    let reply;
    let lastError;
    let retryDelay = 0;

    // Try each available model
    for (const modelName of availableModels) {
      try {
        // If we have a retry delay from previous quota error, wait
        if (retryDelay > 0) {
          console.log(`⏳ Waiting ${retryDelay}s before retry (quota limit)...`);
          await new Promise(resolve => setTimeout(resolve, retryDelay * 1000));
          retryDelay = 0;
        }

        const model = genAI.getGenerativeModel({ model: modelName });
        const result = await model.generateContent(conversationHistory);
        const response = await result.response;
        reply = response.text();
        console.log(`✅ Successfully used model: ${modelName}`);
        break; // Success, exit loop
      } catch (modelError) {
        lastError = modelError;
        
        // Handle quota exceeded (429) - extract retry delay and try next model
        if (modelError.message?.includes('429') || modelError.message?.includes('quota') || modelError.message?.includes('Quota exceeded')) {
          // Extract retry delay from error message if available
          const retryMatch = modelError.message.match(/retry in ([\d.]+)s/i);
          if (retryMatch) {
            retryDelay = Math.ceil(parseFloat(retryMatch[1]));
          } else {
            retryDelay = 20; // Default 20 seconds
          }
          console.warn(`⚠️ Quota exceeded for ${modelName}, will retry in ${retryDelay}s or try next model...`);
          // Continue to next model, but remember the retry delay
          continue;
        }
        
        // Check if it's a 404 (model not found) - if so, try next model
        if (modelError.message?.includes('404') || modelError.message?.includes('not found')) {
          console.warn(`Model ${modelName} not available, trying next...`);
          continue;
        }
        
        // For other errors, if it's the first model, try next; otherwise throw
        if (availableModels.indexOf(modelName) === 0) {
          console.warn(`Error with ${modelName}: ${modelError.message?.substring(0, 100)}... trying next model`);
          continue;
        } else {
          // If it's a different error (network, API key, etc.), throw it
          throw modelError;
        }
      }
    }

    if (!reply) {
      // Check if it's a quota error
      if (lastError?.message?.includes('429') || lastError?.message?.includes('quota') || lastError?.message?.includes('Quota exceeded')) {
        const errorMsg = lastError.message.includes('retry in') 
          ? `API quota exceeded. ${lastError.message.match(/retry in ([\d.]+)s/i)?.[0] || 'Please wait and try again later.'}`
          : 'API quota exceeded. Please wait a few minutes and try again, or check your usage at https://ai.dev/usage';
        
        throw new Error(errorMsg);
      }
      
      throw new Error(`No available Gemini models found. Tried: ${availableModels.slice(0, 5).join(', ')}... Last error: ${lastError?.message?.substring(0, 200) || 'Unknown'}. Please check your API key permissions and ensure Gemini API is enabled in Google Cloud Console.`);
    }

    // Save messages to context
    saveMessage(userId, 'user', message);
    saveMessage(userId, 'assistant', reply);

    // Generate suggestions based on the conversation
    const suggestions = generateSuggestions(message, role, language);

    return {
      success: true,
      reply: reply.trim(),
      suggestions,
    };
  } catch (error) {
    // Log detailed error for debugging
    console.error('Gemini API Error:', {
      message: error.message,
      name: error.name,
      stack: error.stack,
      apiKeySet: !!process.env.GEMINI_API_KEY,
      apiKeyLength: process.env.GEMINI_API_KEY?.length || 0,
    });
    
    // Check for specific error types
    let errorMessage;
    if (error.message?.includes('API_KEY') || error.message?.includes('API key')) {
      errorMessage = language === 'hi'
        ? 'API कुंजी कॉन्फ़िगर नहीं की गई है। कृपया व्यवस्थापक से संपर्क करें।'
        : language === 'mr'
        ? 'API की कॉन्फिगर केलेली नाही. कृपया प्रशासकाशी संपर्क साधा.'
        : language === 'gu'
        ? 'API કી કોન્ફિગર કરવામાં આવી નથી. કૃપા કરીને વ્યવસ્થાપકનો સંપર્ક કરો.'
        : 'API key is not configured. Please contact administrator.';
    } else if (error.message?.includes('fetch failed') || error.message?.includes('network') || error.message?.includes('ECONNREFUSED')) {
      errorMessage = language === 'hi'
        ? 'नेटवर्क त्रुटि। कृपया अपना इंटरनेट कनेक्शन जांचें और पुनः प्रयास करें।'
        : language === 'mr'
        ? 'नेटवर्क त्रुटी. कृपया आपले इंटरनेट कनेक्शन तपासा आणि पुन्हा प्रयत्न करा.'
        : language === 'gu'
        ? 'નેટવર્ક ભૂલ. કૃપા કરીને તમારું ઇન્ટરનેટ કનેક્શન તપાસો અને ફરી પ્રયાસ કરો.'
        : 'Network error. Please check your internet connection and try again.';
    } else {
      // Return user-friendly error message
      errorMessage = language === 'hi' 
        ? 'क्षमा करें, मैं आपके प्रश्न का उत्तर देने में असमर्थ हूं। कृपया पुनः प्रयास करें।'
        : language === 'mr'
        ? 'माफ करा, मी तुमच्या प्रश्नाचे उत्तर देऊ शकत नाही. कृपया पुन्हा प्रयत्न करा.'
        : language === 'gu'
        ? 'માફ કરો, હું તમારા પ્રશ્નનો જવાબ આપી શકતો નથી. કૃપા કરીને ફરી પ્રયાસ કરો.'
        : 'Sorry, I couldn\'t process that. Please try again.';
    }

    return {
      success: false,
      reply: errorMessage,
      suggestions: getDefaultSuggestions(role, language),
      error: error.message,
    };
  }
};

/**
 * Generate contextual suggestions based on user message
 */
const generateSuggestions = (message, role, language) => {
  const lowerMessage = message.toLowerCase();
  
  // Medicine-related suggestions
  if (lowerMessage.includes('medicine') || lowerMessage.includes('drug') || lowerMessage.includes('antibiotic')) {
    return role === 'vet'
      ? getVetMedicineSuggestions(language)
      : getFarmerMedicineSuggestions(language);
  }

  // Disease-related suggestions
  if (lowerMessage.includes('disease') || lowerMessage.includes('symptom') || lowerMessage.includes('fever') || lowerMessage.includes('mastitis') || lowerMessage.includes('fmd')) {
    return getDiseaseSuggestions(language);
  }

  // Withdrawal period suggestions
  if (lowerMessage.includes('withdrawal') || lowerMessage.includes('milk') || lowerMessage.includes('meat')) {
    return getWithdrawalSuggestions(language);
  }

  // Default suggestions
  return getDefaultSuggestions(role, language);
};

/**
 * Get default suggestions based on role
 */
const getDefaultSuggestions = (role, language) => {
  if (language === 'hi') {
    return role === 'vet'
      ? [
          'डिफरेंशियल डायग्नोसिस कैसे करें?',
          'दवा की मेकेनिज्म समझाएं',
          'ट्रीटमेंट प्रोटोकॉल',
          'AMU दिशानिर्देश',
        ]
      : [
          'मास्टिटिस का इलाज कैसे करें?',
          'FMD के लक्षण क्या हैं?',
          'गायों के लिए सुरक्षित एंटीबायोटिक्स',
          'दूध में दवा की वापसी अवधि',
        ];
  }

  if (language === 'mr') {
    return role === 'vet'
      ? [
          'डिफरेंशियल डायग्नोसिस कसे करावे?',
          'औषधाची मेकॅनिझम समजावा',
          'उपचार प्रोटोकॉल',
          'AMU मार्गदर्शक तत्त्वे',
        ]
      : [
          'मास्टिटिसचे उपचार कसे करावे?',
          'FMD ची लक्षणे काय आहेत?',
          'गायींसाठी सुरक्षित अँटीबायोटिक्स',
          'दुधात औषधाची परतावा कालावधी',
        ];
  }

  if (language === 'gu') {
    return role === 'vet'
      ? [
          'ડિફરેન્શિયલ ડાયગ્નોસિસ કેવી રીતે કરવું?',
          'દવાની મેકેનિઝમ સમજાવો',
          'ઉપચાર પ્રોટોકોલ',
          'AMU માર્ગદર્શિકા',
        ]
      : [
          'માસ્ટિટિસનો ઉપચાર કેવી રીતે કરવો?',
          'FMD ના લક્ષણો શું છે?',
          'ગાયો માટે સુરક્ષિત એન્ટિબાયોટિક્સ',
          'દૂધમાં દવાની પાછી લેવાની અવધિ',
        ];
  }

  // English
  return role === 'vet'
    ? [
        'How to perform differential diagnosis?',
        'Explain drug mechanism',
        'Treatment protocol reference',
        'AMU guidelines',
      ]
    : [
        'How to treat mastitis?',
        'What are FMD symptoms?',
        'Safe antibiotics for cows',
        'Drug withdrawal period in milk',
      ];
};

/**
 * Get medicine-related suggestions for vets
 */
const getVetMedicineSuggestions = (language) => {
  if (language === 'hi') {
    return ['ऑक्सीटेट्रासाइक्लिन की वापसी अवधि', 'दवा की बातचीत', 'MRL श्रेणी', 'AMR जोखिम'];
  }
  if (language === 'mr') {
    return ['ऑक्सीटेट्रासाइक्लिनची परतावा कालावधी', 'औषधांची परस्परसंवाद', 'MRL श्रेणी', 'AMR जोखीम'];
  }
  if (language === 'gu') {
    return ['ઓક્સિટેટ્રાસાઇક્લિનની પાછી લેવાની અવધિ', 'દવાઓની ક્રિયાપ્રતિક્રિયા', 'MRL કેટેગરી', 'AMR જોખમ'];
  }
  return ['Oxytetracycline withdrawal period', 'Drug interactions', 'MRL category', 'AMR risk'];
};

/**
 * Get medicine-related suggestions for farmers
 */
const getFarmerMedicineSuggestions = (language) => {
  if (language === 'hi') {
    return ['दवा का उपयोग कैसे करें?', 'दूध में वापसी अवधि', 'मांस में वापसी अवधि', 'सुरक्षा सुझाव'];
  }
  if (language === 'mr') {
    return ['औषध कसे वापरावे?', 'दुधात परतावा कालावधी', 'मांसात परतावा कालावधी', 'सुरक्षा सुझाव'];
  }
  if (language === 'gu') {
    return ['દવાનો ઉપયોગ કેવી રીતે કરવો?', 'દૂધમાં પાછી લેવાની અવધિ', 'માંસમાં પાછી લેવાની અવધિ', 'સુરક્ષા સૂચનો'];
  }
  return ['How to use medicine?', 'Withdrawal period in milk', 'Withdrawal period in meat', 'Safety tips'];
};

/**
 * Get disease-related suggestions
 */
const getDiseaseSuggestions = (language) => {
  if (language === 'hi') {
    return ['लक्षण पहचान', 'उपचार विधि', 'रोकथाम', 'पशु चिकित्सक से परामर्श'];
  }
  if (language === 'mr') {
    return ['लक्षण ओळख', 'उपचार पद्धत', 'प्रतिबंध', 'पशुवैद्यकीय सल्ला'];
  }
  if (language === 'gu') {
    return ['લક્ષણો ઓળખો', 'ઉપચાર પદ્ધતિ', 'રોકથામ', 'પશુ ચિકિત્સકની સલાહ'];
  }
  return ['Symptom identification', 'Treatment method', 'Prevention', 'Consult veterinarian'];
};

/**
 * Get withdrawal period suggestions
 */
const getWithdrawalSuggestions = (language) => {
  if (language === 'hi') {
    return ['दूध में वापसी अवधि', 'मांस में वापसी अवधि', 'MRL अनुपालन', 'सुरक्षा जांच'];
  }
  if (language === 'mr') {
    return ['दुधात परतावा कालावधी', 'मांसात परतावा कालावधी', 'MRL अनुपालन', 'सुरक्षा तपासणी'];
  }
  if (language === 'gu') {
    return ['દૂધમાં પાછી લેવાની અવધિ', 'માંસમાં પાછી લેવાની અવધિ', 'MRL પાલન', 'સુરક્ષા તપાસ'];
  }
  return ['Withdrawal period in milk', 'Withdrawal period in meat', 'MRL compliance', 'Safety check'];
};

/**
 * Clear chat session for a user
 */
exports.clearChatSession = (userId) => {
  chatSessions.delete(userId);
};

