import express from 'express';
import { getStorageSummary } from '../controllers/storageController';
import { protect } from '../middleware/authMiddleware';

const router = express.Router();

router.get('/summary', protect, getStorageSummary);

export default router;
