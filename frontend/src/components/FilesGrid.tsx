import React from 'react';
import CloudVaultLoader from './CloudVaultLoader';

export default function FilesGrid({ drive, emptyState }: { drive: any, emptyState: React.ReactNode }) {
  const {
    folders, files, breadcrumbs, selectedItems, activeMenu, isLoading,
    handleNavigateBreadcrumb, handleUploadClick, handleOpenFolder, toggleSelection,
    handleRestore, handlePermanentDelete, handleDeleteFolder, handleToggleFavorite,
    openPreview, handleDownload, openRenameModal, confirmDeleteFile,
    setShareModalTarget, setActiveMenu, formatBytes, mode, user
  } = drive;

  return (
    <div className="flex flex-col gap-space-md pb-[150px]">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-space-sm overflow-x-auto whitespace-nowrap hide-scrollbar max-w-full">
          {breadcrumbs.map((crumb: any, index: number) => (
            <div key={crumb.id || 'root'} className="flex items-center shrink-0">
              <button onClick={() => handleNavigateBreadcrumb(index)} className={`font-headline-md text-headline-md hover:text-primary transition-colors ${index === breadcrumbs.length - 1 ? 'text-on-surface' : 'text-on-surface-variant'}`}>{crumb.name}</button>
              {index < breadcrumbs.length - 1 && <span className="material-symbols-outlined text-on-surface-variant mx-2 text-[20px]">chevron_right</span>}
            </div>
          ))}
        </div>
      </div>

      {isLoading ? (
        <div className="flex justify-center p-12">
          <CloudVaultLoader size={64} />
        </div>
      ) : folders.length === 0 && files.length === 0 ? (
        emptyState
      ) : (
        <div className="flex flex-col gap-2">
          {folders.map((folder: any) => (
            <div key={folder._id} onDoubleClick={() => handleOpenFolder(folder._id, folder.name)} onClick={(e) => toggleSelection(folder._id, e)} className={`flex items-center justify-between p-4 rounded-xl transition-colors cursor-pointer select-none group ${selectedItems.has(folder._id) ? 'bg-primary-container/20 border-primary/30 border' : 'bg-surface-container-low hover:bg-surface-container border border-transparent'}`}>
              <div className="flex items-center gap-4">
                <span className="material-symbols-outlined text-on-surface-variant group-hover:text-primary text-[24px] transition-colors">folder</span>
                <span className="font-headline-sm text-body-md text-on-surface">{folder.name}</span>
              </div>
              {mode === 'trash' ? (
                <div className="flex items-center gap-2">
                  <button onClick={(e) => handleRestore(folder._id, 'folder', e)} className="p-2 rounded-lg hover:bg-surface-container-high text-on-surface-variant hover:text-primary transition-colors text-sm font-medium">Restore</button>
                  <button onClick={(e) => handlePermanentDelete(folder._id, 'folder', e)} className="p-2 rounded-lg hover:bg-surface-container-high text-on-surface-variant hover:text-error transition-colors text-sm font-medium">Delete</button>
                </div>
              ) : (
                <div className="flex items-center gap-2">
                  {folder.owner === user?.id && (
                    <button onClick={(e) => { e.stopPropagation(); setShareModalTarget({ id: folder._id, type: 'folder', name: folder.name }); }} className="p-2 rounded-full hover:bg-surface-container-high text-on-surface-variant hover:text-primary transition-colors">
                      <span className="material-symbols-outlined text-[20px]">person_add</span>
                    </button>
                  )}
                  {(folder.owner === user?.id || folder.sharePermission === 'editor') && (
                    <button onClick={(e) => handleDeleteFolder(folder._id, e)} className="p-2 rounded-full hover:bg-surface-container-high text-on-surface-variant hover:text-error transition-colors"><span className="material-symbols-outlined text-[20px]">delete</span></button>
                  )}
                </div>
              )}
            </div>
          ))}
          
          {files.map((file: any) => (
            <div key={file._id} onDoubleClick={(e) => openPreview(file, e)} onClick={(e) => toggleSelection(file._id, e)} className={`flex items-center justify-between p-4 rounded-xl transition-colors cursor-pointer select-none ${selectedItems.has(file._id) ? 'bg-primary-container/20 border-primary/30 border' : 'bg-surface-container-low hover:bg-surface-container border border-transparent'}`}>
              <div className="flex items-center gap-4">
                <span className="material-symbols-outlined text-primary text-[24px]">insert_drive_file</span>
                <div className="flex flex-col">
                  <span className="font-headline-sm text-body-md text-on-surface">{file.name}</span>
                  <span className="font-body-sm text-caption text-on-surface-variant">{formatBytes(file.size)}</span>
                </div>
              </div>
              <div className="flex gap-2 items-center">
                {mode === 'trash' ? (
                  <>
                    <button onClick={(e) => handleRestore(file._id, 'file', e)} className="p-2 rounded-lg hover:bg-surface-container-high text-on-surface-variant hover:text-primary transition-colors text-sm font-medium">Restore</button>
                    <button onClick={(e) => handlePermanentDelete(file._id, 'file', e)} className="p-2 rounded-lg hover:bg-surface-container-high text-on-surface-variant hover:text-error transition-colors text-sm font-medium">Delete</button>
                  </>
                ) : (
                  <>
                    {file.owner === user?.id && (
                      <button onClick={(e) => handleToggleFavorite(file._id, file.isFavorite, e)} className={`p-2 rounded-full hover:bg-surface-container-high transition-colors ${file.isFavorite ? 'text-primary' : 'text-on-surface-variant'}`}>
                        <span className="material-symbols-outlined text-[20px]" style={file.isFavorite ? {fontVariationSettings: "'FILL' 1"} : {}}>star</span>
                      </button>
                    )}
                    <div className="relative">
                      <button onClick={(e) => { e.stopPropagation(); setActiveMenu(activeMenu === file._id ? null : file._id); }} className="p-2 rounded-full hover:bg-surface-container-high text-on-surface-variant transition-colors">
                        <span className="material-symbols-outlined text-[20px]">more_vert</span>
                      </button>
                      {activeMenu === file._id && (
                        <div className="absolute right-0 mt-2 w-48 bg-surface-container-high rounded-xl shadow-lg z-50 py-2 border border-surface-container-highest animate-in fade-in zoom-in duration-200">
                          <button onClick={(e) => { e.stopPropagation(); setActiveMenu(null); openPreview(file, e); }} className="w-full text-left px-4 py-2 hover:bg-surface-container text-on-surface flex items-center gap-3 font-body-sm transition-colors"><span className="material-symbols-outlined text-[18px]">visibility</span> Preview</button>
                          <button onClick={(e) => { e.stopPropagation(); setActiveMenu(null); handleDownload(file._id, file.name, e); }} className="w-full text-left px-4 py-2 hover:bg-surface-container text-on-surface flex items-center gap-3 font-body-sm transition-colors"><span className="material-symbols-outlined text-[18px]">download</span> Download</button>
                          
                          {(file.owner === user?.id || file.sharePermission === 'editor') && (
                            <button onClick={(e) => { e.stopPropagation(); setActiveMenu(null); openRenameModal(file, e); }} className="w-full text-left px-4 py-2 hover:bg-surface-container text-on-surface flex items-center gap-3 font-body-sm transition-colors"><span className="material-symbols-outlined text-[18px]">edit</span> Rename</button>
                          )}
                          
                          {file.owner === user?.id && (
                            <button onClick={(e) => { e.stopPropagation(); setActiveMenu(null); setShareModalTarget({ id: file._id, type: 'file', name: file.name }); }} className="w-full text-left px-4 py-2 hover:bg-surface-container text-on-surface flex items-center gap-3 font-body-sm transition-colors"><span className="material-symbols-outlined text-[18px]">person_add</span> Share</button>
                          )}

                          {(file.owner === user?.id || file.sharePermission === 'editor') && (
                            <>
                              <div className="h-px bg-surface-container-highest my-1"></div>
                              <button onClick={(e) => { e.stopPropagation(); setActiveMenu(null); confirmDeleteFile(file, e); }} className="w-full text-left px-4 py-2 hover:bg-surface-container hover:text-error text-error flex items-center gap-3 font-body-sm transition-colors"><span className="material-symbols-outlined text-[18px]">delete</span> Delete</button>
                            </>
                          )}
                        </div>
                      )}
                    </div>
                  </>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
