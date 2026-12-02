import dotenv from 'dotenv';
dotenv.config();

import app from './app.js';
import pool, { query } from './config/db.js';

const PORT = process.env.PORT || 5001;

async function startServer() {
  try {
    // Test PostgreSQL database connection
    const res = await query('SELECT NOW() AS current_time, current_database() AS db_name');
    console.log(`[Database] Connected successfully to "${res.rows[0].db_name}" at ${res.rows[0].current_time}`);

    const server = app.listen(PORT, () => {
      console.log(`[Server] 7Story Event Backend is running on http://localhost:${PORT}`);
      console.log(`[Server] Health check available at http://localhost:${PORT}/api/health`);
    });

    // Graceful Shutdown
    const shutdown = async (signal) => {
      console.log(`\n[Server] Received ${signal}. Starting graceful shutdown...`);
      server.close(async () => {
        console.log('[Server] HTTP server closed.');
        try {
          await pool.end();
          console.log('[Database] Database pool closed.');
          process.exit(0);
        } catch (err) {
          console.error('[Database] Error closing database pool:', err);
          process.exit(1);
        }
      });

      // Force shutdown after 10 seconds if not finished
      setTimeout(() => {
        console.error('[Server] Could not close connections in time, forcefully shutting down');
        process.exit(1);
      }, 10000);
    };

    process.on('SIGINT', () => shutdown('SIGINT'));
    process.on('SIGTERM', () => shutdown('SIGTERM'));

  } catch (error) {
    console.error('[Server] Fatal error during startup:', error.message);
    process.exit(1);
  }
}

startServer();
