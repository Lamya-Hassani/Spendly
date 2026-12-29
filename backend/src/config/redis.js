const { createClient } = require('redis');

// Call `await redisClient.connect()` once at startup (server.js)
const redisClient = createClient({ url: process.env.REDIS_URL });

redisClient.on('error', (err) => console.error('Redis error:', err.message));

module.exports = redisClient;
