import { Response } from 'express';
import { AuthRequest } from '../middleware/authMiddleware';
import { Folder } from '../models/Folder';
import { File } from '../models/File';
import { Activity } from '../models/Activity';
import { storageService } from '../services/storage/LocalStorageService';
import { getEffectivePermission } from '../utils/shareAuthorization';

const getDescendantFolders = async (folderId: string, userId: string): Promise<string[]> => {
  let ids = [folderId];
  const children = await Folder.find({ parentFolder: folderId, owner: userId });
  for (const child of children) {
    const descendantIds = await getDescendantFolders(child._id.toString(), userId);
    ids = ids.concat(descendantIds);
  }
  return ids;
};

export const createFolder = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { name, parentFolder } = req.body;
    const userId = req.user?.userId;

    if (!name || !name.trim()) {
      res.status(400).json({ message: 'Folder name is required' });
      return;
    }
    const cleanName = name.trim();

    let folderOwner = userId;
    if (parentFolder) {
      const perm = await getEffectivePermission(userId as string, parentFolder as string, 'folder');
      if (perm !== 'owner' && perm !== 'editor') {
        res.status(403).json({ message: 'Access denied' });
        return;
      }
      const parent = await Folder.findById(parentFolder);
      if (!parent) {
        res.status(404).json({ message: 'Parent folder not found' });
        return;
      }
      folderOwner = parent.owner.toString();
    }

    // Check duplicate
    const existing = await Folder.findOne({ name: cleanName, parentFolder: parentFolder || null, owner: folderOwner, isTrashed: false });
    if (existing) {
      res.status(400).json({ message: 'Folder with this name already exists' });
      return;
    }

    const folder = await Folder.create({
      name: cleanName,
      owner: folderOwner,
      parentFolder: parentFolder || null
    });

    await Activity.create({
      user: userId,
      type: 'folder_created',
      folder: folder._id,
      metadata: { name: folder.name }
    });

    res.status(201).json(folder);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
};

export const getFolders = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user?.userId;
    const { parentFolder, trashed, isTrashed } = req.query;

    const shouldShowTrash = trashed === 'true' || isTrashed === 'true';
    const query: any = { owner: userId, isTrashed: shouldShowTrash };
    
    if (shouldShowTrash) {
      delete query.parentFolder;
    } else if (parentFolder && parentFolder !== 'null') {
      const perm = await getEffectivePermission(userId as string, parentFolder as string, 'folder');
      if (perm === 'none') {
        res.status(403).json({ message: 'Access denied' });
        return;
      }
      query.parentFolder = parentFolder;
      delete query.owner; // If we have access to the parent folder, we can see all its subfolders
    } else {
      query.parentFolder = null;
    }

    const folders = await Folder.find(query).sort({ name: 1 });
    res.json(folders);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
};

export const getFolderById = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user?.userId;
    const perm = await getEffectivePermission(userId as string, req.params.id as string, 'folder');
    if (perm === 'none') {
      res.status(403).json({ message: 'Access denied' });
      return;
    }
    const folder = await Folder.findOne({ _id: req.params.id, isTrashed: false });
    
    if (!folder) {
      res.status(404).json({ message: 'Folder not found' });
      return;
    }
    
    res.json(folder);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
};

export const updateFolder = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user?.userId;
    const { name } = req.body;

    const perm = await getEffectivePermission(userId as string, req.params.id as string, 'folder');
    if (perm !== 'owner' && perm !== 'editor') {
      res.status(403).json({ message: 'Only owner or editor can rename' });
      return;
    }

    const folder = await Folder.findOne({ _id: req.params.id, isTrashed: false });
    if (!folder) {
      res.status(404).json({ message: 'Folder not found' });
      return;
    }

    if (name) {
      const existing = await Folder.findOne({ name, parentFolder: folder.parentFolder, owner: folder.owner, isTrashed: false, _id: { $ne: folder._id } });
      if (existing) {
        res.status(400).json({ message: 'Folder with this name already exists' });
        return;
      }
      folder.name = name;
    }

    await folder.save();
    res.json(folder);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
};

export const deleteFolder = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user?.userId;
    const perm = await getEffectivePermission(userId as string, req.params.id as string, 'folder');
    if (perm !== 'owner') {
      res.status(403).json({ message: 'Only owner can move folder to trash' });
      return;
    }
    
    const folder = await Folder.findOne({ _id: req.params.id, isTrashed: false });
    if (!folder) {
      res.status(404).json({ message: 'Folder not found' });
      return;
    }

    const folderIds = await getDescendantFolders(folder._id.toString(), userId as string);
    
    await Folder.updateMany({ _id: { $in: folderIds }, owner: userId }, { $set: { isTrashed: true, deletedAt: new Date() } });
    await File.updateMany({ folder: { $in: folderIds }, owner: userId }, { $set: { isTrashed: true, deletedAt: new Date() } });

    await Activity.create({
      user: userId,
      type: 'folder_trashed',
      folder: folder._id,
      metadata: { name: folder.name }
    });

    res.json({ message: 'Folder and its contents moved to trash' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
};

export const restoreFolder = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user?.userId;
    
    const perm = await getEffectivePermission(userId as string, req.params.id as string, 'folder', true);
    if (perm !== 'owner') {
      res.status(403).json({ message: 'Only owner can restore folder' });
      return;
    }

    const folder = await Folder.findOne({ _id: req.params.id, isTrashed: true });
    if (!folder) {
      res.status(404).json({ message: 'Folder not found in trash' });
      return;
    }

    const folderIds = await getDescendantFolders(folder._id.toString(), userId as string);
    
    await Folder.updateMany({ _id: { $in: folderIds }, owner: userId }, { $set: { isTrashed: false, deletedAt: null } });
    await File.updateMany({ folder: { $in: folderIds }, owner: userId }, { $set: { isTrashed: false, deletedAt: null } });

    await Activity.create({
      user: userId,
      type: 'folder_restored',
      folder: folder._id,
      metadata: { name: folder.name }
    });

    res.json({ message: 'Folder restored successfully', folder });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
};

export const permanentlyDeleteFolder = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user?.userId;
    
    const perm = await getEffectivePermission(userId as string, req.params.id as string, 'folder', true);
    if (perm !== 'owner') {
      res.status(403).json({ message: 'Only owner can permanently delete folder' });
      return;
    }

    const folder = await Folder.findOne({ _id: req.params.id });
    if (!folder) {
      res.status(404).json({ message: 'Folder not found' });
      return;
    }

    const folderIds = await getDescendantFolders(folder._id.toString(), userId as string);
    
    const files = await File.find({ folder: { $in: folderIds }, owner: userId }).select('+storagePath');
    for (const file of files) {
      try {
        await storageService.deleteFile(file.storagePath);
      } catch (err) {
        console.error('Failed to delete physical file during folder permanent delete', err);
      }
    }

    await File.deleteMany({ folder: { $in: folderIds }, owner: userId });
    await Folder.deleteMany({ _id: { $in: folderIds }, owner: userId });

    await Activity.create({
      user: userId,
      type: 'folder_deleted_permanently',
      metadata: { name: folder.name }
    });

    res.json({ message: 'Folder permanently deleted' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
};
