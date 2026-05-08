import pino from 'pino';

const isDev = process.env.NODE_ENV === 'development';

export const logger = pino({
  level: process.env.LOG_LEVEL || (isDev ? 'debug' : 'info'),
  transport: isDev
    ? {
        target: 'pino-pretty',
        options: {
          colorize: true,
          translateTime: 'SYS:standard',
          ignore: 'pid,hostname',
          singleLine: false,
          worker: false,
        },
      }
    : undefined,
  base: {
    service: 'cap-bros',
    env: process.env.NODE_ENV,
  },
  formatters: {
    level: (label) => ({ level: label }),
  },
  timestamp: pino.stdTimeFunctions.isoTime,
});

export function createRequestLogger(requestId: string) {
  return logger.child({ requestId });
}

export function createServiceLogger(service: string) {
  return logger.child({ service });
}

export interface OperationTimer {
  success: <T>(result: T, metadata?: Record<string, unknown>) => T;
  error: (error: Error, metadata?: Record<string, unknown>) => never;
}

export function instrument<T>(
  operation: string,
  metadata?: Record<string, unknown>
): { start: () => OperationTimer } {
  const startTime = process.hrtime.bigint();

  return {
    start: () => ({
      success: (result: T, extraMeta?: Record<string, unknown>) => {
        const duration = Number(process.hrtime.bigint() - startTime) / 1e6;
        logger.info({
          operation,
          duration,
          ...metadata,
          ...extraMeta,
          status: 'success',
        });
        return result;
      },
      error: (error: Error, extraMeta?: Record<string, unknown>) => {
        const duration = Number(process.hrtime.bigint() - startTime) / 1e6;
        logger.error({
          operation,
          duration,
          error: {
            message: error.message,
            name: error.name,
            stack: error.stack,
          },
          ...metadata,
          ...extraMeta,
          status: 'error',
        });
        throw error;
      },
    }),
  };
}

export const log = {
  info: (msg: string, meta?: Record<string, unknown>) => logger.info(meta, msg),
  error: (msg: string, meta?: Record<string, unknown>) => logger.error(meta, msg),
  warn: (msg: string, meta?: Record<string, unknown>) => logger.warn(meta, msg),
  debug: (msg: string, meta?: Record<string, unknown>) => logger.debug(meta, msg),
};
