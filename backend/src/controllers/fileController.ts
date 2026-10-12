import { Response } from 'express';
import { AuthRequest } from '../middleware/authMiddleware';
import { File } from '../models/File';
import { Folder } from '../models/Folder';
import { Activity } from '../models/Activity';
import { storageService } from '../services/storage/LocalStorageService';
import { getEffectivePermission } from '../utils/shareAuthorization';

export const getFiles = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user?.userId;
    const { folder, isFavorite, trashed, isTrashed } = req.query;

    const shouldShowTrash = trashed === 'true' || isTrashed === 'true';
    const query: any = { owner: userId, isTrashed: shouldShowTrash };
    
    if (shouldShowTrash) {
      delete query.folder;
    } else if (folder && folder !== 'null') {
      const perm = await getEffectivePermission(userId as string, folder as string, 'folder');
      if (perm === 'none') {
        res.status(403).json({ message: 'Access denied' });
        return;
      }
      query.folder = folder;
      delete query.owner; // If we have access to the folder, we can see all its files
    } else {
      query.folder = null;
    }

    if (isFavorite === 'true') {
      query.isFavorite = true;
      delete query.folder; // if viewing favorites, probably don't restrict by folder unless required
    }

    const files = await File.find(query).sort({ createdAt: -1 });
    res.json(files);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
};

export const getRecentFiles = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user?.userId;
    const recentActivities = await Activity.find({
      user: userId,
      file: { $exists: true, $ne: null }
    })
      .sort({ createdAt: -1 })
      .limit(50);
      
    const fileIds = [...new Set(recentActivities.map(a => a.file?.toString()).filter(Boolean))];
    
    // Fetch files but ensure they are not trashed
    const files = await File.find({
      _id: { $in: fileIds } as any,
      owner: userId,
      isTrashed: false
    });
    
    // Sort files based on the order of fileIds (most recent activity first)
    const sortedFiles = fileIds
      .map(id => files.find(f => (f as any)._id.toString() === id))
      .filter(Boolean);
      
    res.json(sortedFiles);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
};

export const getFileById = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user?.userId;
    const perm = await getEffectivePermission(userId as string, req.params.id as string, 'file');
    if (perm === 'none') {
      res.status(403).json({ message: 'Access denied' });
      return;
    }
    const file = await File.findOne({ _id: req.params.id, isTrashed: false });
    
    if (!file) {
      res.status(404).json({ message: 'File not found' });
      return;
    }
    
    res.json(file);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
};

export const updateFile = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user?.userId;
    const { name, isFavorite } = req.body;

    const perm = await getEffectivePermission(userId as string, req.params.id as string, 'file');
    if (perm === 'none') {
      res.status(403).json({ message: 'Access denied' });
      return;
    }
    if (name && perm !== 'owner' && perm !== 'editor') {
      res.status(403).json({ message: 'Only owner or editor can rename' });
      return;
    }
    if (isFavorite !== undefined && perm !== 'owner') {
      res.status(403).json({ message: 'Only owner can modify favorites' });
      return;
    }

    const file = await File.findOne({ _id: req.params.id, isTrashed: false });
    if (!file) {
      res.status(404).json({ message: 'File not found' });
      return;
    }

    let actType = '';

    if (name) {
      file.name = name;
      actType = 'file_renamed';
    }

    if (isFavorite !== undefined) {
      file.isFavorite = isFavorite;
      actType = isFavorite ? 'file_favorited' : 'file_unfavorited';
    }

    await file.save();

    if (actType) {
      await Activity.create({
        user: userId,
        type: actType,
        file: file._id,
        metadata: { name: file.name }
      });
    }

    res.json(file);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
};

export const deleteFile = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user?.userId;
    
    const perm = await getEffectivePermission(userId as string, req.params.id as string, 'file');
    if (perm !== 'owner') {
      res.status(403).json({ message: 'Only owner can move file to trash' });
      return;
    }

    const file = await File.findOne({ _id: req.params.id, isTrashed: false });
    if (!file) {
      res.status(404).json({ message: 'File not found' });
      return;
    }

    file.isTrashed = true;
    file.deletedAt = new Date();
    await file.save();

    await Activity.create({
      user: userId,
      type: 'file_trashed',
      file: file._id,
      metadata: { name: file.name }
    });

    res.json({ message: 'File moved to trash' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
};

export const restoreFile = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user?.userId;
    const perm = await getEffectivePermission(userId as string, req.params.id as string, 'file', true);
    if (perm !== 'owner') {
      res.status(403).json({ message: 'Only owner can restore file' });
      return;
    }

    const file = await File.findOne({ _id: req.params.id, isTrashed: true });
    if (!file) {
      res.status(404).json({ message: 'File not found in trash' });
      return;
    }

    file.isTrashed = false;
    file.deletedAt = undefined;
    await file.save();

    await Activity.create({
      user: userId,
      type: 'file_restored',
      file: file._id,
      metadata: { name: file.name }
    });

    res.json({ message: 'File restored successfully', file });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
};

export const uploadFile = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user?.userId;
    if (!userId) {
      res.status(401).json({ message: 'Unauthorized' });
      return;
    }

    const { folder } = req.body;
    const file = req.file;

    if (!file) {
      res.status(400).json({ message: 'No file uploaded' });
      return;
    }

    let fileOwner = userId;

    if (folder && folder !== 'null') {
      const perm = await getEffectivePermission(userId as string, folder as string, 'folder');
      if (perm !== 'owner' && perm !== 'editor') {
        res.status(403).json({ message: 'Access denied. You do not have permission to upload to this folder.' });
        return;
      }
      const folderDoc = await Folder.findById(folder);
      if (!folderDoc) {
        res.status(404).json({ message: 'Destination folder not found' });
        return;
      }
      fileOwner = folderDoc.owner.toString();
    }

    // Upload to local storage
    let storagePath: string;
    let size: number;
    try {
      const uploadResult = await storageService.uploadFile({
        userId,
        originalName: file.originalname,
        mimeType: file.mimetype,
        buffer: file.buffer,
      });
      storagePath = uploadResult.storagePath;
      size = uploadResult.size;
    } catch (storageError) {
      console.error('Storage Upload Error:', storageError);
      res.status(500).json({ message: 'Failed to upload file to storage' });
      return;
    }

    // Create MongoDB record
    try {
      const newFile = await File.create({
        name: file.originalname,
        owner: fileOwner,
        folder: folder && folder !== 'null' ? folder : null,
        size,
        mimeType: file.mimetype,
        storagePath,
      });

      await Activity.create({
        user: userId,
        type: 'file_uploaded',
        file: newFile._id,
        metadata: { name: newFile.name, size }
      });

      res.status(201).json(newFile);
    } catch (mongoError) {
      console.error('MongoDB File Creation Error:', mongoError);
      // Attempt to clean up object if MongoDB creation fails
      try {
        await storageService.deleteFile(storagePath);
      } catch (cleanupError) {
        console.error('Failed to cleanup object after MongoDB error:', cleanupError);
      }
      res.status(500).json({ message: 'Failed to save file metadata' });
    }
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
};

export const downloadFile = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user?.userId;
    const perm = await getEffectivePermission(userId as string, req.params.id as string, 'file');
    if (perm === 'none') {
      res.status(403).json({ message: 'Access denied' });
      return;
    }

    const file = await File.findOne({ _id: req.params.id, isTrashed: false }).select('+storagePath');
    
    if (!file) {
      res.status(404).json({ message: 'File not found' });
      return;
    }

    try {
      const isPreview = req.query.preview === 'true';
      const fileStream = await storageService.getFileStream(file.storagePath);
      
      res.setHeader('Content-Type', file.mimeType);
      res.setHeader('Content-Disposition', `${isPreview ? 'inline' : 'attachment'}; filename="${encodeURIComponent(file.name)}"`);
      res.setHeader('Content-Length', file.size);
      
      fileStream.pipe(res);

      await Activity.create({
        user: userId,
        type: isPreview ? 'file_previewed' : 'file_downloaded',
        file: file._id,
        metadata: { name: file.name }
      });
    } catch (storageError) {
      console.error('Storage Download Error:', storageError);
      res.status(500).json({ message: 'Failed to download file from storage' });
    }
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
};

export const permanentlyDeleteFile = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user?.userId;
    
    const perm = await getEffectivePermission(userId as string, req.params.id as string, 'file', true);
    if (perm !== 'owner') {
      res.status(403).json({ message: 'Only owner can permanently delete file' });
      return;
    }

    // Can be deleted whether in trash or not, usually only in trash though
    const file = await File.findOne({ _id: req.params.id }).select('+storagePath');
    
    if (!file) {
      res.status(404).json({ message: 'File not found' });
      return;
    }

    // First delete from storage if storagePath is present
    if (file.storagePath) {
      try {
        await storageService.deleteFile(file.storagePath);
      } catch (storageError) {
        console.warn('Storage Deletion Warning (file may already be removed):', storageError);
      }
    }

    // Then delete from MongoDB
    try {
      await file.deleteOne();
      
      await Activity.create({
        user: userId,
        type: 'file_deleted_permanently',
        metadata: { name: file.name }
      });
      
      res.json({ message: 'File permanently deleted' });
    } catch (mongoError) {
      console.error('MongoDB Deletion Error:', mongoError);
      res.status(500).json({ message: 'File deleted from storage but metadata cleanup failed' });
    }
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
};
