const { Server } = require('socket.io');
const env = require('./env');
const { verifyToken } = require('../modules/auth/auth.service');

const MAX_TIMEOUT_MS = 2_147_483_647; // Max 32-bit signed int for setTimeout

let io;

exports.init = (server) => {
  io = new Server(server, { cors: { origin: env.CORS_ORIGINS } });
  io.use((socket, next) => {
    try {
      socket.data.user = verifyToken(socket.handshake.auth.token);
      next();
    } catch {
      next(new Error('UNAUTHORIZED'));
    }
  });
  // Drop the connection when its token expires (clamped to avoid setTimeout 32-bit overflow).
  io.on('connection', (socket) => {
    const remaining = socket.data.user.exp * 1000 - Date.now();
    if (remaining <= 0) {
      socket.disconnect(true);
      return;
    }
    const timer = setTimeout(() => socket.disconnect(true), Math.min(remaining, MAX_TIMEOUT_MS));
    socket.on('disconnect', () => clearTimeout(timer));
  });
  return io;
};

exports.emit = (event, payload) => io?.emit(event, payload);
