import http from 'http';
import { Server as SocketServer } from 'socket.io';
import app from './app';
import { config } from './config';
import { startTelegramBot, stopTelegramBot } from './services/telegramService';
import { startJourneyOverdueScheduler, stopJourneyOverdueScheduler } from './services/journeyService';

const httpServer = http.createServer(app);

// Socket.io
const io = new SocketServer(httpServer, {
  cors: {
    origin: [config.cors.frontendUrl, config.cors.adminUrl],
    credentials: true,
  },
});

// Make io accessible from routes/services
export { io };

io.on('connection', (socket) => {
  console.log(`[Socket] Client connected: ${socket.id}`);

  // User joins their own room for targeted notifications
  socket.on('join:user', (userId: string) => {
    socket.join(`user:${userId}`);
    console.log(`[Socket] User ${userId} joined their room`);
  });

  // Admin joins the admin room for emergency broadcasts
  socket.on('join:admin', () => {
    socket.join('admin');
    console.log(`[Socket] Admin joined admin room`);
  });

  socket.on('disconnect', () => {
    console.log(`[Socket] Client disconnected: ${socket.id}`);
  });
});

const PORT = config.port;

httpServer.listen(PORT, () => {
  console.log(`\n🛡️  SafeSpace 2026 API running on port ${PORT}`);
  console.log(`   Environment: ${config.env}`);
  console.log(`   Health: http://localhost:${PORT}/health\n`);

  startTelegramBot();
  startJourneyOverdueScheduler();

});

// Graceful shutdown
const gracefulShutdown = async () => {
  console.log('[Server] Shutting down gracefully');

  await stopTelegramBot();
  stopJourneyOverdueScheduler();

  httpServer.close(() => {
    process.exit(0);
  });
};

process.on('SIGTERM', gracefulShutdown);
process.on('SIGINT', gracefulShutdown);
