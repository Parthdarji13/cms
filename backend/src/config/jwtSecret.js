const crypto = require('crypto');

// Generate a dynamic secret on each server process boot so server restart invalidates old sessions
const JWT_SECRET = process.env.PERSISTENT_JWT === 'true'
  ? (process.env.JWT_SECRET || 'dev-jwt-secret-change-in-production')
  : crypto.randomBytes(32).toString('hex');

module.exports = JWT_SECRET;
