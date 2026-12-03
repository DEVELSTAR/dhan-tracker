import mysql from 'mysql2/promise';
import dotenv from 'dotenv';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.resolve(__dirname, '../../.env') });
dotenv.config();

const dbHost = process.env.DB_HOST === 'localhost' ? '127.0.0.1' : (process.env.DB_HOST || '127.0.0.1');

const pool = mysql.createPool({
  host: dbHost,
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'dhan_tracker_db',
  port: parseInt(process.env.DB_PORT || '3308', 10),
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  enableKeepAlive: true,
  keepAliveInitialDelay: 10000,
  dateStrings: true,
  timezone: '+05:30',
  charset: 'utf8mb4',
});

export async function testConnection() {
  try {
    const connection = await pool.getConnection();
    console.log(`[MySQL] Connected to database: ${process.env.DB_NAME || 'dhan_tracker_db'}`);
    connection.release();
    return true;
  } catch (err) {
    console.warn(`[MySQL Notice] Could not connect to MySQL: ${err.message}`);
    return false;
  }
}

export { pool };
export default pool;
