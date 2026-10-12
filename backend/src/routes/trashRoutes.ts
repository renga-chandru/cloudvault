import express from 'express';
import { getTrash } from '../controllers/trashController';
import { protect } from '../middleware/authMiddleware';

const router = express.Router();

router.get('/', protect, getTrash);

export default router;
