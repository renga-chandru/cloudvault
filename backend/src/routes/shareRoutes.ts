import express from 'express';
import { protect } from '../middleware/authMiddleware';
import { createShare, getSharesForResource, updateShare, deleteShare, getSharedWithMe } from '../controllers/shareController';

const router = express.Router();

router.post('/', protect, createShare);
router.get('/shared-with-me', protect, getSharedWithMe);
router.get('/resource/:resourceType/:resourceId', protect, getSharesForResource);
router.patch('/:shareId', protect, updateShare);
router.delete('/:shareId', protect, deleteShare);

export default router;
