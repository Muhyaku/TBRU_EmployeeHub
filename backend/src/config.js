import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.join(__dirname, '../../.env') });

export const config = {
  port: parseInt(process.env.PORT || '5000', 10),
  jwtSecret: process.env.JWT_SECRET || 'employee-hub-secure-jwt-secret-key-2026-production',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '24h',
  corsOrigin: process.env.CORS_ORIGIN || 'http://localhost:5173',
  dbPath: process.env.DB_PATH || path.join(__dirname, '../../data/employeehub.db'),
  googleScriptUrl: process.env.GOOGLE_SCRIPT_URL || '',
  googleScriptApiKey: process.env.GOOGLE_SCRIPT_API_KEY || '',
  attendanceTimezone: process.env.ATTENDANCE_TIMEZONE || 'Asia/Jakarta',
  environment: process.env.NODE_ENV || 'development'
};
