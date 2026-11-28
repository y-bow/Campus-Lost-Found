import { Router } from 'express';
import { body } from 'express-validator';
import rateLimit from 'express-rate-limit';
import * as auth from '../controllers/authController.js';
import { protect } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { CAMPUS_EMAIL_MESSAGE, CAMPUS_EMAIL_PATTERN } from '../utils/campusEmail.js';

const router = Router();

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: {
    success: false,
    error: { message: 'Too many attempts. Please try again in 15 minutes', code: 'RATE_LIMITED' }
  }
});

const nameRule = () => body('name')
  .isString().withMessage('Name must be text')
  .trim()
  .isLength({ min: 2, max: 60 }).withMessage('Name must be 2 to 60 characters')
  .escape();

const registerRules = [
  nameRule(),
  body('email')
    .isString().withMessage('Email must be text')
    .trim()
    .isEmail().withMessage('Enter a valid email address')
    .isLength({ max: 120 })
    .normalizeEmail()
    .matches(CAMPUS_EMAIL_PATTERN).withMessage(CAMPUS_EMAIL_MESSAGE),
  body('password')
    .isString().withMessage('Password must be text')
    .isLength({ min: 8, max: 128 }).withMessage('Password must be 8 to 128 characters')
];

const loginRules = [
  body('email')
    .isString().withMessage('Email must be text')
    .trim()
    .isEmail().withMessage('Enter a valid email address')
    .normalizeEmail()
    .matches(CAMPUS_EMAIL_PATTERN).withMessage(CAMPUS_EMAIL_MESSAGE),
  body('password').isString().notEmpty().withMessage('Password is required')
];

router.post('/register', authLimiter, registerRules, validate, auth.register);
router.post('/login', authLimiter, loginRules, validate, auth.login);
router.get('/me', protect, auth.getMe);
router.patch('/me', protect, nameRule(), validate, auth.updateMe);

export default router;
