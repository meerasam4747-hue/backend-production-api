/**
 * JWT Configuration
 * Centralized configuration for JSON Web Tokens
 */

const jwtConfig = {
  secret: process.env.JWT_SECRET,
  expiresIn: process.env.JWT_EXPIRE || '7d',
  
  // JWT Options
  options: {
    issuer: 'production-api',
    audience: 'production-api-users',
  },
};

/**
 * Validate JWT configuration on startup
 */
const validateJWTConfig = () => {
  if (!jwtConfig.secret) {
    throw new Error('❌ JWT_SECRET is not defined in environment variables');
  }

  if (jwtConfig.secret.length < 32) {
    console.warn('⚠️  WARNING: JWT_SECRET should be at least 32 characters long for security');
  }

  console.log('✅ JWT Configuration validated');
};

module.exports = {
  jwtConfig,
  validateJWTConfig,
};