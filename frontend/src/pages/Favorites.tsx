import React from 'react';
import { useCloudDrive } from '../hooks/useCloudDrive';
import CloudDriveModals from '../components/CloudDriveModals';
import FilesGrid from '../components/FilesGrid';

export default function Favorites() {
  const drive = useCloudDrive({ mode: 'favorites' });

  return (
    <div className="min-h-full transition-colors duration-300">
      <div className="flex items-center justify-between gap-space-md p-2 mb-6">
        <h1 className="font-headline-xl text-headline-xl text-on-surface tracking-tight animate-in slide-in-from-left-4 duration-500">Favorites</h1>
      </div>

      <div className="mx-2 mt-4">
        <FilesGrid 
          drive={drive} 
          emptyState={
            <div className="flex flex-col items-center justify-center bg-surface-container-low rounded-2xl p-space-xl border border-dashed border-surface-container-highest text-center py-32 animate-in fade-in duration-300">
              <div className="w-16 h-16 rounded-full bg-surface-container-high text-on-surface-variant flex items-center justify-center mb-4"><span className="material-symbols-outlined text-[32px]">star</span></div>
              <h3 className="font-headline-lg text-headline-sm text-on-surface mb-2">No favorites yet</h3>
              <p className="font-body-md text-on-surface-variant max-w-sm mb-6">Star files and folders to find them quickly.</p>
            </div>
          }
        />
      </div>

      <CloudDriveModals drive={drive} />
    </div>
  );
}
