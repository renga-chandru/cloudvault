import { Response } from 'express';
import { AuthRequest } from '../middleware/authMiddleware';
import { File } from '../models/File';

export const getStorageSummary = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user?.userId;

    const files = await File.find({ owner: userId, isTrashed: false });
    
    let totalBytes = 0;
    let documents = 0;
    let images = 0;
    let videos = 0;
    let other = 0;

    files.forEach(file => {
      totalBytes += file.size;
      const mime = file.mimeType.toLowerCase();
      if (mime.includes('image')) {
        images += file.size;
      } else if (mime.includes('video')) {
        videos += file.size;
      } else if (mime.includes('pdf') || mime.includes('document') || mime.includes('text')) {
        documents += file.size;
      } else {
        other += file.size;
      }
    });

    res.json({
      totalBytes,
      breakdown: {
        documents,
        images,
        videos,
        other
      }
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
};
