import express from 'express';
import { createFolder, getFolders, getFolderById, updateFolder, deleteFolder, restoreFolder, permanentlyDeleteFolder } from '../controllers/folderController';
import { protect } from '../middleware/authMiddleware';

const router = express.Router();

router.route('/')
  .post(protect, createFolder)
  .get(protect, getFolders);

router.route('/:id')
  .get(protect, getFolderById)
  .patch(protect, updateFolder)
  .delete(protect, deleteFolder);

router.patch('/:id/restore', protect, restoreFolder);
router.delete('/:id/permanent', protect, permanentlyDeleteFolder);

export default router;
