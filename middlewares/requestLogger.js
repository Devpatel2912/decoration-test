import logger from '../utils/logger.js';

/**
 * Logs every HTTP request with method, URL, status code, and response time.
 */
export const requestLogger = (req, res, next) => {
  const start = process.hrtime.bigint();

  res.on('finish', () => {
    const elapsedMs = Number(process.hrtime.bigint() - start) / 1e6;
    logger.http(req, res, elapsedMs.toFixed(1));
  });

  next();
};

export default requestLogger;
