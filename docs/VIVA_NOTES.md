# CloudVault Phase 9 Implementation Notes

## Phase 9 Complete: CloudVault Sharing & Permissions

**Objective:** Implemented real file/folder sharing with Viewer and Editor permissions, enforced by the backend and backed by MongoDB.

### Sharing Data Model & Backend
1. **Schema**: Created `Share.ts` model.
   - Fields: `resourceType`, `resourceId`, `owner`, `sharedWith`, `permission`.
   - Indexes: `resourceType_1_resourceId_1_sharedWith_1` (unique) to prevent duplicate shares, `sharedWith_1` for quick "Shared with me" lookup, `owner_1`.
2. **Permissions Logic (`shareAuthorization.ts`)**: 
   - Uses `getEffectivePermission` function to evaluate a user's rights to a resource.
   - Enforces inheritance: Folders inherit permissions recursively from their parents.
   - Levels: `owner`, `editor`, `viewer`, `none`.
3. **Controller Updates (`fileController.ts` & `folderController.ts`)**:
   - Replaced strict `owner: userId` checks with `getEffectivePermission`.
   - `getFiles` and `getFolders` query logic adjusted to omit the `owner` restriction if the user has inherited access to a specific folder.
   - `uploadFile` sets the file owner to the folder owner, enabling collaborative directory uploading without fragmenting quota ownership.
   - `deleteFile/restoreFile/permanentlyDeleteFile`: Guarded by `perm === 'owner'` enforcing that shared users cannot permanently delete or trash resources.
4. **Share Endpoints (`shareController.ts` & `shareRoutes.ts`)**:
   - `POST /api/shares`: Create a new share (checks valid emails).
   - `GET /api/shares/resource/:resourceType/:resourceId`: Fetch shares.
   - `PATCH /api/shares/:shareId`: Update permission.
   - `DELETE /api/shares/:shareId`: Revoke share.
   - `GET /api/shares/shared-with-me`: Returns all `files` and `folders` directly shared with the user, augmented with `sharePermission` and `shareOwner`.

### Frontend Updates
1. **UI Actions**: Added a "Share" icon (person_add) next to Delete in folder lists and in the more_vert dropdown for files. Only visible to resource owners.
2. **Share Modal (`ShareModal.tsx`)**:
   - Shows existing shares with ability to revoke or update Viewer/Editor permissions.
   - Input to share by email.
   - Validates UI dynamically.
3. **"Shared with me" View**:
   - Modified `App.tsx` router to point `/shared` to `<Overview mode="shared" />`.
   - Updated `Overview.tsx` to call `/api/shares/shared-with-me` when navigating to the root "Shared with me" route.
   - Inherits CloudVault navigation logic: clicking into a shared folder fetches its content normally via the standard `/api/files` with `folder` query.
4. **Action Filtering**: Hides `Rename` and `Delete` actions in the frontend based on the user's explicit permission or ownership status.

### Testing
- Full 23-point security testing script was executed simulating two accounts (Owner vs Recipient).
- Verified:
  - Viewer cannot rename.
  - Editor can rename.
  - Editor cannot permanently delete.
  - "Shared with me" payload perfectly resolves.

All requirements from Phase 9 are now successfully met and preserved within the existing AWS/EC2 filesystem configuration without regression.
