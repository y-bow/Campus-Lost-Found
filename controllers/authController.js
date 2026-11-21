import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import { config } from '../config/env.js';
import { AppError } from '../utils/AppError.js';

function signToken(user) {
  return jwt.sign({ id: user._id, role: user.role }, config.jwtSecret, {
    expiresIn: config.jwtExpiresIn
  });
}

export async function register(req, res, next) {
  try {
    const { name, email, password } = req.body;

    const exists = await User.exists({ email: email.toLowerCase().trim() });
    if (exists) {
      throw new AppError(409, 'An account with that email already exists', 'EMAIL_IN_USE');
    }

    const hashedPassword = await bcrypt.hash(password, 12);
    const user = await User.create({ name, email, password: hashedPassword });
    const token = signToken(user);

    res.status(201).json({
      success: true,
      data: { token, user }
    });
  } catch (error) {
    next(error);
  }
}

export async function login(req, res, next) {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ email: email.toLowerCase().trim() }).select('+password');

    if (!user || !(await bcrypt.compare(password, user.password))) {
      throw new AppError(401, 'Email or password is incorrect', 'INVALID_CREDENTIALS');
    }

    const token = signToken(user);
    const safeUser = await User.findById(user._id).select('-password');

    res.status(200).json({
      success: true,
      data: { token, user: safeUser }
    });
  } catch (error) {
    next(error);
  }
}

export async function getMe(req, res) {
  res.status(200).json({
    success: true,
    data: { user: req.user }
  });
}
