import fs from 'fs';
import path from 'path';

const LEVELS = {
  debug: 0,
  info: 1,
  warn: 2,
  error: 3,
  silent: 4,
};

const COLORS = {
  reset: '\x1b[0m',
  gray: '\x1b[90m',
  cyan: '\x1b[36m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  red: '\x1b[31m',
};

const LOG_DIR = path.resolve('logs');
const APP_LOG_PATH = path.join(LOG_DIR, 'app.log');
const ERROR_LOG_PATH = path.join(LOG_DIR, 'error.log');

const getMinLevel = () => {
  if (process.env.NODE_ENV === 'test') {
    return LEVELS[process.env.LOG_LEVEL?.toLowerCase()] ?? LEVELS.error;
  }
  return LEVELS[process.env.LOG_LEVEL?.toLowerCase()] ?? LEVELS.info;
};

const shouldWriteToFile = () => {
  if (process.env.NODE_ENV === 'test') return false;
  return process.env.LOG_TO_FILE !== 'false';
};

let logDirReady = false;
const ensureLogDir = () => {
  if (logDirReady) return;
  if (!fs.existsSync(LOG_DIR)) {
    fs.mkdirSync(LOG_DIR, { recursive: true });
  }
  logDirReady = true;
};

const formatMeta = (meta) => {
  if (meta === undefined || meta === null) return '';
  if (meta instanceof Error) {
    return meta.stack || meta.message;
  }
  if (typeof meta === 'object') {
    try {
      return Object.keys(meta).length > 0 ? JSON.stringify(meta) : '';
    } catch {
      return String(meta);
    }
  }
  return String(meta);
};

const writeToFile = (level, line) => {
  if (!shouldWriteToFile()) return;
  try {
    ensureLogDir();
    fs.appendFileSync(APP_LOG_PATH, `${line}\n`, 'utf8');
    if (level === 'error') {
      fs.appendFileSync(ERROR_LOG_PATH, `${line}\n`, 'utf8');
    }
  } catch {
    // Avoid crashing app if log file write fails
  }
};

const log = (level, message, meta) => {
  if ((LEVELS[level] ?? LEVELS.info) < getMinLevel()) return;

  const timestamp = new Date().toISOString();
  const metaStr = formatMeta(meta);
  const plainLine = metaStr
    ? `[${timestamp}] [${level.toUpperCase()}] ${message} ${metaStr}`
    : `[${timestamp}] [${level.toUpperCase()}] ${message}`;

  const color =
    level === 'error'
      ? COLORS.red
      : level === 'warn'
        ? COLORS.yellow
        : level === 'debug'
          ? COLORS.cyan
          : COLORS.green;

  const coloredLine = `${COLORS.gray}[${timestamp}]${COLORS.reset} ${color}[${level.toUpperCase()}]${COLORS.reset} ${message}${metaStr ? ` ${COLORS.gray}${metaStr}${COLORS.reset}` : ''}`;

  if (level === 'error') {
    console.error(coloredLine);
  } else if (level === 'warn') {
    console.warn(coloredLine);
  } else {
    console.log(coloredLine);
  }

  writeToFile(level, plainLine);
};

export const logger = {
  debug: (message, meta) => log('debug', message, meta),
  info: (message, meta) => log('info', message, meta),
  warn: (message, meta) => log('warn', message, meta),
  error: (message, meta) => log('error', message, meta),
  http: (req, res, durationMs) => {
    const status = res.statusCode;
    const level = status >= 500 ? 'error' : status >= 400 ? 'warn' : 'info';
    const userId = req.user?.id ? ` user=${req.user.id}` : '';
    log(
      level,
      `${req.method} ${req.originalUrl || req.url} ${status} ${durationMs}ms${userId}`
    );
  },
};

export default logger;
