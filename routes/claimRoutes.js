import { Router } from 'express';
import * as claims from '../controllers/claimController.js';
import { protect } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { idParam, statusRule } from './validators.js';

const router = Router();

router.get('/mine', protect, claims.getMyClaims);
router.patch('/:id/status', protect, ...idParam, ...statusRule, validate, claims.updateClaimStatus);

export default router;
