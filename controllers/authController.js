import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import { config } from '../config/env.js';
import { AppError } from '../utils/AppError.js';
import { CAMPUS_EMAIL_MESSAGE, isCampusEmail } from '../utils/campusEmail.js';

function campusEmailOrThrow(value) {
  if (!isCampusEmail(value)) {
    throw new AppError(400, CAMPUS_EMAIL_MESSAGE, 'CAMPUS_EMAIL_REQUIRED');
  }
  return value.toLowerCase().trim();
}

function signToken(user) {
  return jwt.sign({ id: user._id, role: user.role }, config.jwtSecret, {
    expiresIn: config.jwtExpiresIn
  });
}

export async function register(req, res, next) {
  try {
    const { name, password } = req.body;
    const email = campusEmailOrThrow(req.body.email);

    const exists = await User.exists({ email });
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
    const { password } = req.body;
    const email = campusEmailOrThrow(req.body.email);
    const user = await User.findOne({ email }).select('+password');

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

export async function updateMe(req, res, next) {
  try {
    const user = await User.findById(req.user._id);
    if (!user) {
      throw new AppError(404, 'Account not found', 'NOT_FOUND');
    }

    user.name = req.body.name.trim();
    await user.save();

    res.status(200).json({
      success: true,
      data: { user }
    });
  } catch (error) {
    next(error);
  }
}
