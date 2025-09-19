import pino from 'pino';

// Determine log level from environment
const logLevel = process.env.LOG_LEVEL || 'info';

// Development logging configuration
const developmentConfig = {
  level: logLevel,
  transport: {
    target: 'pino-pretty',
    options: {
      colorize: true,
      ignore: 'pid,hostname',
      translateTime: 'yyyy-mm-dd HH:MM:ss',
      messageFormat: '{levelLabel} - {msg}',
    },
  },
};

// Production logging configuration
const productionConfig = {
  level: logLevel,
  formatters: {
    level: (label: string) => {
      return { level: label };
    },
  },
  timestamp: pino.stdTimeFunctions.isoTime,
  redact: {
    paths: [
      'req.headers.authorization',
      'req.headers.cookie',
      'req.body.password',
      'req.body.passwordHash',
      'res.headers["set-cookie"]',
      'password',
      'passwordHash',
      'token',
      'accessToken',
      'refreshToken',
    ],
    censor: '[REDACTED]',
  },
};

// Create logger instance
export const logger = pino(
  process.env.NODE_ENV === 'production' ? productionConfig : developmentConfig
);

// Structured logging helpers
export const logHelpers = {
  /**
   * Log API request
   */
  apiRequest: (method: string, path: string, userId?: string) => {
    logger.info({
      type: 'api_request',
      method,
      path,
      userId,
    }, `${method} ${path}`);
  },

  /**
   * Log API response
   */
  apiResponse: (method: string, path: string, statusCode: number, duration: number) => {
    logger.info({
      type: 'api_response',
      method,
      path,
      statusCode,
      duration,
    }, `${method} ${path} - ${statusCode} (${duration}ms)`);
  },

  /**
   * Log authentication events
   */
  auth: (event: 'login' | 'logout' | 'login_failed', email: string, details?: any) => {
    logger.info({
      type: 'auth',
      event,
      email,
      ...details,
    }, `Auth event: ${event} for ${email}`);
  },

  /**
   * Log database operations
   */
  database: (operation: string, table: string, recordId?: string, duration?: number) => {
    logger.debug({
      type: 'database',
      operation,
      table,
      recordId,
      duration,
    }, `DB ${operation} on ${table}${recordId ? ` (${recordId})` : ''}${duration ? ` - ${duration}ms` : ''}`);
  },

  /**
   * Log file operations
   */
  file: (operation: 'upload' | 'delete' | 'read', filename: string, size?: number) => {
    logger.info({
      type: 'file',
      operation,
      filename,
      size,
    }, `File ${operation}: ${filename}${size ? ` (${size} bytes)` : ''}`);
  },

  /**
   * Log business events
   */
  business: (event: string, data: any) => {
    logger.info({
      type: 'business',
      event,
      ...data,
    }, `Business event: ${event}`);
  },

  /**
   * Log security events
   */
  security: (event: string, details: any) => {
    logger.warn({
      type: 'security',
      event,
      ...details,
    }, `Security event: ${event}`);
  },

  /**
   * Log performance metrics
   */
  performance: (metric: string, value: number, unit: string = 'ms') => {
    logger.info({
      type: 'performance',
      metric,
      value,
      unit,
    }, `Performance: ${metric} = ${value}${unit}`);
  },

  /**
   * Log errors with context
   */
  error: (error: Error, context?: any) => {
    logger.error({
      type: 'error',
      error: {
        name: error.name,
        message: error.message,
        stack: error.stack,
      },
      ...context,
    }, `Error: ${error.message}`);
  },
};

// Middleware logger for Next.js API routes
export const createApiLogger = (req: any, res: any) => {
  const start = Date.now();
  const method = req.method;
  const path = req.url;
  const userId = req.user?.id;

  // Log request
  logHelpers.apiRequest(method, path, userId);

  // Override res.end to log response
  const originalEnd = res.end;
  res.end = function(...args: any[]) {
    const duration = Date.now() - start;
    logHelpers.apiResponse(method, path, res.statusCode, duration);
    originalEnd.apply(res, args);
  };

  return { logger, logHelpers };
};

// Context logger that adds request context
export const withContext = (context: any) => {
  return logger.child(context);
};

// Export default logger
export default logger;