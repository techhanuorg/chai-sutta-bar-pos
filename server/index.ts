import express from 'express';
import compression from 'compression';
import helmet from 'helmet';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import path from 'path';
import { fileURLToPath } from 'url';
import { config } from './config.js';
import { apiRouter } from './routes/api.js';
import { whatsappService } from './services/whatsapp.js';
import { startNightlyScheduler } from './services/scheduler.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.set('trust proxy', 1);

app.use(
  helmet({
    contentSecurityPolicy: false,
  })
);
app.use(compression());
app.use(
  cors({
    origin: true,
    credentials: true,
  })
);
app.use(express.json({ limit: '2mb' }));
app.use(cookieParser());

// Health check
app.get('/health', (_req, res) => {
  res.json({
    status: 'ok',
    service: config.restaurantName,
    demoMode: config.demoMode,
    timestamp: new Date().toISOString(),
  });
});

// API routes
app.use('/api', apiRouter);

// Serve built frontend in production
const publicDir = path.resolve(__dirname, '../public');
app.use(express.static(publicDir));
app.get('*', (req, res, next) => {
  if (req.path.startsWith('/api') || req.path === '/health') {
    next();
    return;
  }
  res.sendFile(path.join(publicDir, 'index.html'), (err) => {
    if (err) {
      res.status(404).send('Frontend build not found. Run npm run build first.');
    }
  });
});

// Global error handler
app.use((err: unknown, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  void whatsappService.sendDeveloperAlert(err);
  res.status(500).json({ error: 'An unexpected error occurred. Please try again.' });
});

const server = app.listen(config.port, async () => {
  console.log(`[CSB] Server running on port ${config.port} (DEMO_MODE=${config.demoMode})`);
  await whatsappService.initialize();
});

const stopScheduler = startNightlyScheduler();

function gracefulShutdown(signal: string) {
  console.log(`[CSB] Received ${signal}. Shutting down gracefully...`);
  stopScheduler();
  server.close(() => {
    process.exit(0);
  });
  setTimeout(() => process.exit(1), 10_000).unref();
}

process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
process.on('SIGINT', () => gracefulShutdown('SIGINT'));

process.on('uncaughtException', (err) => {
  void whatsappService.sendDeveloperAlert(err);
});

process.on('unhandledRejection', (reason) => {
  void whatsappService.sendDeveloperAlert(reason);
});
