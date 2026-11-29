import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';

const currentDirectory = path.dirname(fileURLToPath(import.meta.url));

dotenv.config({ path: path.resolve(currentDirectory, '../../.env'), quiet: true });

const nodeEnv = process.env.NODE_ENV || 'development';
const isProduction = nodeEnv === 'production';
const isTest = nodeEnv === 'test';

function requiredSecret(name, developmentFallback) {
  const value = process.env[name];
  if (value) return value;
  if (isProduction) throw new Error(`${name} is required in production`);
  return developmentFallback;
}

const mongoUri = process.env.MONGO_URI || process.env.MONGODB_URI || (isProduction ? null : 'memory');
if (isProduction && !mongoUri) throw new Error('MONGO_URI is required in production');

const corsOrigins = (process.env.CLIENT_URL || process.env.CORS_ORIGIN || 'http://localhost:5173')
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);

const appTimeZone = process.env.APP_TIMEZONE || 'Asia/Kolkata';
new Intl.DateTimeFormat('en-US', { timeZone: appTimeZone }).format(new Date());

export const env = Object.freeze({
  nodeEnv,
  isProduction,
  isTest,
  port: Number(process.env.PORT || 5000),
  mongoUri,
  jwtAccessSecret: requiredSecret('JWT_ACCESS_SECRET', 'studyroom_development_access_secret'),
  jwtRefreshSecret: requiredSecret('JWT_REFRESH_SECRET', 'studyroom_development_refresh_secret'),
  accessTokenTtl: '15m',
  refreshTokenTtl: '7d',
  refreshCookieName: 'studyroom_refresh',
  refreshCookiePath: '/api/auth',
  corsOrigins,
  bcryptRounds: Number(process.env.BCRYPT_ROUNDS || 12),
  appTimeZone,
  project: 'StudyRoom',
  projectId: '2501730294'
});
