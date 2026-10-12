import { Response } from 'express';
import { AuthRequest } from '../middleware/authMiddleware';
import { File } from '../models/File';
import { Folder } from '../models/Folder';

export const getTrash = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user?.userId;

    const [files, folders] = await Promise.all([
      File.find({ owner: userId, isTrashed: true }).sort({ deletedAt: -1 }),
      Folder.find({ owner: userId, isTrashed: true }).sort({ deletedAt: -1 })
    ]);

    res.json({ files, folders });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
};
