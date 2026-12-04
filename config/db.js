import pkg from 'pg';
import dotenv from 'dotenv';

dotenv.config();
const { Pool } = pkg;

// Database configuration for Local PostgreSQL
const dbConfig = {
  connectionString: process.env.DATABASE_URL || 
    `postgresql://${process.env.DB_USER || 'postgres'}:${process.env.DB_PASSWORD || 'postgres'}@${process.env.DB_HOST || 'localhost'}:${process.env.DB_PORT || '5432'}/${process.env.DB_NAME || 'decora'}`,
    
  ssl: false, // Disable SSL for local development
  // Connection pool settings - optimized for stability
  max: 10, // Reduced maximum number of clients in the pool
  min: 2, // Minimum number of clients to maintain
  idleTimeoutMillis: 60000, // Increased to 60 seconds
  connectionTimeoutMillis: 30000, // Increased to 30 seconds
  acquireTimeoutMillis: 30000, // Time to wait for a connection from the pool
  statement_timeout: 30000, // Query timeout
  query_timeout: 30000, // Query timeout
  keepAlive: true, // Keep connections alive
  keepAliveInitialDelayMillis: 10000, // Initial delay for keep-alive
};

const pool = new Pool(dbConfig);

// Function to test connection with retry logic
export const testConnection = async (retries = 5, delay = 3000) => {
  console.log('🔍 Testing database connection...');
  console.log(`📡 Host: ${process.env.DB_HOST || 'localhost'}`);
  console.log(`🔌 Port: ${process.env.DB_PORT || '5432'}`);
  console.log(`🗄️ Database: ${process.env.DB_NAME || 'decorationdb1'}`);
  
  while (retries) {
    try {
      const client = await pool.connect();
      const result = await client.query('SELECT NOW() as current_time, version() as db_version');
      console.log('✅ Database connected successfully');
      console.log(`⏰ Server time: ${result.rows[0].current_time}`);
      console.log(`📊 Database version: ${result.rows[0].db_version}`);
      client.release();
      return true;
    } catch (err) {
      console.error(`❌ DB connection error: ${err.message}`);
      console.error(`🔍 Error code: ${err.code}`);
      retries -= 1;
      if (retries === 0) {
        console.error('❌ Could not connect to the database after multiple attempts.');
        console.error('💡 Please check your .env file and ensure the database credentials are correct.');
        console.error('💡 Make sure PostgreSQL is running on localhost:5432');
        return false;
      }
      console.log(`🔄 Retrying in ${delay / 1000} seconds... (${retries} attempts left)`);
      await new Promise(res => setTimeout(res, delay));
    }
  }
};

export default pool;

export const syncDatabase = async () => {
  const client = await pool.connect();
  try {
    console.log('📄 Syncing database schema...');
    
    // Example: Create a table for events (replace or expand as needed)
    await client.query(`
      CREATE TABLE IF NOT EXISTS events (
        id SERIAL PRIMARY KEY,
        title VARCHAR(255) NOT NULL,
        description TEXT,
        date TIMESTAMP NOT NULL,
        location VARCHAR(255),
        created_at TIMESTAMP DEFAULT NOW()
      );
    `);

    // Add more table creation scripts as needed
    console.log('✅ Database schema synced successfully.');
  } catch (error) {
    console.error('❌ Failed to sync database schema:', error.message);
    throw error;
  } finally {
    client.release();
  }
};

