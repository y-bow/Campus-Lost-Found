import { Router } from 'express';
import * as items from '../controllers/itemController.js';
import * as claims from '../controllers/claimController.js';
import * as duplicates from '../controllers/duplicateController.js';
import { protect } from '../middleware/auth.js';
import { uploadImage } from '../middleware/upload.js';
import { validate } from '../middleware/validate.js';
import {
  idParam,
  itemQueryRules,
  itemRules,
  claimMessageRule,
  duplicateQueryRules
} from './validators.js';

const router = Router();

router.get('/', itemQueryRules, validate, items.listItems);
router.get('/duplicates/check', duplicateQueryRules, validate, duplicates.checkDuplicates);
router.get('/mine', protect, itemQueryRules, validate, items.listMyItems);

router.post('/', protect, uploadImage, ...itemRules(), validate, items.createItem);

router.get('/:id', idParam, validate, items.getItem);
router.patch('/:id', protect, uploadImage, ...idParam, ...itemRules(true), validate, items.updateItem);
router.delete('/:id', protect, ...idParam, validate, items.deleteItem);

router.get('/:id/claims', protect, ...idParam, validate, claims.getClaimsForItem);
router.post('/:id/claims', protect, ...idParam, ...claimMessageRule, validate, claims.createClaim);

export default router;
