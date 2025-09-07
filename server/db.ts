// Database connection setup for PostgreSQL with fallback to mock
import { Pool } from "pg";
import mockDb from "./db-mock.ts";

let pool: any;

try {
  // Try to create PostgreSQL connection
  pool = new Pool({
  user: process.env.PGUSER || "postgres",
  host: process.env.PGHOST || "172.20.3.196",
  database: process.env.PGDATABASE || "act_db",
  password: process.env.PGPASSWORD || "sdfpa$18372",
  port: process.env.PGPORT ? parseInt(process.env.PGPORT, 10) : 5432,
    // Add connection timeout and retry settings for enterprise stability
    connectionTimeoutMillis: 10000,
    idleTimeoutMillis: 30000,
    max: 20, // Maximum number of clients in the pool
  });

  // Handle connection errors gracefully
  pool.on('error', (err) => {
    console.error('Unexpected error on idle client', err);
  });

  // Test the connection
  pool.query('SELECT 1').then(() => {
    console.log('✅ PostgreSQL connection established');
  }).catch((err) => {
    console.log('⚠️ PostgreSQL connection failed, using mock database');
    pool = mockDb;
  });

} catch (error) {
  console.log('⚠️ PostgreSQL not available, using mock database');
  pool = mockDb;
}

export default pool;
