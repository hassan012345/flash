/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { redis } from '../lib/redis';

// Lua script for atomic reservation
// ARG[1]: productId, ARG[2]: userId, ARG[3]: quantity, ARG[4]: ttlSeconds
const reserveScript = `
local quantity = tonumber(ARGV[3])
local stockKey = "stock:avail:" .. ARGV[1]
-- Key includes quantity to recover it on expiry event
local reserveKey = "reservation:" .. ARGV[1] .. ":" .. ARGV[2] .. ":" .. ARGV[3]
local ttl = tonumber(ARGV[4])

local currentStock = redis.call("GET", stockKey)
if not currentStock then
    return -1 -- Stock not initialized
end

currentStock = tonumber(currentStock)
if currentStock < quantity then
    return 0 -- Insufficient stock
end

-- Atomic reservation
redis.call("DECRBY", stockKey, quantity)
redis.call("SET", reserveKey, "active", "EX", ttl)

return 1 -- Success
`;

export class RedisService {
  static async initStock(productId: string, quantity: number) {
    await redis.set(`stock:avail:${productId}`, quantity);
  }

  static async reserve(productId: string, userId: string, quantity: number, ttl: number = 600) {
    const result = await redis.eval(reserveScript, 0, productId, userId, quantity, ttl);
    return result as number;
  }

  static async getReservation(productId: string, userId: string) {
    // Search for any reservation key for this user/product
    const keys = await redis.keys(`reservation:${productId}:${userId}:*`);
    if (keys.length > 0) {
      const parts = keys[0].split(':');
      return parseInt(parts[3]);
    }
    return null;
  }

  static async cancelReservation(productId: string, userId: string) {
    const keys = await redis.keys(`reservation:${productId}:${userId}:*`);
    if (keys.length > 0) {
      const key = keys[0];
      const qty = parseInt(key.split(':')[3]);
      await redis.del(key);
      await redis.incrby(`stock:avail:${productId}`, qty);
      return true;
    }
    return false;
  }

  static async getStockStatus(productId: string, totalStock: number) {
    const avail = await redis.get(`stock:avail:${productId}`);
    const available = avail ? parseInt(avail) : 0;
    const reserved = totalStock - available;
    return {
      total: totalStock,
      available,
      reserved
    };
  }

  // Finalize: Remove reservation without returning stock to pool
  static async finalizeReservation(productId: string, userId: string) {
    const keys = await redis.keys(`reservation:${productId}:${userId}:*`);
    if (keys.length > 0) {
      return await redis.del(keys[0]);
    }
  }
}
