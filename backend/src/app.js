const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const env = require('./config/env');
const db = require('./config/db');
const AppError = require('./utils/AppError');

const app = express();
// Trust X-Forwarded-For only behind Nginx, or clients could spoof it past the rate limit.
if (env.NODE_ENV === 'production') app.set('trust proxy', 1);
app.use(helmet(), cors({ origin: env.CORS_ORIGINS }), express.json({ limit: '10kb' }));
app.use(require('./middlewares/requestLogger'));

app.get('/health', (req, res) => {
  const ready = db.isReady();
  res.status(ready ? 200 : 503).json({ success: ready, data: { database: ready ? 'up' : 'down' } });
});
app.use('/api-docs', require('swagger-ui-express').serve, require('swagger-ui-express').setup(require('./config/swagger')));
app.use('/api/v1/auth', require('./modules/auth/auth.routes'));
app.use('/api/v1/equipment', require('./modules/equipment/equipment.routes'));
app.use((req, res, next) => next(new AppError(404, 'NOT_FOUND', 'Route not found.')));
app.use(require('./middlewares/errorHandler'));

module.exports = app;
