import { config } from '../config/env.js';

export function notFound(req, res, next) {
  res.status(404).json({
    success: false,
    error: { message: `Route ${req.method} ${req.originalUrl} was not found`, code: 'NOT_FOUND' }
  });
}

export function errorHandler(error, req, res, next) {
  let statusCode = error.statusCode || 500;
  let message = error.message || 'Something went wrong';
  let code = error.code || 'SERVER_ERROR';
  let details = error.details;

  if (error.name === 'ValidationError') {
    statusCode = 422;
    code = 'VALIDATION_ERROR';
    message = 'Please check the fields you entered';
    details = Object.values(error.errors).map((item) => ({
      field: item.path,
      message: item.message
    }));
  } else if (error.name === 'CastError') {
    statusCode = 400;
    code = 'INVALID_ID';
    message = `Invalid value for ${error.path}`;
  } else if (error.code === 11000) {
    statusCode = 409;
    code = 'DUPLICATE_VALUE';
    message = 'That value is already in use';
  } else if (error.name === 'JsonWebTokenError' || error.name === 'TokenExpiredError') {
    statusCode = 401;
    code = 'INVALID_TOKEN';
    message = 'Your session is invalid. Please log in again';
  } else if (error instanceof SyntaxError && 'body' in error) {
    statusCode = 400;
    code = 'INVALID_JSON';
    message = 'Request body must be valid JSON';
  }

  if (statusCode >= 500 && !error.isOperational) {
    if (config.nodeEnv === 'development') {
      console.error(error);
    }
    message = 'Something went wrong. Please try again later';
    code = 'SERVER_ERROR';
  }

  const body = { success: false, error: { message, code } };
  if (details) body.error.details = details;

  res.status(statusCode).json(body);
}
