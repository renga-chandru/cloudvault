import { Response } from 'express';
import { AuthRequest } from '../middleware/authMiddleware';
import { File } from '../models/File';
import { Folder } from '../models/Folder';
import { Share } from '../models/Share';

import { User } from '../models/User';

export const getDashboardAnalytics = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user?.userId;
    const user = await User.findById(userId);
    const email = user?.email || '';

    const [
      totalFiles,
      totalFolders,
      favoriteFiles,
      favoriteFolders,
      sharedWithMe,
      sharedByMe
    ] = await Promise.all([
      File.countDocuments({ owner: userId, isTrashed: false }),
      Folder.countDocuments({ owner: userId, isTrashed: false }),
      File.countDocuments({ owner: userId, isFavorite: true, isTrashed: false }),
      Folder.countDocuments({ owner: userId, isFavorite: true, isTrashed: false }),
      Share.countDocuments({ sharedWith: userId }),
      Share.countDocuments({ owner: userId })
    ]);

    res.json({
      files: totalFiles,
      folders: totalFolders,
      favorites: favoriteFiles + favoriteFolders,
      sharedWithMe,
      sharedByMe,
      totalShared: sharedWithMe + sharedByMe
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error retrieving analytics' });
  }
};
