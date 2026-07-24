// Persistent JWT Secret loaded from environment variables
const JWT_SECRET = process.env.JWT_SECRET || 'dev-jwt-secret-change-in-production';

module.exports = JWT_SECRET;
