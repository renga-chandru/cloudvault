import { File } from '../models/File';
import { Folder } from '../models/Folder';
import { Share } from '../models/Share';

export type PermissionLevel = 'owner' | 'editor' | 'viewer' | 'none';

export const getEffectivePermission = async (userId: string, resourceId: string, resourceType: 'file' | 'folder'): Promise<PermissionLevel> => {
  if (resourceType === 'file') {
    const file = await File.findById(resourceId);
    if (!file || file.isTrashed) return 'none';
    if (file.owner.toString() === userId) return 'owner';
    
    const directShare = await Share.findOne({ resourceType: 'file', resourceId: file._id, sharedWith: userId });
    if (directShare) return directShare.permission as PermissionLevel;
    
    if (file.folder) {
      return await getFolderPermissionRecursive(userId, file.folder.toString());
    }
  } else {
    return await getFolderPermissionRecursive(userId, resourceId);
  }
  return 'none';
};

const getFolderPermissionRecursive = async (userId: string, folderId: string): Promise<PermissionLevel> => {
  const folder = await Folder.findById(folderId);
  if (!folder || folder.isTrashed) return 'none';
  if (folder.owner.toString() === userId) return 'owner';

  const directShare = await Share.findOne({ resourceType: 'folder', resourceId: folder._id, sharedWith: userId });
  
  let inheritedPerm: PermissionLevel = 'none';
  if (folder.parentFolder) {
    inheritedPerm = await getFolderPermissionRecursive(userId, folder.parentFolder.toString());
  }

  const currentPerm = directShare ? directShare.permission : 'none';
  
  if (inheritedPerm === 'owner') return 'owner';
  if (inheritedPerm === 'editor' || currentPerm === 'editor') return 'editor';
  if (inheritedPerm === 'viewer' || currentPerm === 'viewer') return 'viewer';
  
  return 'none';
};
