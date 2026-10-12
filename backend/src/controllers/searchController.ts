import { Response } from 'express';
import { AuthRequest } from '../middleware/authMiddleware';
import { File } from '../models/File';
import { Folder } from '../models/Folder';

export const searchFilesAndFolders = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user?.userId;
    const { q } = req.query;

    if (!q || typeof q !== 'string') {
      res.json({ files: [], folders: [] });
      return;
    }

    const cleanQuery = q.trim();
    if (!cleanQuery) {
      res.json({ files: [], folders: [] });
      return;
    }

    const regex = new RegExp(cleanQuery.replace(/[-[\]{}()*+?.,\\^$|#\s]/g, '\\$&'), 'i');

    const [files, folders] = await Promise.all([
      File.find({
        owner: userId,
        isTrashed: false,
        name: { $regex: regex }
      }).sort({ name: 1 }),
      Folder.find({
        owner: userId,
        isTrashed: false,
        name: { $regex: regex }
      }).sort({ name: 1 })
    ]);

    res.json({ files, folders });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
};
