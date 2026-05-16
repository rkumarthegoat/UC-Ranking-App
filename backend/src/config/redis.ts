import Redis from 'ioredis';
import { config } from './index';

export const redis = new Redis({
  host: config.redis.host,
  port: config.redis.port,
  password: config.redis.password,
  retryStrategy: (times) => Math.min(times * 50, 2000),
  maxRetriesPerRequest: 3,
});

redis.on('error', (err) => {
  console.error('[Redis] Connection error:', err.message);
});

redis.on('connect', () => {
  console.log('[Redis] Connected');
});

export const KEYS = {
  matchmakingQueue: (category: string) => `matchmaking:queue:${category}`,
  gameState: (gameId: string) => `game:state:${gameId}`,
  userOnline: (userId: string) => `user:online:${userId}`,
  dailyMatch: (userId: string, date: string) => `daily:match:${userId}:${date}`,
  questionCache: (category: string, difficulty: string) => `questions:${category}:${difficulty}`,
  leaderboard: 'leaderboard:global',
  campusLeaderboard: (campus: string) => `leaderboard:campus:${campus}`,
  majorLeaderboard: (major: string) => `leaderboard:major:${encodeURIComponent(major)}`,
};
