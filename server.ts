
import express from 'express';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import dotenv from 'dotenv';
import mongoose from 'mongoose';
import { redis, redisSub } from './src/lib/redis';

import { FlashSaleController } from './src/controllers/FlashSaleController';
import { body } from 'express-validator';
import run from './src/config/db';
import productRoutes from './src/routes/productRoutes';


dotenv.config();

const __dirname = path.resolve();
const PORT = 3000;
const isProd = process.env.NODE_ENV === 'production';

async function startServer() {
  const app = express();
  app.use(express.json());

  // Database Connections
  run()
  // Redis Setup
  
  // Enable keyspace notifications (best effort)
  if (process.env.REDIS_URL) {
    redis.config('SET', 'notify-keyspace-events', 'Ex').catch(() => {
      console.warn('⚠️ Could not set notify-keyspace-events. Auto-release of stock might be limited if the Redis server is restricted.');
    });
    redisSub.subscribe('__keyevent@0__:expired').catch(err => {
      console.error('❌ Failed to subscribe to Redis expired events:', err);
    });
  }

  // Listen for expirations to return stock to pool
  redisSub.on('message', async (channel, message) => {
    if (message.startsWith('reservation:')) {
      const parts = message.split(':');
      const productId = parts[1];
      const quantity = parseInt(parts[3]);
      if (productId && !isNaN(quantity)) {
        await redis.incrby(`stock:avail:${productId}`, quantity);
        console.log(`♻️ Auto-returned ${quantity} units for product ${productId} due to reservation timeout.`);
      }
    }
  });

  // Health check
  app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', redis: redis.status, mongo: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected' });
  });

 app.use('/api/products', productRoutes);

  // Vite Integration
  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(path.join(__dirname, 'dist')));
    app.get('*', (req, res) => {
      res.sendFile(path.join(__dirname, 'dist', 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`🚀 Server running on http://localhost:${PORT}`);
  });
}

startServer();
