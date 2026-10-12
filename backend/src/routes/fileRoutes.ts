import express from 'express';
import { getFiles, getFileById, updateFile, deleteFile, uploadFile, downloadFile, permanentlyDeleteFile, getRecentFiles, restoreFile } from '../controllers/fileController';
import { protect } from '../middleware/authMiddleware';
import { uploadMiddleware } from '../middleware/uploadMiddleware';

const router = express.Router();

router.route('/')
  .get(protect, getFiles);

router.get('/recent', protect, getRecentFiles);

router.post('/upload', protect, uploadMiddleware.single('file'), uploadFile);

router.get('/:id/download', protect, downloadFile);

router.route('/:id')
  .get(protect, getFileById)
  .patch(protect, updateFile)
  .delete(protect, deleteFile);

router.patch('/:id/restore', protect, restoreFile);
router.delete('/:id/permanent', protect, permanentlyDeleteFile);

export default router;
