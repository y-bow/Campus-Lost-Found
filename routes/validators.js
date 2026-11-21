import { body, param, query } from 'express-validator';
import { CATEGORIES } from '../models/Item.js';

export const idParam = [param('id').isMongoId().withMessage('Invalid id')];

export function itemRules(partial = false) {
  const maybe = (chain) => (partial ? chain.optional() : chain);

  return [
    maybe(body('title'))
      .isString().withMessage('Title must be text')
      .trim()
      .isLength({ min: 3, max: 120 }).withMessage('Title must be 3 to 120 characters')
      .escape(),
    maybe(body('category'))
      .isString().withMessage('Category must be text')
      .isIn(CATEGORIES).withMessage('Choose a valid category'),
    maybe(body('description'))
      .isString().withMessage('Description must be text')
      .trim()
      .isLength({ min: 10, max: 2000 }).withMessage('Description must be 10 to 2000 characters')
      .escape(),
    maybe(body('location'))
      .isString().withMessage('Location must be text')
      .trim()
      .isLength({ min: 2, max: 120 }).withMessage('Location must be 2 to 120 characters')
      .escape(),
    maybe(body('date'))
      .isISO8601({ strict: true }).withMessage('Date must be a valid date'),
    maybe(body('type'))
      .isIn(['lost', 'found']).withMessage('Type must be lost or found')
  ];
}

export const claimMessageRule = [
  body('message')
    .isString().withMessage('Message must be text')
    .trim()
    .isLength({ min: 10, max: 1000 }).withMessage('Message must be 10 to 1000 characters')
    .escape()
];

export const statusRule = [
  body('status').isIn(['pending', 'approved', 'rejected']).withMessage('Invalid claim status')
];

export const itemStatusRule = [
  body('status').isIn(['open', 'resolved']).withMessage('Invalid item status')
];

export const roleRule = [
  body('role').isIn(['user', 'admin']).withMessage('Role must be user or admin')
];

export const itemQueryRules = [
  query('q').optional().isString().trim().isLength({ max: 120 }).escape(),
  query('category').optional().isIn(CATEGORIES).withMessage('Invalid category'),
  query('location').optional().isString().trim().isLength({ max: 120 }).escape(),
  query('type').optional().isIn(['lost', 'found']).withMessage('Invalid type'),
  query('status').optional().isIn(['open', 'resolved']).withMessage('Invalid status'),
  query('sort')
    .optional()
    .isIn(['newest', 'oldest', 'date_desc', 'date_asc'])
    .withMessage('Invalid sort option'),
  query('page').optional().isInt({ min: 1 }).withMessage('Page must be a positive number').toInt(),
  query('limit').optional().isInt({ min: 1, max: 50 }).withMessage('Limit must be 1 to 50').toInt()
];

export const duplicateQueryRules = [
  query('title').optional().isString().trim().isLength({ max: 120 }).escape(),
  query('description').optional().isString().trim().isLength({ max: 2000 }).escape(),
  query('location').optional().isString().trim().isLength({ max: 120 }).escape(),
  query('category').optional().isIn(CATEGORIES).withMessage('Invalid category'),
  query('date').optional().isISO8601().withMessage('Invalid date'),
  query('exclude').optional().isMongoId().withMessage('Invalid id')
];

export const claimQueryRules = [
  query('status').optional().isIn(['pending', 'approved', 'rejected']).withMessage('Invalid status'),
  query('item').optional().isMongoId().withMessage('Invalid item id'),
  query('claimant').optional().isMongoId().withMessage('Invalid claimant id'),
  query('page').optional().isInt({ min: 1 }).withMessage('Page must be a positive number').toInt(),
  query('limit').optional().isInt({ min: 1, max: 50 }).withMessage('Limit must be 1 to 50').toInt()
];
