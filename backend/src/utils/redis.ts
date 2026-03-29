import IORedis from "ioredis";

const REDIS_HOST = process.env.REDIS_HOST || "localhost";
const REDIS_PORT = parseInt(process.env.REDIS_PORT || "6379", 10);

export function createRedisConnection() {
  return new IORedis(REDIS_PORT, REDIS_HOST, {
    maxRetriesPerRequest: null,
    enableReadyCheck: false,
  });
}

// Singleton for general use (caching, etc.)
let _redis: IORedis | null = null;
export function getRedis() {
  if (!_redis) _redis = createRedisConnection();
  return _redis;
}
