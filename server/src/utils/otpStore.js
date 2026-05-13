/**
 * Temporary OTP storage (in-memory)
 * For production, use Redis with TTL
 */
const otpStore = new Map();

// Clean up expired OTPs (older than 10 minutes)
setInterval(() => {
  const now = Date.now();
  for (const [key, value] of otpStore.entries()) {
    if (value.expiresAt && value.expiresAt < now) {
      otpStore.delete(key);
    }
  }
}, 60000); // Check every minute

module.exports = otpStore;

