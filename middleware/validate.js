import { validationResult } from 'express-validator';
import { AppError } from '../utils/AppError.js';

export function validate(req, res, next) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    const details = errors.array();
    const statusCode = details.some((error) => error.location === 'params') ? 400 : 422;
    return next(new AppError(statusCode, 'Please check the fields you entered', 'VALIDATION_ERROR', details));
  }
  next();
}
