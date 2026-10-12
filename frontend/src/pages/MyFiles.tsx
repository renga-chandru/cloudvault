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
      <div className="flex items-center justify-between gap-space-md p-2 mb-6">
        <h1 className="font-headline-xl text-headline-xl text-on-surface tracking-tight animate-in slide-in-from-left-4 duration-500">My Files</h1>
        
        <div className="flex items-center gap-space-sm flex-wrap animate-in slide-in-from-right-4 duration-500">
          <button onClick={() => setShowNewFolderModal(true)} className="group flex items-center gap-2 bg-surface-container-high hover:bg-surface-container-highest text-on-surface px-space-md py-2.5 rounded-xl transition-all shadow-sm">
            <span className="material-symbols-outlined text-[20px] text-on-surface-variant group-hover:text-primary transition-colors">create_new_folder</span>
            <span className="font-headline-sm text-body-sm font-semibold">New folder</span>
          </button>
          <input type="file" ref={fileInputRef} onChange={handleFileUpload} multiple style={{display: 'none'}} />
          <button onClick={handleUploadClick} className="flex items-center gap-2 bg-primary-container hover:bg-primary text-on-primary-container font-headline-sm text-body-sm font-bold px-5 py-2.5 rounded-xl transition-all shadow-[0_0_20px_rgba(0,229,255,0.28)] hover:shadow-[0_0_24px_rgba(0,229,255,0.45)] active:scale-95">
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
            <div className="flex flex-col items-center justify-center bg-surface-container-low rounded-2xl p-space-xl border border-dashed border-surface-container-highest text-center py-32 animate-in fade-in duration-300">
              <div className="w-16 h-16 rounded-full bg-surface-container-high text-on-surface-variant flex items-center justify-center mb-4"><span className="material-symbols-outlined text-[32px]">folder_open</span></div>
              <h3 className="font-headline-lg text-headline-sm text-on-surface mb-2">This folder is empty</h3>
              <p className="font-body-md text-on-surface-variant max-w-sm mb-6">Upload files or create a folder to get started.</p>
              <button onClick={handleUploadClick} className="bg-primary-container hover:bg-primary text-on-primary-container font-headline-sm font-bold px-5 py-2.5 rounded-xl flex items-center gap-2"><span className="material-symbols-outlined text-[20px]">cloud_upload</span> Upload Files</button>
            </div>
          }
        />
      </div>

      <CloudDriveModals drive={drive} />
    </div>
  );
}
