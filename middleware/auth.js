import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import { config } from '../config/env.js';
import { AppError } from '../utils/AppError.js';

export async function protect(req, res, next) {
  try {
    const header = req.headers.authorization || '';
    const token = header.startsWith('Bearer ') ? header.slice(7).trim() : '';

    if (!token) {
      throw new AppError(401, 'Please log in to continue', 'UNAUTHORIZED');
    }

    let payload;
    try {
      payload = jwt.verify(token, config.jwtSecret);
    } catch {
      throw new AppError(401, 'Your session has expired. Please log in again', 'INVALID_TOKEN');
    }

    const user = await User.findById(payload.id).select('-password');
    if (!user) {
      throw new AppError(401, 'Your account no longer exists. Please log in again', 'INVALID_TOKEN');
    }

    req.user = user;
    next();
  } catch (error) {
    next(error);
  }
}

export function restrictTo(...roles) {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return next(new AppError(403, 'You do not have permission to do that', 'FORBIDDEN'));
    }
    next();
  };
}
