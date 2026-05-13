const twilio = require('twilio');

// Initialize Twilio client if credentials are provided
let twilioClient = null;

if (process.env.TWILIO_ACCOUNT_SID && process.env.TWILIO_AUTH_TOKEN) {
  twilioClient = twilio(
    process.env.TWILIO_ACCOUNT_SID,
    process.env.TWILIO_AUTH_TOKEN
  );
}

/**
 * Send SMS alert
 * Supports Twilio SMS service
 * @param {String} to - Recipient phone number
 * @param {String} message - Message to send
 * @param {String} otp - Optional: OTP code (for logging purposes)
 * @returns {Promise<Object>} - SMS response
 */
const sendSMS = async (to, message, otp = null) => {

  // Try Twilio if configured
  if (twilioClient) {
    try {
      const result = await twilioClient.messages.create({
        body: message,
        from: process.env.TWILIO_PHONE,
        to: to,
      });

      return {
        success: true,
        sid: result.sid,
        message: 'SMS sent successfully via Twilio',
        provider: 'Twilio',
      };
    } catch (error) {
      console.error('Twilio SMS sending error:', error);
      return {
        success: false,
        message: error.message,
        provider: 'Twilio',
      };
    }
  }

  // No SMS service configured
  console.warn('No SMS service configured. Twilio credentials required.');
  return { 
    success: false, 
    message: 'SMS service not configured. Please configure Twilio in .env file.',
  };
};

/**
 * Send SMS alert for withdrawal period
 * @param {String} phone - Farmer phone number
 * @param {String} animalId - Animal ID
 * @param {Date} withdrawalEndDate - Withdrawal end date
 * @returns {Promise<Object>} - SMS result
 */
const sendWithdrawalAlert = async (phone, animalId, withdrawalEndDate) => {
  const message = `⚠️ JEEVSARTHI Alert: Withdrawal period ending for Animal ${animalId} on ${withdrawalEndDate.toLocaleDateString()}. Please do not sell milk/meat until then.`;
  return await sendSMS(phone, message);
};

/**
 * Send SMS alert for MRL violation
 * @param {String} phone - Farmer phone number
 * @param {String} animalId - Animal ID
 * @param {String} medicine - Medicine name
 * @returns {Promise<Object>} - SMS result
 */
const sendMRLViolationAlert = async (phone, animalId, medicine) => {
  const message = `❌ JEEVSARTHI Alert: MRL violation detected for Animal ${animalId}. Medicine: ${medicine}. Immediate action required - stop selling milk/meat.`;
  return await sendSMS(phone, message);
};

module.exports = {
  sendSMS,
  sendWithdrawalAlert,
  sendMRLViolationAlert,
};

