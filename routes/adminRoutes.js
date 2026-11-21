import { Router } from 'express';
import * as admin from '../controllers/adminController.js';
import { protect, restrictTo } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import {
  idParam,
  itemQueryRules,
  itemStatusRule,
  statusRule,
  roleRule,
  claimQueryRules
} from './validators.js';

const router = Router();

router.use(protect, restrictTo('admin'));

router.get('/stats', admin.getStats);

router.get('/items', itemQueryRules, validate, admin.listAllItems);
router.patch('/items/:id/status', ...idParam, ...itemStatusRule, validate, admin.updateItemStatus);
router.delete('/items/:id', ...idParam, validate, admin.deleteAnyItem);

router.get('/claims', claimQueryRules, validate, admin.listAllClaims);
router.patch('/claims/:id/status', ...idParam, ...statusRule, validate, admin.overrideClaimStatus);

router.get('/users', admin.listUsers);
router.patch('/users/:id/role', ...idParam, ...roleRule, validate, admin.updateUserRole);
router.delete('/users/:id', ...idParam, validate, admin.deleteUser);

export default router;
