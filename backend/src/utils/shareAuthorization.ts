import mongoose from 'mongoose';
import { File } from '../models/File';
import { Folder } from '../models/Folder';
import { Share } from '../models/Share';

export type PermissionLevel = 'owner' | 'editor' | 'viewer' | 'none';

export const getEffectivePermission = async (
  userId: string,
  resourceId: string,
  resourceType: 'file' | 'folder',
  allowTrashed: boolean = false
): Promise<PermissionLevel> => {
  if (!resourceId || !mongoose.Types.ObjectId.isValid(resourceId)) return 'none';
  if (resourceType === 'file') {
    const file = await File.findById(resourceId);
    if (!file || (!allowTrashed && file.isTrashed)) return 'none';
    if (file.owner.toString() === userId) return 'owner';
    
    if (file.isTrashed) return 'none'; // Non-owners cannot access trashed files
    
    const directShare = await Share.findOne({ resourceType: 'file', resourceId: file._id, sharedWith: userId });
    if (directShare) return directShare.permission as PermissionLevel;
    
    if (file.folder) {
      return await getFolderPermissionRecursive(userId, file.folder.toString(), allowTrashed);
    }
  } else {
    return await getFolderPermissionRecursive(userId, resourceId, allowTrashed);
  }
  return 'none';
};

const getFolderPermissionRecursive = async (
  userId: string,
  folderId: string,
  allowTrashed: boolean = false
): Promise<PermissionLevel> => {
  if (!folderId || !mongoose.Types.ObjectId.isValid(folderId)) return 'none';
  const folder = await Folder.findById(folderId);
  if (!folder || (!allowTrashed && folder.isTrashed)) return 'none';
  if (folder.owner.toString() === userId) return 'owner';

  if (folder.isTrashed) return 'none'; // Non-owners cannot access trashed folders

  const directShare = await Share.findOne({ resourceType: 'folder', resourceId: folder._id, sharedWith: userId });
  
  let inheritedPerm: PermissionLevel = 'none';
  if (folder.parentFolder) {
    inheritedPerm = await getFolderPermissionRecursive(userId, folder.parentFolder.toString(), allowTrashed);
  }

  const currentPerm = directShare ? directShare.permission : 'none';
  
  if (inheritedPerm === 'owner') return 'owner';
  if (inheritedPerm === 'editor' || currentPerm === 'editor') return 'editor';
  if (inheritedPerm === 'viewer' || currentPerm === 'viewer') return 'viewer';
  
  return 'none';
};
