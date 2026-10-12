import React from 'react';
import { useCloudDrive } from '../hooks/useCloudDrive';
import CloudDriveModals from '../components/CloudDriveModals';
import UploadQueue from '../components/UploadQueue';
import FilesGrid from '../components/FilesGrid';

export default function Favorites() {
  const drive = useCloudDrive({ mode: 'favorites' });

  return (
    <div className="min-h-full transition-colors duration-300">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-2 mb-6">
        <div>
          <h1 className="font-headline-xl text-headline-xl text-on-surface tracking-tight animate-in slide-in-from-left-4 duration-500">
            Favorites
          </h1>
          <p className="font-body-md text-body-md text-on-surface-variant mt-1">
            Access your starred files and folders instantly in one consolidated place.
          </p>
        </div>
      </div>

      <UploadQueue drive={drive} />

      <div className="mx-2 mt-4">
        <FilesGrid 
          drive={drive} 
          emptyState={
            <div className="flex flex-col items-center justify-center bg-surface-container-low rounded-2xl p-8 sm:p-12 border border-dashed border-border-medium text-center py-24 animate-in fade-in duration-300">
              <div className="w-16 h-16 rounded-2xl bg-[#FFD700]/10 text-[#FFD700] flex items-center justify-center mb-4 ring-1 ring-[#FFD700]/30 shadow-sm">
                <span className="material-symbols-outlined text-[32px]" style={{ fontVariationSettings: "'FILL' 1" }}>star</span>
              </div>
              <h3 className="font-headline-lg text-headline-sm text-on-surface mb-2 font-semibold">No favorites yet</h3>
              <p className="font-body-md text-body-sm text-on-surface-variant max-w-sm">
                Click the star icon on any file or folder to keep it pinned here for instant access.
              </p>
            </div>
          }
        />
      </div>

      <CloudDriveModals drive={drive} />
    </div>
  );
}
