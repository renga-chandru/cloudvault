import express from 'express';
import { searchFilesAndFolders } from '../controllers/searchController';
import { protect } from '../middleware/authMiddleware';

const router = express.Router();

router.get('/', protect, searchFilesAndFolders);

export default router;
