import app from './app.js';
import './config/dotenv.js';
import { testConnection } from './config/db.js';
import DatabaseSync from './utils/databaseSync.js';
import { initFirebaseAdmin } from './utils/fcm.js';
import logger from './utils/logger.js';

const PORT = process.env.PORT || 8055;

const startServer = async () => {
  logger.info('🚀 Starting Event Management Backend Server...');
  
  // Step 1: Test DB connection
  const dbConnected = await testConnection();
  if (!dbConnected) {
    logger.error('❌ Failed to connect to database. Server will not start.');
    process.exit(1);
  }

  // Step 2: Initialize database synchronization
  try {
    logger.info('🔄 Initializing database synchronization...');
    const dbSync = new DatabaseSync();
    await dbSync.runMigrations();
    logger.info('✅ Database synchronization completed');
  } catch (error) {
    logger.error('❌ Database sync failed:', error.message);
    logger.warn('⚠️ Server will continue without sync - run migrations manually if needed');
  }

  // Step 3: Initialize Firebase Admin for background push notifications
  initFirebaseAdmin();

  // Step 4: Start server
  app.listen(PORT, '0.0.0.0', () => {
    logger.info(`🚀 Server is running at http://localhost:${PORT}`);
    logger.info(`🌐 Server accessible from network at http://0.0.0.0:${PORT}`);
    logger.info(`📊 Database: Connected to Local PostgreSQL`);
    logger.info(`🌍 Environment: ${process.env.NODE_ENV || 'development'}`);
  });
};

app.get("/", (req, res) => {
  res.json({ message: "Welcome to Decoration Application." });
});

app.post("/", (req, res) => {
  res.json({ message: "Welcome to Decoration Application." });
});

startServer().catch(error => {
  logger.error('❌ Failed to start server:', error);
  process.exit(1);
});
