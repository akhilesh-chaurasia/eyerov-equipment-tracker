const http = require('http');
const env = require('./config/env');
const db = require('./config/db');
const socket = require('./config/socket');
const logger = require('./config/logger');
const app = require('./app');

async function main() {
  await db.connect(env.MONGODB_URI);
  const server = http.createServer(app);
  const io = socket.init(server);
  server.listen(env.PORT, () => logger.info(`API listening on ${env.PORT}`));

  let shuttingDown = false;
  const shutdown = (signal) => {
    if (shuttingDown) return;
    shuttingDown = true;
    logger.info({ signal }, 'Graceful shutdown initiated');

    const forceTimer = setTimeout(() => {
      logger.error('Shutdown timed out; forcing exit');
      process.exit(1);
    }, 10000);
    forceTimer.unref();

    io.close(async () => {
      try {
        await db.disconnect();
        process.exit(0);
      } catch (err) {
        logger.error({ err }, 'Error disconnecting database');
        process.exit(1);
      }
    });
  };
  process.once('SIGINT', () => shutdown('SIGINT'));
  process.once('SIGTERM', () => shutdown('SIGTERM'));
  process.on('unhandledRejection', (err) => {
    logger.error({ err }, 'Unhandled promise rejection');
    shutdown('unhandledRejection');
  });
  process.on('uncaughtException', (err) => {
    logger.fatal({ err }, 'Uncaught exception');
    shutdown('uncaughtException');
  });
}

main().catch((err) => {
  logger.fatal({ err }, 'Startup failed. Is MongoDB reachable?');
  process.exit(1);
});
