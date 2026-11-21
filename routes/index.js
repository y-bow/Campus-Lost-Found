import { Router } from 'express';
import authRoutes from './authRoutes.js';
import itemRoutes from './itemRoutes.js';
import claimRoutes from './claimRoutes.js';
import adminRoutes from './adminRoutes.js';

const router = Router();

router.use('/auth', authRoutes);
router.use('/items', itemRoutes);
router.use('/claims', claimRoutes);
router.use('/admin', adminRoutes);

export default router;
