import { Redis } from 'ioredis';
import RedisMock from 'ioredis-mock';

const redisUrl = process.env.REDIS_URL;

function createRedisInstance() {
  if (redisUrl) {
    console.log('🔌 Using real Redis connection');
    return new Redis(redisUrl, {
      maxRetriesPerRequest: null
    });
  } else {
    console.log('💾 Using in-memory Redis mock');
    return new RedisMock();
  }
}

export const redis = createRedisInstance();
export const redisSub = redisUrl ? new Redis(redisUrl, { maxRetriesPerRequest: null }) : (redis as any);

export default redis;
