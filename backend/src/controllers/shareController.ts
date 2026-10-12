import { Response } from 'express';
import { AuthRequest } from '../middleware/authMiddleware';
import { Share } from '../models/Share';
import { File } from '../models/File';
import { Folder } from '../models/Folder';
import { User } from '../models/User';
import mongoose from 'mongoose';

export const createShare = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user?.userId;
    const { resourceType, resourceId, email, permission } = req.body;

    if (!['file', 'folder'].includes(resourceType)) {
      res.status(400).json({ message: 'Invalid resourceType' });
      return;
    }
    if (!['viewer', 'editor'].includes(permission)) {
      res.status(400).json({ message: 'Invalid permission' });
      return;
    }

    // Check resource ownership
    const resource = resourceType === 'file' 
      ? await File.findOne({ _id: resourceId, owner: userId, isTrashed: false })
      : await Folder.findOne({ _id: resourceId, owner: userId, isTrashed: false });
    if (!resource) {
      res.status(404).json({ message: 'Resource not found or access denied (must be owner)' });
      return;
    }

    // Find recipient by email
    const recipient = await User.findOne({ email: email.toLowerCase() });
    if (!recipient) {
      res.status(404).json({ message: 'User not found' });
      return;
    }

    if (recipient._id.toString() === userId) {
      res.status(400).json({ message: 'Cannot share with yourself' });
      return;
    }

    const existing = await Share.findOne({ resourceType, resourceId, sharedWith: recipient._id });
    if (existing) {
      res.status(400).json({ message: 'Resource already shared with this user' });
      return;
    }

    const share = await Share.create({
      resourceType,
      resourceId,
      owner: userId,
      sharedWith: recipient._id,
      permission
    });

    res.status(201).json(share);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
};

export const getSharesForResource = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user?.userId;
    const { resourceType, resourceId } = req.params;

    const resource = resourceType === 'file'
      ? await File.findOne({ _id: resourceId, owner: userId })
      : await Folder.findOne({ _id: resourceId, owner: userId });
    if (!resource) {
      res.status(404).json({ message: 'Resource not found or access denied (must be owner)' });
      return;
    }

    const shares = await Share.find({ resourceType, resourceId } as any)
      .populate('sharedWith', 'name email');
    
    res.json(shares);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
};

export const updateShare = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user?.userId;
    const { permission } = req.body;

    if (!['viewer', 'editor'].includes(permission)) {
      res.status(400).json({ message: 'Invalid permission' });
      return;
    }

    const share = await Share.findOne({ _id: req.params.shareId, owner: userId });
    if (!share) {
      res.status(404).json({ message: 'Share not found or access denied' });
      return;
    }

    share.permission = permission;
    await share.save();

    res.json(share);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
};

export const deleteShare = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user?.userId;
    
    const share = await Share.findOne({ _id: req.params.shareId, owner: userId });
    if (!share) {
      res.status(404).json({ message: 'Share not found or access denied' });
      return;
    }

    await share.deleteOne();
    res.json({ message: 'Share removed' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
};

export const getSharedWithMe = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user?.userId;

    const shares = await Share.find({ sharedWith: userId }).populate('owner', 'name email');
    
    const fileIds = shares.filter(s => s.resourceType === 'file').map(s => s.resourceId);
    const folderIds = shares.filter(s => s.resourceType === 'folder').map(s => s.resourceId);

    const [files, folders] = await Promise.all([
      File.find({ _id: { $in: fileIds }, isTrashed: false }),
      Folder.find({ _id: { $in: folderIds }, isTrashed: false })
    ]);

    // Attach permission and owner info for UI convenience
    const fileResults = files.map(f => {
      const share = shares.find(s => s.resourceId.toString() === f._id.toString());
      return { ...f.toObject(), sharePermission: share?.permission, shareOwner: share?.owner };
    });

    const folderResults = folders.map(f => {
      const share = shares.find(s => s.resourceId.toString() === f._id.toString());
      return { ...f.toObject(), sharePermission: share?.permission, shareOwner: share?.owner };
    });

    res.json({ files: fileResults, folders: folderResults });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
};
