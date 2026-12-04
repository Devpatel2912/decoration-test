import logger from '../utils/logger.js';

const errorHandler = (err, req, res, next) => {
  const status = err.status || 500;
  logger.error(`${req.method} ${req.originalUrl || req.url} -> ${status}: ${err.message}`, {
    stack: err.stack,
  });
  res.status(status).json({
    success: false,
    message: err.message || 'Something went wrong',
  });
};

export default errorHandler;
