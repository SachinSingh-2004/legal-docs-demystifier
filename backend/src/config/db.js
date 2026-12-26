const mongoose = require('mongoose');

const READY_STATES = {
  0: 'disconnected',
  1: 'connected',
  2: 'connecting',
  3: 'disconnecting'
};

let connectionPromise = null;
let retryTimer = null;
let retryAttempt = 0;
let listenersRegistered = false;
let lastError = null;

const MAX_RETRY_DELAY_MS = 30000;
const BASE_RETRY_DELAY_MS = 2000;

const sanitizeDbError = (err) => {
  const msg = (err && err.message) || '';
  if (/bad auth|authentication failed/i.test(msg)) {
    return 'Authentication failed — check MONGODB_URI username/password';
  }
  if (/ENOTFOUND|querySrv/i.test(msg)) {
    return 'DNS lookup failed — check MONGODB_URI hostname';
  }
  if (/Could not connect to any servers|Server selection timed out|whitelist/i.test(msg)) {
    return 'Cannot reach MongoDB Atlas — check Network Access (0.0.0.0/0) and cluster status';
  }
  if (/MONGODB_URI/i.test(msg)) {
    return 'MONGODB_URI environment variable is not set';
  }
  return (err && err.name) || 'Connection error';
};

const getDBStatus = () => {
  const readyState = mongoose.connection.readyState;
  return {
    connected: readyState === 1,
    readyState,
    state: READY_STATES[readyState] || 'unknown',
    ...(readyState !== 1 && lastError ? { lastError } : {})
  };
};

const clearRetryTimer = () => {
  if (retryTimer) {
    clearTimeout(retryTimer);
    retryTimer = null;
  }
};

const scheduleReconnect = () => {
  if (retryTimer || mongoose.connection.readyState === 1) {
    return;
  }

  const delay = Math.min(
    BASE_RETRY_DELAY_MS * Math.pow(2, retryAttempt),
    MAX_RETRY_DELAY_MS
  );
  retryAttempt += 1;

  console.log(`🔄 Retrying MongoDB connection in ${Math.round(delay / 1000)}s (attempt ${retryAttempt})...`);
  retryTimer = setTimeout(() => {
    retryTimer = null;
    connectDB();
  }, delay);

  // Do not prevent process/test exit if waiting on a retry timer
  if (typeof retryTimer.unref === 'function') {
    retryTimer.unref();
  }
};

const registerConnectionListeners = () => {
  if (listenersRegistered) return;
  listenersRegistered = true;

  mongoose.connection.on('connected', () => {
    retryAttempt = 0;
    lastError = null;
    clearRetryTimer();
    console.log(`💚 MongoDB Connected: ${mongoose.connection.host}/${mongoose.connection.name}`);
  });

  mongoose.connection.on('reconnected', () => {
    retryAttempt = 0;
    lastError = null;
    clearRetryTimer();
    console.log('💚 MongoDB Reconnected');
  });

  mongoose.connection.on('disconnected', () => {
    console.warn('⚠️ MongoDB disconnected. Scheduling reconnection...');
    scheduleReconnect();
  });

  mongoose.connection.on('error', (err) => {
    console.error(`MongoDB runtime error: ${err.message}`);
  });
};

const connectDB = async () => {
  registerConnectionListeners();

  // Already connected
  if (mongoose.connection.readyState === 1) {
    return mongoose.connection;
  }

  // Reuse in-flight connection attempt across concurrent requests
  if (connectionPromise) {
    return connectionPromise;
  }

  const isProduction = process.env.NODE_ENV === 'production';
  const connUri = process.env.MONGODB_URI || (isProduction ? null : 'mongodb://127.0.0.1:27017/legal-docs-demystifier');

  if (!connUri) {
    lastError = 'MONGODB_URI environment variable is not set';
    console.error('❌ MONGODB_URI environment variable is not set in production.');
    return null;
  }

  // Give cold-starting Atlas/network slightly more headroom than the default 10s buffer
  mongoose.set('bufferTimeoutMS', 20000);

  clearRetryTimer();

  connectionPromise = mongoose
    .connect(connUri, {
      serverSelectionTimeoutMS: 15000,
      connectTimeoutMS: 15000,
      socketTimeoutMS: 45000,
      heartbeatFrequencyMS: 10000,
      maxPoolSize: 10,
      minPoolSize: 1
    })
    .then((conn) => {
      retryAttempt = 0;
      lastError = null;
      return conn;
    })
    .catch((err) => {
      lastError = sanitizeDbError(err);
      console.error(`MongoDB connection error: ${err.message}`);
      scheduleReconnect();
      return null;
    })
    .finally(() => {
      connectionPromise = null;
    });

  return connectionPromise;
};

const ensureDBConnection = async (req, res, next) => {
  if (mongoose.connection.readyState === 1) {
    return next();
  }

  await connectDB();

  if (mongoose.connection.readyState === 1) {
    return next();
  }

  return res.status(503).json({
    error: 'Database is waking up or temporarily unavailable. Please wait a few seconds and try again.',
    code: 'DB_UNAVAILABLE'
  });
};

connectDB.ensureDBConnection = ensureDBConnection;
connectDB.getDBStatus = getDBStatus;
connectDB.connectDB = connectDB;

module.exports = connectDB;
