import React from 'react';
import { useCloudDrive } from '../hooks/useCloudDrive';
import CloudDriveModals from '../components/CloudDriveModals';
import UploadQueue from '../components/UploadQueue';
import FilesGrid from '../components/FilesGrid';

export default function Trash() {
  const drive = useCloudDrive({ mode: 'trash' });

  return (
    <div className="min-h-full transition-colors duration-300">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-2 mb-6">
        <div>
          <h1 className="font-headline-xl text-headline-xl text-on-surface tracking-tight animate-in slide-in-from-left-4 duration-500">
            Trash
          </h1>
          <p className="font-body-md text-body-md text-on-surface-variant mt-1">
            Items in the trash are retained for 30 days before permanent deletion.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <span className="font-label-mono text-caption text-on-surface-variant px-3 py-1.5 rounded-lg bg-surface-container border border-border-subtle/50">
            Retention: 30 Days
          </span>
        </div>
      </div>

      <UploadQueue drive={drive} />

      <div className="mx-2 mt-4">
        <FilesGrid 
          drive={drive} 
          emptyState={
            <div className="flex flex-col items-center justify-center bg-surface-container-low rounded-2xl p-8 sm:p-12 border border-dashed border-border-medium text-center py-24 animate-in fade-in duration-300">
              <div className="w-16 h-16 rounded-2xl bg-error/10 text-error flex items-center justify-center mb-4 ring-1 ring-error/20 shadow-sm">
                <span className="material-symbols-outlined text-[32px]">delete</span>
              </div>
              <h3 className="font-headline-lg text-headline-sm text-on-surface mb-2 font-semibold">Trash is empty</h3>
              <p className="font-body-md text-body-sm text-on-surface-variant max-w-sm">
                When you delete files or folders, they will be kept here safely for 30 days before permanent removal.
              </p>
            </div>
          }
        />
      </div>

      <CloudDriveModals drive={drive} />
    </div>
  );
}
