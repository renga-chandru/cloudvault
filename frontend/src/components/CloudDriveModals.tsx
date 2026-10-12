import React, { useEffect } from 'react';
import ShareModal from './ShareModal';

export default function CloudDriveModals({ drive }: { drive: any }) {
  const {
    showNewFolderModal, setShowNewFolderModal, newFolderName, setNewFolderName, handleCreateFolder,
    showRenameModal, setShowRenameModal, newFileName, setNewFileName, executeRename,
    showDeleteModal, setShowDeleteModal, deleteFileTarget, executeDeleteFile,
    showPreviewModal, closePreview, previewFile, previewLoading, previewError, previewContent, handleDownload,
    shareModalTarget, setShareModalTarget, formatBytes = (b: number) => `${b} B`
  } = drive;

  // Handle Escape key to close any active modal
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (showPreviewModal) closePreview();
        else if (showNewFolderModal) setShowNewFolderModal(false);
        else if (showRenameModal) setShowRenameModal(false);
        else if (showDeleteModal) setShowDeleteModal(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [showPreviewModal, showNewFolderModal, showRenameModal, showDeleteModal, closePreview, setShowNewFolderModal, setShowRenameModal, setShowDeleteModal]);

  const getFileCategoryIcon = (mimeType: string = '') => {
    if (mimeType.startsWith('image/')) return { icon: 'image', color: 'text-[#00F2FE]' };
    if (mimeType.startsWith('video/')) return { icon: 'movie', color: 'text-[#A78BFA]' };
    if (mimeType.startsWith('audio/')) return { icon: 'music_note', color: 'text-[#F472B6]' };
    if (mimeType === 'application/pdf') return { icon: 'picture_as_pdf', color: 'text-[#F87171]' };
    if (mimeType.includes('zip') || mimeType.includes('tar') || mimeType.includes('compressed')) return { icon: 'folder_zip', color: 'text-[#FBBF24]' };
    if (mimeType.includes('json') || mimeType.includes('javascript') || mimeType.includes('html')) return { icon: 'code', color: 'text-primary' };
    return { icon: 'insert_drive_file', color: 'text-primary' };
  };

  const renderPreviewContent = () => {
    if (previewLoading) {
      return (
        <div className="flex flex-col items-center justify-center p-16 gap-4">
          <div className="relative w-12 h-12 flex items-center justify-center">
            <div className="absolute inset-0 rounded-full border-2 border-primary/20"></div>
            <div className="absolute inset-0 rounded-full border-2 border-transparent border-t-primary animate-spin"></div>
          </div>
          <span className="font-body-sm text-caption text-on-surface-variant font-medium tracking-wide">
            Decrypting & loading preview...
          </span>
        </div>
      );
    }

    if (previewError) {
      return (
        <div className="text-center p-10 bg-surface-container-low rounded-2xl border border-error/30 max-w-md mx-auto">
          <div className="w-14 h-14 rounded-full bg-error/15 text-error flex items-center justify-center mx-auto mb-4">
            <span className="material-symbols-outlined text-[32px]">error</span>
          </div>
          <h3 className="font-headline-sm text-on-surface mb-2">Failed to load preview</h3>
          <p className="font-body-sm text-on-surface-variant mb-6">The file preview could not be retrieved from the server. You can still download the original file directly.</p>
          {previewFile && (
            <button 
              onClick={(e) => handleDownload(previewFile._id, previewFile.name, e)} 
              className="px-5 py-2.5 bg-primary-container text-on-primary-container hover:bg-primary hover:text-on-primary rounded-xl font-semibold flex items-center gap-2 mx-auto transition-all shadow-sm"
            >
              <span className="material-symbols-outlined text-[20px]">download</span> Download File
            </button>
          )}
        </div>
      );
    }
    
    if (!previewContent) {
      const mime = previewFile?.mimeType || 'unknown';
      const fileIcon = getFileCategoryIcon(mime);
      return (
        <div className="text-center p-12 bg-surface-container-low/80 rounded-2xl border border-surface-container-highest max-w-md mx-auto flex flex-col items-center">
          <div className={`w-16 h-16 rounded-2xl bg-surface-container-high ${fileIcon.color} flex items-center justify-center mb-5`}>
            <span className="material-symbols-outlined text-[36px]">{fileIcon.icon}</span>
          </div>
          <h3 className="font-headline-sm text-on-surface mb-2 font-semibold">Unsupported preview format</h3>
          <p className="font-body-sm text-on-surface-variant max-w-sm mb-6 leading-relaxed">
            This file type <span className="font-mono text-xs px-2 py-0.5 rounded bg-surface-container-highest text-on-surface">{mime}</span> cannot be displayed directly in the browser. You can safely download it to inspect its contents.
          </p>
          <div className="flex items-center gap-3">
            <button 
              onClick={(e) => handleDownload(previewFile._id, previewFile.name, e)} 
              className="px-5 py-2.5 bg-primary text-on-primary rounded-xl font-semibold flex items-center gap-2 transition-transform hover:scale-105 active:scale-95 shadow-[0_0_15px_rgba(0,229,255,0.3)]"
            >
              <span className="material-symbols-outlined text-[20px]">download</span> Download File
            </button>
          </div>
        </div>
      );
    }
    
    const mime = previewFile?.mimeType || '';
    const isImage = mime.startsWith('image/');
    const isPDF = mime === 'application/pdf';
    const isText = typeof previewContent === 'string' && !previewContent.startsWith('blob:');

    if (isImage) {
      return (
        <div className="relative max-w-full max-h-[75vh] flex items-center justify-center overflow-hidden rounded-xl border border-surface-container-highest/80 bg-surface-container-lowest/60 p-2">
          <img 
            src={previewContent} 
            alt={previewFile.name} 
            className="max-w-full max-h-[72vh] object-contain rounded-lg shadow-2xl transition-all" 
          />
        </div>
      );
    }

    if (isPDF) {
      return (
        <div className="w-full max-w-5xl h-[75vh] rounded-xl overflow-hidden border border-surface-container-highest shadow-2xl bg-surface-container-lowest">
          <iframe src={previewContent} className="w-full h-full rounded-lg" title="PDF Preview" />
        </div>
      );
    }

    if (isText) {
      return (
        <div className="w-full max-w-4xl h-[75vh] flex flex-col rounded-xl overflow-hidden border border-surface-container-highest bg-surface-container-lowest shadow-2xl">
          <div className="px-4 py-2 bg-surface-container-low border-b border-surface-container-highest flex items-center justify-between">
            <span className="font-label-mono text-caption text-on-surface-variant uppercase">Raw Text Stream</span>
            <span className="font-label-mono text-caption text-on-surface-variant">{formatBytes(previewFile?.size || 0)}</span>
          </div>
          <pre className="flex-1 overflow-auto p-5 text-xs sm:text-sm font-mono leading-relaxed whitespace-pre-wrap text-on-surface selection:bg-primary/30">
            {previewContent}
          </pre>
        </div>
      );
    }
    
    return null;
  };

  return (
    <>
      {/* New Folder Modal */}
      {showNewFolderModal && (
        <div 
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-in fade-in duration-200"
          onClick={() => setShowNewFolderModal(false)}
        >
          <div 
            className="bg-surface-container-low rounded-2xl p-6 w-full max-w-md shadow-2xl border border-surface-container-highest animate-in zoom-in-95 duration-200"
            onClick={e => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-labelledby="new-folder-title"
          >
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-xl bg-secondary-container/20 text-on-secondary-container flex items-center justify-center shrink-0">
                <span className="material-symbols-outlined text-[20px]">create_new_folder</span>
              </div>
              <div>
                <h3 id="new-folder-title" className="font-headline-md text-on-surface font-semibold">New Folder</h3>
                <p className="font-body-sm text-caption text-on-surface-variant">Create a directory to organize your files</p>
              </div>
            </div>

            <input 
              type="text" 
              className="w-full bg-surface-container text-on-surface px-4 py-3 rounded-xl mb-6 border border-outline-variant focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none transition-all font-body-md" 
              placeholder="e.g. Project Assets" 
              value={newFolderName} 
              onChange={e => setNewFolderName(e.target.value)} 
              onKeyDown={e => e.key === 'Enter' && handleCreateFolder()} 
              autoFocus 
            />

            <div className="flex justify-end gap-3">
              <button 
                onClick={() => setShowNewFolderModal(false)} 
                className="px-4 py-2.5 rounded-xl text-on-surface hover:bg-surface-container-highest font-medium text-body-sm transition-colors"
              >
                Cancel
              </button>
              <button 
                onClick={handleCreateFolder} 
                className="px-5 py-2.5 bg-primary text-on-primary hover:brightness-110 rounded-xl font-semibold text-body-sm transition-all shadow-[0_0_12px_rgba(0,229,255,0.25)]"
              >
                Create Folder
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Rename File Modal */}
      {showRenameModal && (
        <div 
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-in fade-in duration-200"
          onClick={() => setShowRenameModal(false)}
        >
          <div 
            className="bg-surface-container-low rounded-2xl p-6 w-full max-w-md shadow-2xl border border-surface-container-highest animate-in zoom-in-95 duration-200"
            onClick={e => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-labelledby="rename-file-title"
          >
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-xl bg-primary-container/20 text-primary flex items-center justify-center shrink-0">
                <span className="material-symbols-outlined text-[20px]">edit</span>
              </div>
              <div>
                <h3 id="rename-file-title" className="font-headline-md text-on-surface font-semibold">Rename Item</h3>
                <p className="font-body-sm text-caption text-on-surface-variant">Update the display name of this item</p>
              </div>
            </div>

            <input 
              type="text" 
              className="w-full bg-surface-container text-on-surface px-4 py-3 rounded-xl mb-6 border border-outline-variant focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none transition-all font-body-md" 
              placeholder="New name" 
              value={newFileName} 
              onChange={e => setNewFileName(e.target.value)} 
              onKeyDown={e => e.key === 'Enter' && executeRename()} 
              autoFocus 
            />

            <div className="flex justify-end gap-3">
              <button 
                onClick={() => setShowRenameModal(false)} 
                className="px-4 py-2.5 rounded-xl text-on-surface hover:bg-surface-container-highest font-medium text-body-sm transition-colors"
              >
                Cancel
              </button>
              <button 
                onClick={executeRename} 
                className="px-5 py-2.5 bg-primary text-on-primary hover:brightness-110 rounded-xl font-semibold text-body-sm transition-all shadow-[0_0_12px_rgba(0,229,255,0.25)]"
              >
                Save Changes
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {showDeleteModal && (
        <div 
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-in fade-in duration-200"
          onClick={() => setShowDeleteModal(false)}
        >
          <div 
            className="bg-surface-container-low rounded-2xl p-6 w-full max-w-md shadow-2xl border border-error/30 animate-in zoom-in-95 duration-200"
            onClick={e => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-labelledby="delete-file-title"
          >
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-xl bg-error/15 text-error flex items-center justify-center shrink-0">
                <span className="material-symbols-outlined text-[20px]">delete_forever</span>
              </div>
              <div>
                <h3 id="delete-file-title" className="font-headline-md text-on-surface font-semibold">Move to Trash?</h3>
                <p className="font-body-sm text-caption text-on-surface-variant">Confirm item removal</p>
              </div>
            </div>

            <p className="text-on-surface-variant font-body-sm mb-6 leading-relaxed bg-surface-container/60 p-3.5 rounded-xl border border-surface-container-highest">
              "<span className="text-on-surface font-medium">{deleteFileTarget?.name}</span>" will be moved to the Trash. You can recover it at any time from the Trash view.
            </p>

            <div className="flex justify-end gap-3">
              <button 
                onClick={() => setShowDeleteModal(false)} 
                className="px-4 py-2.5 rounded-xl text-on-surface hover:bg-surface-container-highest font-medium text-body-sm transition-colors"
              >
                Cancel
              </button>
              <button 
                onClick={executeDeleteFile} 
                className="px-5 py-2.5 bg-error text-white hover:bg-error/90 rounded-xl font-semibold text-body-sm transition-all shadow-md shadow-error/20"
              >
                Move to Trash
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Polished File Preview Modal */}
      {showPreviewModal && previewFile && (
        <div 
          className="fixed inset-0 z-50 flex flex-col bg-surface/90 backdrop-blur-xl animate-in fade-in duration-200" 
          onClick={closePreview}
          role="dialog"
          aria-modal="true"
          aria-label={`Preview: ${previewFile.name}`}
        >
          {/* Preview Navigation Header */}
          <div 
            className="flex items-center justify-between px-6 py-4 bg-surface-container-lowest/80 border-b border-surface-container-highest backdrop-blur-md" 
            onClick={e => e.stopPropagation()}
          >
            <div className="flex items-center gap-3.5 min-w-0">
              <div className="w-10 h-10 rounded-xl bg-primary-container/20 text-primary flex items-center justify-center shrink-0">
                <span className="material-symbols-outlined text-[22px]">
                  {getFileCategoryIcon(previewFile.mimeType).icon}
                </span>
              </div>
              <div className="flex flex-col min-w-0">
                <span className="font-headline-sm text-body-md text-on-surface font-semibold truncate max-w-xs sm:max-w-md lg:max-w-xl">
                  {previewFile.name}
                </span>
                <div className="flex items-center gap-2 mt-0.5">
                  <span className="font-label-mono text-[11px] text-on-surface-variant uppercase bg-surface-container px-2 py-0.5 rounded">
                    {previewFile.mimeType || 'FILE'}
                  </span>
                  {previewFile.size && (
                    <span className="font-metric-mono-lg text-[11px] text-on-surface-variant font-medium">
                      {formatBytes(previewFile.size)}
                    </span>
                  )}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2.5 shrink-0">
              <button 
                onClick={(e) => handleDownload(previewFile._id, previewFile.name, e)} 
                className="px-4 py-2 bg-surface-container hover:bg-surface-container-high border border-surface-container-highest hover:border-primary/40 rounded-xl text-on-surface flex items-center gap-2 font-medium text-body-sm transition-all group"
                title="Download original file"
              >
                <span className="material-symbols-outlined text-[18px] text-primary group-hover:scale-110 transition-transform">download</span> 
                <span className="hidden sm:inline">Download</span>
              </button>
              <button 
                onClick={closePreview} 
                className="w-10 h-10 rounded-xl hover:bg-surface-container-high text-on-surface-variant hover:text-on-surface flex items-center justify-center transition-colors"
                title="Close preview (Esc)"
                aria-label="Close preview"
              >
                <span className="material-symbols-outlined text-[22px]">close</span>
              </button>
            </div>
          </div>

          {/* Preview Viewport Canvas */}
          <div 
            className="flex-1 flex items-center justify-center p-4 sm:p-8 overflow-hidden animate-in zoom-in-95 duration-200" 
            onClick={e => e.stopPropagation()}
          >
            {renderPreviewContent()}
          </div>
        </div>
      )}

      {/* Share Modal Dialog */}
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

