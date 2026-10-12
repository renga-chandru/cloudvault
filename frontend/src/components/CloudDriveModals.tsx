import React from 'react';
import ShareModal from './ShareModal';

export default function CloudDriveModals({ drive }: { drive: any }) {
  const {
    showNewFolderModal, setShowNewFolderModal, newFolderName, setNewFolderName, handleCreateFolder,
    showRenameModal, setShowRenameModal, newFileName, setNewFileName, executeRename,
    showDeleteModal, setShowDeleteModal, deleteFileTarget, executeDeleteFile,
    showPreviewModal, closePreview, previewFile, previewLoading, previewError, previewContent, handleDownload,
    shareModalTarget, setShareModalTarget
  } = drive;

  const renderPreviewContent = () => {
    if (previewLoading) return <div className="flex justify-center p-12"><div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-primary"></div></div>;
    if (previewError) return <div className="text-center p-8 text-on-surface-variant"><span className="material-symbols-outlined text-[48px] text-error mb-4">error</span><p>Failed to load preview</p></div>;
    
    if (!previewContent) {
      return (
        <div className="text-center p-12 flex flex-col items-center">
          <span className="material-symbols-outlined text-[64px] text-on-surface-variant mb-4">description</span>
          <h3 className="font-headline-sm text-on-surface mb-2">Unsupported preview format</h3>
          <p className="font-body-sm text-on-surface-variant max-w-sm mb-6">This file type cannot be previewed in the browser. Please download the file to view its contents.</p>
          <button onClick={() => handleDownload(previewFile._id, previewFile.name)} className="px-5 py-2.5 bg-primary text-on-primary rounded-xl font-semibold flex items-center gap-2 transition-transform hover:scale-105 active:scale-95">
            <span className="material-symbols-outlined text-[20px]">download</span> Download File
          </button>
        </div>
      );
    }
    
    const isImage = previewFile.mimeType.startsWith('image/');
    const isPDF = previewFile.mimeType === 'application/pdf';
    const isText = typeof previewContent === 'string' && !previewContent.startsWith('blob:');

    if (isImage) return <img src={previewContent} alt="Preview" className="max-w-full max-h-[70vh] object-contain mx-auto rounded-lg" />;
    if (isPDF) return <iframe src={previewContent} className="w-full h-[70vh] rounded-lg" title="PDF Preview"></iframe>;
    if (isText) return <pre className="w-full h-[70vh] overflow-auto p-4 bg-surface-container-lowest rounded-lg text-sm font-mono whitespace-pre-wrap text-on-surface border border-surface-container-highest">{previewContent}</pre>;
    
    return null;
  };

  return (
    <>
      {showNewFolderModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm transition-opacity animate-in fade-in duration-200">
          <div className="bg-surface-container-low rounded-2xl p-6 w-full max-w-md shadow-lg border border-surface-container-highest animate-in zoom-in-95 duration-200">
            <h3 className="font-headline-md text-on-surface mb-4">New Folder</h3>
            <input type="text" className="w-full bg-surface-container text-on-surface p-3 rounded-xl mb-4 border border-outline-variant focus:border-primary outline-none transition-colors" placeholder="Folder name" value={newFolderName} onChange={e => setNewFolderName(e.target.value)} onKeyDown={e => e.key === 'Enter' && handleCreateFolder()} autoFocus />
            <div className="flex justify-end gap-3 mt-4">
              <button onClick={() => setShowNewFolderModal(false)} className="px-4 py-2 rounded-xl text-on-surface hover:bg-surface-container-highest font-semibold transition-colors">Cancel</button>
              <button onClick={handleCreateFolder} className="px-4 py-2 bg-primary-container text-on-primary-container hover:bg-primary rounded-xl font-semibold transition-colors">Create</button>
            </div>
          </div>
        </div>
      )}

      {showRenameModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm transition-opacity animate-in fade-in duration-200">
          <div className="bg-surface-container-low rounded-2xl p-6 w-full max-w-md shadow-lg border border-surface-container-highest animate-in zoom-in-95 duration-200">
            <h3 className="font-headline-md text-on-surface mb-4">Rename File</h3>
            <input type="text" className="w-full bg-surface-container text-on-surface p-3 rounded-xl mb-4 border border-outline-variant focus:border-primary outline-none transition-colors" placeholder="File name" value={newFileName} onChange={e => setNewFileName(e.target.value)} onKeyDown={e => e.key === 'Enter' && executeRename()} autoFocus />
            <div className="flex justify-end gap-3 mt-4">
              <button onClick={() => setShowRenameModal(false)} className="px-4 py-2 rounded-xl text-on-surface hover:bg-surface-container-highest font-semibold transition-colors">Cancel</button>
              <button onClick={executeRename} className="px-4 py-2 bg-primary-container text-on-primary-container hover:bg-primary rounded-xl font-semibold transition-colors">Save</button>
            </div>
          </div>
        </div>
      )}

      {showDeleteModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm transition-opacity animate-in fade-in duration-200">
          <div className="bg-surface-container-low rounded-2xl p-6 w-full max-w-md shadow-lg border border-surface-container-highest animate-in zoom-in-95 duration-200">
            <h3 className="font-headline-md text-on-surface mb-2">Move to Trash?</h3>
            <p className="text-on-surface-variant font-body-sm mb-6">"{deleteFileTarget?.name}" will be moved to the Trash. You can restore it later.</p>
            <div className="flex justify-end gap-3 mt-4">
              <button onClick={() => setShowDeleteModal(false)} className="px-4 py-2 rounded-xl text-on-surface hover:bg-surface-container-highest font-semibold transition-colors">Cancel</button>
              <button onClick={executeDeleteFile} className="px-4 py-2 bg-error/20 text-error hover:bg-error/30 rounded-xl font-semibold transition-colors">Delete</button>
            </div>
          </div>
        </div>
      )}

      {showPreviewModal && previewFile && (
        <div className="fixed inset-0 z-50 flex flex-col bg-surface/95 backdrop-blur-md animate-in fade-in duration-200" onClick={closePreview}>
          <div className="flex items-center justify-between p-4 bg-surface-container-lowest border-b border-surface-container-highest" onClick={e => e.stopPropagation()}>
            <div className="flex items-center gap-3">
              <span className="material-symbols-outlined text-primary text-[24px]">insert_drive_file</span>
              <div className="flex flex-col">
                <span className="font-headline-sm text-body-md text-on-surface">{previewFile.name}</span>
                <span className="font-body-sm text-caption text-on-surface-variant uppercase">{previewFile.mimeType}</span>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <button onClick={(e) => handleDownload(previewFile._id, previewFile.name, e)} className="px-4 py-2 bg-surface-container hover:bg-surface-container-high rounded-xl text-on-surface flex items-center gap-2 font-semibold transition-colors">
                <span className="material-symbols-outlined text-[20px]">download</span> Download
              </button>
              <button onClick={closePreview} className="p-2 rounded-full hover:bg-surface-container-high text-on-surface transition-colors">
                <span className="material-symbols-outlined text-[24px]">close</span>
              </button>
            </div>
          </div>
          <div className="flex-1 flex items-center justify-center p-8 overflow-hidden animate-in zoom-in-95 duration-200" onClick={e => e.stopPropagation()}>
            {renderPreviewContent()}
          </div>
        </div>
      )}

      {shareModalTarget && (
        <ShareModal 
          isOpen={true} 
          onClose={() => setShareModalTarget(null)} 
          resourceId={shareModalTarget.id} 
          resourceType={shareModalTarget.type} 
          resourceName={shareModalTarget.name} 
        />
      )}
    </>
  );
}
