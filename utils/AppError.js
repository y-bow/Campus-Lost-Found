export class AppError extends Error {
  constructor(statusCode, message, code = 'BAD_REQUEST', details) {
    super(message);
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
    this.isOperational = true;
  }
}
