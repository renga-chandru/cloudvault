import React from 'react';
import { useCloudDrive } from '../hooks/useCloudDrive';
import CloudDriveModals from '../components/CloudDriveModals';
import UploadQueue from '../components/UploadQueue';
import FilesGrid from '../components/FilesGrid';

export default function MyFiles() {
  const drive = useCloudDrive({ mode: 'files' });

  const {
    isDragging, handleDragOver, handleDragLeave, handleDrop,
    handleUploadClick, fileInputRef, handleFileUpload, setShowNewFolderModal
  } = drive;

  return (
    <div 
      onDragOver={handleDragOver} onDragLeave={handleDragLeave} onDrop={handleDrop}
      className={`min-h-full transition-colors duration-300 ${isDragging ? 'bg-primary-container/10 border-2 border-dashed border-primary rounded-xl' : 'border-2 border-transparent'}`}
    >
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-2 mb-6">
        <div>
          <h1 className="font-headline-xl text-headline-xl text-on-surface tracking-tight animate-in slide-in-from-left-4 duration-500">
            My Files
          </h1>
          <p className="font-body-md text-body-md text-on-surface-variant mt-1">
            All files, documents, and media stored in your secure CloudVault.
          </p>
        </div>
        
        <div className="flex items-center gap-2.5 flex-wrap animate-in slide-in-from-right-4 duration-500">
          <button 
            type="button"
            onClick={() => setShowNewFolderModal(true)} 
            className="group flex items-center gap-2 bg-surface-container hover:bg-surface-container-high text-on-surface px-4 py-2.5 rounded-xl border border-border-subtle/60 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary shadow-sm active:scale-[0.98]"
          >
            <span className="material-symbols-outlined text-[20px] text-on-surface-variant group-hover:text-primary transition-colors">create_new_folder</span>
            <span className="font-headline-sm text-body-sm font-semibold">New folder</span>
          </button>
          <input type="file" ref={fileInputRef} onChange={handleFileUpload} multiple style={{display: 'none'}} />
          <button 
            type="button"
            onClick={handleUploadClick} 
            className="flex items-center gap-2 bg-primary-container hover:bg-primary text-on-primary-container font-headline-sm text-body-sm font-bold px-5 py-2.5 rounded-xl transition-all shadow-glow-cyan active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            <span className="material-symbols-outlined text-[20px]" style={{ fontVariationSettings: "'FILL' 1" }}>cloud_upload</span>
            <span>Upload files</span>
          </button>
        </div>
      </div>

      <UploadQueue drive={drive} />

      <div className="mx-2 mt-4">
        <FilesGrid 
          drive={drive} 
          emptyState={
            <div className="flex flex-col items-center justify-center bg-surface-container-low rounded-2xl p-8 sm:p-12 border border-dashed border-border-medium text-center py-24 animate-in fade-in duration-300">
              <div className="w-16 h-16 rounded-2xl bg-surface-container-high text-primary flex items-center justify-center mb-4 ring-1 ring-primary/20 shadow-sm">
                <span className="material-symbols-outlined text-[32px]">folder_open</span>
              </div>
              <h3 className="font-headline-lg text-headline-sm text-on-surface mb-2 font-semibold">This folder is empty</h3>
              <p className="font-body-md text-body-sm text-on-surface-variant max-w-sm mb-6">Upload files or create a subfolder to structure your workspace.</p>
              <div className="flex items-center gap-3">
                <button 
                  type="button"
                  onClick={() => setShowNewFolderModal(true)}
                  className="px-4 py-2.5 rounded-xl bg-surface-container hover:bg-surface-container-high text-on-surface border border-border-subtle/60 font-medium text-body-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                >
                  Create Folder
                </button>
                <button 
                  type="button"
                  onClick={handleUploadClick} 
                  className="px-4 py-2.5 rounded-xl bg-primary-container hover:bg-primary text-on-primary-container font-semibold text-body-sm flex items-center gap-2 transition-all shadow-glow-cyan focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                >
                  <span className="material-symbols-outlined text-[18px]">cloud_upload</span>
                  <span>Upload Files</span>
                </button>
              </div>
            </div>
          }
        />
      </div>

      <CloudDriveModals drive={drive} />
    </div>
  );
}
