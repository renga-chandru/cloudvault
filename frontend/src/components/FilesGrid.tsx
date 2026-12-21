import React, { useState, useEffect, useRef } from 'react';
import FilesGridSkeleton from './skeletons/FilesGridSkeleton';
import { useSmartLoading } from '../hooks/useSmartLoading';

type ViewMode = 'grid' | 'list';
type SortField = 'name' | 'date' | 'size';
type SortOrder = 'asc' | 'desc';

interface FilesGridProps {
  drive: any;
  emptyState: React.ReactNode;
}

function formatDate(dateStr?: string | Date): string {
  if (!dateStr) return '—';
  try {
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return '—';
    return d.toLocaleDateString(undefined, {
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    });
  } catch {
    return '—';
  }
}

function getFileIcon(name: string, mimeType?: string): { icon: string; colorClass: string; bgClass: string } {
  const mime = (mimeType || '').toLowerCase();
  const ext = name.split('.').pop()?.toLowerCase() || '';

  if (mime.startsWith('image/') || ['png', 'jpg', 'jpeg', 'gif', 'webp', 'svg'].includes(ext)) {
    return { icon: 'image', colorClass: 'text-primary', bgClass: 'bg-primary/10' };
  }
  if (mime === 'application/pdf' || ext === 'pdf') {
    return { icon: 'picture_as_pdf', colorClass: 'text-error', bgClass: 'bg-error/10' };
  }
  if (mime.startsWith('video/') || ['mp4', 'mov', 'avi', 'mkv', 'webm'].includes(ext)) {
    return { icon: 'video_file', colorClass: 'text-secondary', bgClass: 'bg-secondary/10' };
  }
  if (mime.startsWith('audio/') || ['mp3', 'wav', 'ogg', 'm4a', 'flac'].includes(ext)) {
    return { icon: 'audio_file', colorClass: 'text-tertiary-fixed-dim', bgClass: 'bg-tertiary-fixed-dim/10' };
  }
  if (['zip', 'tar', 'gz', 'rar', '7z'].includes(ext) || mime.includes('zip') || mime.includes('compressed')) {
    return { icon: 'folder_zip', colorClass: 'text-amber-400', bgClass: 'bg-amber-400/10' };
  }
  if (['doc', 'docx', 'txt', 'rtf', 'md'].includes(ext) || mime.includes('word') || mime.includes('text/plain')) {
    return { icon: 'description', colorClass: 'text-primary-container', bgClass: 'bg-primary-container/10' };
  }
  if (['xls', 'xlsx', 'csv'].includes(ext) || mime.includes('sheet') || mime.includes('excel')) {
    return { icon: 'table_chart', colorClass: 'text-emerald-400', bgClass: 'bg-emerald-400/10' };
  }
  if (['ppt', 'pptx'].includes(ext) || mime.includes('presentation') || mime.includes('powerpoint')) {
    return { icon: 'slideshow', colorClass: 'text-orange-400', bgClass: 'bg-orange-400/10' };
  }
  if (['js', 'ts', 'jsx', 'tsx', 'json', 'html', 'css', 'py', 'sh', 'sql'].includes(ext)) {
    return { icon: 'code', colorClass: 'text-teal-400', bgClass: 'bg-teal-400/10' };
  }
  return { icon: 'insert_drive_file', colorClass: 'text-primary', bgClass: 'bg-primary/10' };
}

export default function FilesGrid({ drive, emptyState }: FilesGridProps) {
  const {
    folders = [],
    files = [],
    breadcrumbs = [],
    selectedItems = new Set(),
    activeMenu,
    isLoading,
    handleNavigateBreadcrumb,
    handleOpenFolder,
    toggleSelection,
    handleRestore,
    handlePermanentDelete,
    handleDeleteFolder,
    handleToggleFavorite,
    openPreview,
    handleDownload,
    openRenameModal,
    confirmDeleteFile,
    setShareModalTarget,
    setActiveMenu,
    formatBytes,
    mode,
    user
  } = drive;

  // View Mode: persisted in localStorage with 'grid' default
  const [viewMode, setViewMode] = useState<ViewMode>(() => {
    try {
      const saved = localStorage.getItem('cloudvault_view_mode');
      return saved === 'list' || saved === 'grid' ? saved : 'grid';
    } catch {
      return 'grid';
    }
  });

  // Sorting state: scoped to FilesGrid
  const [sortBy, setSortBy] = useState<SortField>('name');
  const [sortOrder, setSortOrder] = useState<SortOrder>('asc');

  const containerRef = useRef<HTMLDivElement>(null);

  // Track folder transitions to guarantee genuine folder navigation renders FilesGridSkeleton
  // rather than displaying stale items from the previous directory while the fetch is in flight.
  const [prevFolder, setPrevFolder] = useState<string | null | undefined>(drive.currentFolder);
  const [isNavigatingFolder, setIsNavigatingFolder] = useState(false);

  if (drive.currentFolder !== prevFolder) {
    setPrevFolder(drive.currentFolder);
    setIsNavigatingFolder(true);
  } else if (!isLoading && isNavigatingFolder) {
    setIsNavigatingFolder(false);
  }

  const handleViewModeChange = (mode: ViewMode) => {
    setViewMode(mode);
    try {
      localStorage.setItem('cloudvault_view_mode', mode);
    } catch {
      // Ignore storage errors in restricted contexts
    }
  };

  const handleToggleSortOrder = () => {
    setSortOrder(prev => (prev === 'asc' ? 'desc' : 'asc'));
  };

  // Close contextual action menu on outside click or Escape key
  useEffect(() => {
    if (!activeMenu) return;

    const handlePointerDown = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      if (!target.closest('[data-menu-container]')) {
        setActiveMenu(null);
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setActiveMenu(null);
      }
    };

    document.addEventListener('pointerdown', handlePointerDown);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [activeMenu, setActiveMenu]);

  // Sort folders
  const sortedFolders = [...folders].sort((a, b) => {
    let cmp = 0;
    if (sortBy === 'name') {
      cmp = a.name.localeCompare(b.name, undefined, { numeric: true, sensitivity: 'base' });
    } else if (sortBy === 'date') {
      const dateA = new Date(a.updatedAt || a.createdAt || 0).getTime();
      const dateB = new Date(b.updatedAt || b.createdAt || 0).getTime();
      cmp = dateA - dateB;
    } else {
      // Folders lack individual size data; maintain name ordering
      cmp = a.name.localeCompare(b.name, undefined, { numeric: true, sensitivity: 'base' });
    }
    return sortOrder === 'asc' ? cmp : -cmp;
  });

  // Sort files
  const sortedFiles = [...files].sort((a, b) => {
    let cmp = 0;
    if (sortBy === 'name') {
      cmp = a.name.localeCompare(b.name, undefined, { numeric: true, sensitivity: 'base' });
    } else if (sortBy === 'date') {
      const dateA = new Date(a.updatedAt || a.createdAt || 0).getTime();
      const dateB = new Date(b.updatedAt || b.createdAt || 0).getTime();
      cmp = dateA - dateB;
    } else if (sortBy === 'size') {
      cmp = (a.size || 0) - (b.size || 0);
    }
    return sortOrder === 'asc' ? cmp : -cmp;
  });

  const totalItems = sortedFolders.length + sortedFiles.length;
  const isBlockingLoading = isLoading && (totalItems === 0 || isNavigatingFolder);
  const showSkeleton = useSmartLoading(isBlockingLoading, {
    immediate: true,
    minVisibleMs: 300
  });

  return (
    <div ref={containerRef} className="flex flex-col gap-5 pb-32">
      {/* Controls Header: Breadcrumbs on Left, Sort & View Mode on Right */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-2 border-b border-border-subtle/40">
        {/* Breadcrumb Trail */}
        <nav aria-label="Breadcrumb navigation" className="flex items-center gap-1.5 overflow-x-auto whitespace-nowrap hide-scrollbar min-w-0 py-1">
          {breadcrumbs.map((crumb: any, index: number) => {
            const isLast = index === breadcrumbs.length - 1;
            return (
              <div key={crumb.id || `root-${index}`} className="flex items-center shrink-0">
                <button
                  type="button"
                  onClick={() => handleNavigateBreadcrumb(index)}
                  className={`font-headline-sm text-body-md transition-colors rounded-lg px-2 py-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                    isLast 
                      ? 'text-on-surface font-semibold pointer-events-none' 
                      : 'text-on-surface-variant hover:text-on-surface hover:bg-surface-container'
                  }`}
                  aria-current={isLast ? 'page' : undefined}
                >
                  {crumb.name}
                </button>
                {!isLast && (
                  <span className="material-symbols-outlined text-on-surface-variant text-[18px] select-none mx-0.5" aria-hidden="true">
                    chevron_right
                  </span>
                )}
              </div>
            );
          })}
        </nav>

        {/* View Switcher & Sort Toolbar */}
        <div className="flex items-center justify-between sm:justify-end gap-2 shrink-0">
          {/* Item Count Metric */}
          <span className="font-label-mono tabular-nums text-caption text-on-surface-variant hidden md:inline-block pr-1 select-none">
            {totalItems} {totalItems === 1 ? 'item' : 'items'}
          </span>

          {/* Refresh Files Action Button */}
          <button
            type="button"
            id="files-refresh-button"
            onClick={() => drive.refresh?.()}
            className="p-1.5 text-on-surface-variant hover:text-on-surface hover:bg-surface-container rounded-lg transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary border border-border-subtle/50 bg-surface-container-low flex items-center justify-center"
            aria-label="Refresh files"
            title="Refresh files"
          >
            <span className={`material-symbols-outlined text-[18px] transition-transform duration-300 ${drive.isRefreshing ? 'animate-spin text-primary' : ''}`}>
              refresh
            </span>
          </button>

          {/* Sort Selector Dropdown */}
          <div className="flex items-center bg-surface-container-low rounded-lg p-0.5 border border-border-subtle/50">
            <label htmlFor="files-sort-select" className="sr-only">Sort files by</label>
            <select
              id="files-sort-select"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortField)}
              className="bg-transparent text-on-surface font-body-sm text-body-sm px-2.5 py-1.5 rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary cursor-pointer border-none"
              aria-label="Sort by"
            >
              <option value="name" className="bg-surface-container text-on-surface">Name</option>
              <option value="date" className="bg-surface-container text-on-surface">Date Modified</option>
              <option value="size" className="bg-surface-container text-on-surface">Size</option>
            </select>

            {/* Asc / Desc Toggle Button */}
            <button
              type="button"
              onClick={handleToggleSortOrder}
              className="p-1.5 text-on-surface-variant hover:text-on-surface hover:bg-surface-container rounded-md transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              aria-label={sortOrder === 'asc' ? 'Sort descending' : 'Sort ascending'}
              title={sortOrder === 'asc' ? 'Sort descending' : 'Sort ascending'}
            >
              <span className="material-symbols-outlined text-[18px]">
                {sortOrder === 'asc' ? 'arrow_upward' : 'arrow_downward'}
              </span>
            </button>
          </div>

          {/* Grid vs List Segmented Switcher */}
          <div 
            className="flex items-center bg-surface-container-low rounded-lg p-0.5 border border-border-subtle/50" 
            role="group" 
            aria-label="File layout view"
          >
            <button
              type="button"
              onClick={() => handleViewModeChange('grid')}
              className={`p-1.5 rounded-md transition-all duration-150 flex items-center justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                viewMode === 'grid'
                  ? 'bg-surface-container-high text-primary shadow-sm'
                  : 'text-on-surface-variant hover:text-on-surface hover:bg-surface-container'
              }`}
              aria-label="Grid view"
              aria-pressed={viewMode === 'grid'}
              title="Grid view"
            >
              <span className="material-symbols-outlined text-[20px]">grid_view</span>
            </button>
            <button
              type="button"
              onClick={() => handleViewModeChange('list')}
              className={`p-1.5 rounded-md transition-all duration-150 flex items-center justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                viewMode === 'list'
                  ? 'bg-surface-container-high text-primary shadow-sm'
                  : 'text-on-surface-variant hover:text-on-surface hover:bg-surface-container'
              }`}
              aria-label="List view"
              aria-pressed={viewMode === 'list'}
              title="List view"
            >
              <span className="material-symbols-outlined text-[20px]">view_list</span>
            </button>
          </div>
        </div>
      </div>

      {/* Main Content Area */}
      {showSkeleton ? (
        <FilesGridSkeleton viewMode={viewMode} isNavigatingFolder={isNavigatingFolder} />
      ) : totalItems === 0 ? (
        emptyState
      ) : (
        <div className={`relative transition-opacity duration-200 ${isLoading ? 'opacity-85 pointer-events-none' : 'opacity-100'}`}>
          {isLoading && (
            <div className="absolute -top-3 left-0 right-0 h-0.5 bg-primary/20 overflow-hidden rounded-full z-10">
              <div className="h-full w-1/3 bg-primary animate-[vaultShimmer_1.4s_ease-in-out_infinite] rounded-full" />
            </div>
          )}
          {viewMode === 'grid' ? (
            /* GRID VIEW LAYOUT */
            <div className="flex flex-col gap-6">
              {/* Folders Section in Grid */}
              {sortedFolders.length > 0 && (
                <section aria-label="Folders">
                  <h2 className="font-headline-sm text-body-sm text-on-surface-variant font-medium mb-3 select-none">
                Folders ({sortedFolders.length})
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3.5">
                {sortedFolders.map((folder: any) => {
                  const isSelected = selectedItems.has(folder._id);
                  const isOwner = folder.owner === user?.id;
                  const isEditor = isOwner || folder.sharePermission === 'editor';

                  return (
                    <div
                      key={folder._id}
                      role="button"
                      tabIndex={0}
                      aria-selected={isSelected}
                      onDoubleClick={() => handleOpenFolder(folder._id, folder.name)}
                      onClick={(e) => toggleSelection(folder._id, e)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') handleOpenFolder(folder._id, folder.name);
                        if (e.key === ' ') {
                          e.preventDefault();
                          toggleSelection(folder._id, e);
                        }
                      }}
                      className={`group relative flex items-center justify-between p-3.5 rounded-xl transition-all duration-150 cursor-pointer select-none border focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                        isSelected
                          ? 'bg-primary-container/15 border-primary/50 shadow-[0_0_12px_rgba(0,229,255,0.15)]'
                          : 'bg-surface-container-low hover:bg-surface-container border-border-subtle/50 hover:border-border-subtle'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0 pr-2">
                        <div className="w-10 h-10 rounded-lg bg-surface-container-high flex items-center justify-center shrink-0 text-primary group-hover:scale-105 transition-transform">
                          <span className="material-symbols-outlined text-[24px]">folder</span>
                        </div>
                        <div className="flex flex-col min-w-0 truncate">
                          <span className="font-headline-sm text-body-md text-on-surface font-semibold truncate">
                            {folder.name}
                          </span>
                          <span className="font-label-mono text-[11px] text-on-surface-variant truncate">
                            {formatDate(folder.updatedAt || folder.createdAt)}
                          </span>
                        </div>
                      </div>

                      {/* Folder Actions */}
                      <div className="flex items-center gap-1 shrink-0" onClick={(e) => e.stopPropagation()}>
                        {mode === 'trash' ? (
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={(e) => handleRestore(folder._id, 'folder', e)}
                              className="p-1.5 rounded-lg hover:bg-surface-container-high text-on-surface-variant hover:text-primary transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                              title="Restore folder"
                              aria-label={`Restore folder ${folder.name}`}
                            >
                              <span className="material-symbols-outlined text-[18px]">restore</span>
                            </button>
                            <button
                              type="button"
                              onClick={(e) => handlePermanentDelete(folder._id, 'folder', e)}
                              className="p-1.5 rounded-lg hover:bg-surface-container-high text-on-surface-variant hover:text-error transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-error"
                              title="Delete permanently"
                              aria-label={`Delete folder ${folder.name} permanently`}
                            >
                              <span className="material-symbols-outlined text-[18px]">delete_forever</span>
                            </button>
                          </div>
                        ) : (
                          <div className="flex items-center gap-0.5">
                            {isOwner && (
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setShareModalTarget({ id: folder._id, type: 'folder', name: folder.name });
                                }}
                                className="p-1.5 rounded-lg text-on-surface-variant hover:text-primary hover:bg-surface-container-high transition-colors opacity-80 group-hover:opacity-100 focus-visible:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                                title="Share folder"
                                aria-label={`Share folder ${folder.name}`}
                              >
                                <span className="material-symbols-outlined text-[18px]">person_add</span>
                              </button>
                            )}
                            {isEditor && (
                              <button
                                type="button"
                                onClick={(e) => handleDeleteFolder(folder._id, e)}
                                className="p-1.5 rounded-lg text-on-surface-variant hover:text-error hover:bg-surface-container-high transition-colors opacity-80 group-hover:opacity-100 focus-visible:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-error"
                                title="Move to trash"
                                aria-label={`Delete folder ${folder.name}`}
                              >
                                <span className="material-symbols-outlined text-[18px]">delete</span>
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          {/* Files Section in Grid */}
          {sortedFiles.length > 0 && (
            <section aria-label="Files">
              <h2 className="font-headline-sm text-body-sm text-on-surface-variant font-medium mb-3 select-none">
                Files ({sortedFiles.length})
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3.5">
                {sortedFiles.map((file: any) => {
                  const isSelected = selectedItems.has(file._id);
                  const isOwner = file.owner === user?.id;
                  const isEditor = isOwner || file.sharePermission === 'editor';
                  const iconInfo = getFileIcon(file.name, file.mimeType);

                  return (
                    <div
                      key={file._id}
                      role="button"
                      tabIndex={0}
                      aria-selected={isSelected}
                      onDoubleClick={(e) => openPreview(file, e)}
                      onClick={(e) => toggleSelection(file._id, e)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') openPreview(file, e);
                        if (e.key === ' ') {
                          e.preventDefault();
                          toggleSelection(file._id, e);
                        }
                      }}
                      className={`group relative flex flex-col justify-between p-3.5 rounded-xl transition-all duration-150 cursor-pointer select-none border focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                        isSelected
                          ? 'bg-primary-container/15 border-primary/50 shadow-[0_0_12px_rgba(0,229,255,0.15)]'
                          : 'bg-surface-container-low hover:bg-surface-container border-border-subtle/50 hover:border-border-subtle'
                      }`}
                    >
                      {/* Top Row: Type Icon & Quick Actions */}
                      <div className="flex items-center justify-between mb-3">
                        <div className={`w-10 h-10 rounded-lg ${iconInfo.bgClass} flex items-center justify-center shrink-0 ${iconInfo.colorClass} group-hover:scale-105 transition-transform`}>
                          <span className="material-symbols-outlined text-[24px]">{iconInfo.icon}</span>
                        </div>

                        <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
                          {mode === 'trash' ? (
                            <>
                              <button
                                type="button"
                                onClick={(e) => handleRestore(file._id, 'file', e)}
                                className="p-1 rounded-md text-on-surface-variant hover:text-primary hover:bg-surface-container-high transition-colors"
                                title="Restore file"
                                aria-label={`Restore file ${file.name}`}
                              >
                                <span className="material-symbols-outlined text-[18px]">restore</span>
                              </button>
                              <button
                                type="button"
                                onClick={(e) => handlePermanentDelete(file._id, 'file', e)}
                                className="p-1 rounded-md text-on-surface-variant hover:text-error hover:bg-surface-container-high transition-colors"
                                title="Delete permanently"
                                aria-label={`Delete file ${file.name} permanently`}
                              >
                                <span className="material-symbols-outlined text-[18px]">delete_forever</span>
                              </button>
                            </>
                          ) : (
                            <>
                              {isOwner && (
                                <button
                                  type="button"
                                  onClick={(e) => handleToggleFavorite(file._id, file.isFavorite, e)}
                                  className={`p-1 rounded-md hover:bg-surface-container-high transition-colors ${
                                    file.isFavorite ? 'text-primary' : 'text-on-surface-variant opacity-60 group-hover:opacity-100'
                                  }`}
                                  title={file.isFavorite ? 'Remove favorite' : 'Add favorite'}
                                  aria-label={file.isFavorite ? `Remove favorite ${file.name}` : `Favorite ${file.name}`}
                                >
                                  <span 
                                    className="material-symbols-outlined text-[18px]"
                                    style={file.isFavorite ? { fontVariationSettings: "'FILL' 1" } : {}}
                                  >
                                    star
                                  </span>
                                </button>
                              )}

                              {/* More Contextual Action Menu */}
                              <div className="relative" data-menu-container>
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setActiveMenu(activeMenu === file._id ? null : file._id);
                                  }}
                                  className="p-1 rounded-md text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high transition-colors"
                                  aria-label={`More actions for ${file.name}`}
                                  aria-haspopup="true"
                                  aria-expanded={activeMenu === file._id}
                                >
                                  <span className="material-symbols-outlined text-[18px]">more_vert</span>
                                </button>

                                {activeMenu === file._id && (
                                  <div 
                                    role="menu"
                                    aria-label="File actions"
                                    className="absolute right-0 mt-1 w-44 bg-surface-container-high rounded-xl shadow-xl z-50 py-1.5 border border-border-subtle animate-in fade-in zoom-in-95 duration-150"
                                  >
                                    <button
                                      type="button"
                                      role="menuitem"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        setActiveMenu(null);
                                        openPreview(file, e);
                                      }}
                                      className="w-full text-left px-3.5 py-2 hover:bg-surface-container text-on-surface flex items-center gap-2.5 font-body-sm text-body-sm transition-colors"
                                    >
                                      <span className="material-symbols-outlined text-[18px] text-on-surface-variant">visibility</span>
                                      Preview
                                    </button>
                                    <button
                                      type="button"
                                      role="menuitem"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        setActiveMenu(null);
                                        handleDownload(file._id, file.name, e, file.size);
                                      }}
                                      className="w-full text-left px-3.5 py-2 hover:bg-surface-container text-on-surface flex items-center gap-2.5 font-body-sm text-body-sm transition-colors"
                                    >
                                      <span className="material-symbols-outlined text-[18px] text-on-surface-variant">download</span>
                                      Download
                                    </button>
                                    
                                    {isEditor && (
                                      <button
                                        type="button"
                                        role="menuitem"
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          setActiveMenu(null);
                                          openRenameModal(file, e);
                                        }}
                                        className="w-full text-left px-3.5 py-2 hover:bg-surface-container text-on-surface flex items-center gap-2.5 font-body-sm text-body-sm transition-colors"
                                      >
                                        <span className="material-symbols-outlined text-[18px] text-on-surface-variant">edit</span>
                                        Rename
                                      </button>
                                    )}
                                    
                                    {isOwner && (
                                      <button
                                        type="button"
                                        role="menuitem"
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          setActiveMenu(null);
                                          setShareModalTarget({ id: file._id, type: 'file', name: file.name });
                                        }}
                                        className="w-full text-left px-3.5 py-2 hover:bg-surface-container text-on-surface flex items-center gap-2.5 font-body-sm text-body-sm transition-colors"
                                      >
                                        <span className="material-symbols-outlined text-[18px] text-on-surface-variant">person_add</span>
                                        Share
                                      </button>
                                    )}

                                    {isEditor && (
                                      <>
                                        <div className="h-px bg-border-subtle my-1"></div>
                                        <button
                                          type="button"
                                          role="menuitem"
                                          onClick={(e) => {
                                            e.stopPropagation();
                                            setActiveMenu(null);
                                            confirmDeleteFile(file, e);
                                          }}
                                          className="w-full text-left px-3.5 py-2 hover:bg-surface-container text-error hover:text-error flex items-center gap-2.5 font-body-sm text-body-sm transition-colors"
                                        >
                                          <span className="material-symbols-outlined text-[18px]">delete</span>
                                          Delete
                                        </button>
                                      </>
                                    )}
                                  </div>
                                )}
                              </div>
                            </>
                          )}
                        </div>
                      </div>

                      {/* File Info */}
                      <div className="flex flex-col min-w-0">
                        <span 
                          className="font-headline-sm text-body-md text-on-surface font-semibold truncate mb-1" 
                          title={file.name}
                        >
                          {file.name}
                        </span>
                        <div className="flex items-center justify-between text-caption text-on-surface-variant font-label-mono">
                          <span>{formatBytes(file.size)}</span>
                          <span>{formatDate(file.updatedAt || file.createdAt)}</span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          )}
        </div>
      ) : (
        /* LIST VIEW LAYOUT */
        <div className="flex flex-col bg-surface-container-low rounded-xl border border-border-subtle/50 overflow-hidden shadow-sm" role="table" aria-label="Files list">
          {/* Table Header */}
          <div className="grid grid-cols-12 px-4 py-2.5 bg-surface-container-high/60 border-b border-border-subtle/50 font-label-mono text-[11px] text-on-surface-variant font-medium select-none" role="row">
            <div className="col-span-7 sm:col-span-6 md:col-span-6 flex items-center" role="columnheader">Name</div>
            <div className="col-span-3 sm:col-span-3 md:col-span-3 hidden sm:flex items-center" role="columnheader">Date Modified</div>
            <div className="col-span-3 sm:col-span-2 md:col-span-2 flex items-center justify-end sm:justify-start" role="columnheader">Size</div>
            <div className="col-span-2 sm:col-span-1 md:col-span-1 flex items-center justify-end" role="columnheader">
              <span className="sr-only">Actions</span>
            </div>
          </div>

          {/* Table Body */}
          <div className="divide-y divide-border-subtle/30" role="rowgroup">
            {/* Folder Rows in List */}
            {sortedFolders.map((folder: any) => {
              const isSelected = selectedItems.has(folder._id);
              const isOwner = folder.owner === user?.id;
              const isEditor = isOwner || folder.sharePermission === 'editor';

              return (
                <div
                  key={folder._id}
                  role="row"
                  tabIndex={0}
                  aria-selected={isSelected}
                  onDoubleClick={() => handleOpenFolder(folder._id, folder.name)}
                  onClick={(e) => toggleSelection(folder._id, e)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') handleOpenFolder(folder._id, folder.name);
                    if (e.key === ' ') {
                      e.preventDefault();
                      toggleSelection(folder._id, e);
                    }
                  }}
                  className={`grid grid-cols-12 px-4 py-3 items-center transition-colors cursor-pointer select-none group focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-primary ${
                    isSelected
                      ? 'bg-primary-container/15 text-primary'
                      : 'hover:bg-surface-container/60'
                  }`}
                >
                  <div className="col-span-7 sm:col-span-6 md:col-span-6 flex items-center gap-3 min-w-0 pr-2" role="cell">
                    <span className="material-symbols-outlined text-[22px] text-primary shrink-0">
                      folder
                    </span>
                    <span className="font-headline-sm text-body-md text-on-surface truncate font-medium">
                      {folder.name}
                    </span>
                  </div>

                  <div className="col-span-3 sm:col-span-3 md:col-span-3 hidden sm:flex items-center font-label-mono text-caption text-on-surface-variant truncate" role="cell">
                    {formatDate(folder.updatedAt || folder.createdAt)}
                  </div>

                  <div className="col-span-3 sm:col-span-2 md:col-span-2 flex items-center justify-end sm:justify-start font-label-mono text-caption text-on-surface-variant" role="cell">
                    —
                  </div>

                  <div className="col-span-2 sm:col-span-1 md:col-span-1 flex items-center justify-end gap-1" role="cell" onClick={(e) => e.stopPropagation()}>
                    {mode === 'trash' ? (
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={(e) => handleRestore(folder._id, 'folder', e)}
                          className="p-1 rounded-md text-on-surface-variant hover:text-primary transition-colors"
                          title="Restore"
                          aria-label={`Restore folder ${folder.name}`}
                        >
                          <span className="material-symbols-outlined text-[18px]">restore</span>
                        </button>
                        <button
                          type="button"
                          onClick={(e) => handlePermanentDelete(folder._id, 'folder', e)}
                          className="p-1 rounded-md text-on-surface-variant hover:text-error transition-colors"
                          title="Delete permanently"
                          aria-label={`Delete folder ${folder.name} permanently`}
                        >
                          <span className="material-symbols-outlined text-[18px]">delete_forever</span>
                        </button>
                      </div>
                    ) : (
                      <div className="flex items-center gap-1">
                        {isOwner && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setShareModalTarget({ id: folder._id, type: 'folder', name: folder.name });
                            }}
                            className="p-1 rounded-md text-on-surface-variant hover:text-primary transition-colors"
                            title="Share"
                            aria-label={`Share folder ${folder.name}`}
                          >
                            <span className="material-symbols-outlined text-[18px]">person_add</span>
                          </button>
                        )}
                        {isEditor && (
                          <button
                            type="button"
                            onClick={(e) => handleDeleteFolder(folder._id, e)}
                            className="p-1 rounded-md text-on-surface-variant hover:text-error transition-colors"
                            title="Delete"
                            aria-label={`Delete folder ${folder.name}`}
                          >
                            <span className="material-symbols-outlined text-[18px]">delete</span>
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}

            {/* File Rows in List */}
            {sortedFiles.map((file: any) => {
              const isSelected = selectedItems.has(file._id);
              const isOwner = file.owner === user?.id;
              const isEditor = isOwner || file.sharePermission === 'editor';
              const iconInfo = getFileIcon(file.name, file.mimeType);

              return (
                <div
                  key={file._id}
                  role="row"
                  tabIndex={0}
                  aria-selected={isSelected}
                  onDoubleClick={(e) => openPreview(file, e)}
                  onClick={(e) => toggleSelection(file._id, e)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') openPreview(file, e);
                    if (e.key === ' ') {
                      e.preventDefault();
                      toggleSelection(file._id, e);
                    }
                  }}
                  className={`grid grid-cols-12 px-4 py-3 items-center transition-colors cursor-pointer select-none group focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-primary ${
                    isSelected
                      ? 'bg-primary-container/15 text-primary'
                      : 'hover:bg-surface-container/60'
                  }`}
                >
                  <div className="col-span-7 sm:col-span-6 md:col-span-6 flex items-center gap-3 min-w-0 pr-2" role="cell">
                    <span className={`material-symbols-outlined text-[22px] ${iconInfo.colorClass} shrink-0`}>
                      {iconInfo.icon}
                    </span>
                    <span className="font-headline-sm text-body-md text-on-surface truncate font-medium" title={file.name}>
                      {file.name}
                    </span>
                  </div>

                  <div className="col-span-3 sm:col-span-3 md:col-span-3 hidden sm:flex items-center font-label-mono text-caption text-on-surface-variant truncate" role="cell">
                    {formatDate(file.updatedAt || file.createdAt)}
                  </div>

                  <div className="col-span-3 sm:col-span-2 md:col-span-2 flex items-center justify-end sm:justify-start font-label-mono text-caption text-on-surface-variant" role="cell">
                    {formatBytes(file.size)}
                  </div>

                  <div className="col-span-2 sm:col-span-1 md:col-span-1 flex items-center justify-end gap-1" role="cell" onClick={(e) => e.stopPropagation()}>
                    {mode === 'trash' ? (
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={(e) => handleRestore(file._id, 'file', e)}
                          className="p-1 rounded-md text-on-surface-variant hover:text-primary transition-colors"
                          title="Restore"
                          aria-label={`Restore file ${file.name}`}
                        >
                          <span className="material-symbols-outlined text-[18px]">restore</span>
                        </button>
                        <button
                          type="button"
                          onClick={(e) => handlePermanentDelete(file._id, 'file', e)}
                          className="p-1 rounded-md text-on-surface-variant hover:text-error transition-colors"
                          title="Delete permanently"
                          aria-label={`Delete file ${file.name} permanently`}
                        >
                          <span className="material-symbols-outlined text-[18px]">delete_forever</span>
                        </button>
                      </div>
                    ) : (
                      <div className="flex items-center gap-0.5">
                        {isOwner && (
                          <button
                            type="button"
                            onClick={(e) => handleToggleFavorite(file._id, file.isFavorite, e)}
                            className={`p-1 rounded-md transition-colors ${
                              file.isFavorite ? 'text-primary' : 'text-on-surface-variant hover:text-on-surface'
                            }`}
                            title={file.isFavorite ? 'Remove favorite' : 'Add favorite'}
                            aria-label={file.isFavorite ? `Remove favorite ${file.name}` : `Favorite ${file.name}`}
                          >
                            <span 
                              className="material-symbols-outlined text-[18px]"
                              style={file.isFavorite ? { fontVariationSettings: "'FILL' 1" } : {}}
                            >
                              star
                            </span>
                          </button>
                        )}

                        {/* More Contextual Action Menu in List */}
                        <div className="relative" data-menu-container>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setActiveMenu(activeMenu === file._id ? null : file._id);
                            }}
                            className="p-1 rounded-md text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high transition-colors"
                            aria-label={`More actions for ${file.name}`}
                            aria-haspopup="true"
                            aria-expanded={activeMenu === file._id}
                          >
                            <span className="material-symbols-outlined text-[18px]">more_vert</span>
                          </button>

                          {activeMenu === file._id && (
                            <div 
                              role="menu"
                              aria-label="File actions"
                              className="absolute right-0 mt-1 w-44 bg-surface-container-high rounded-xl shadow-xl z-50 py-1.5 border border-border-subtle animate-in fade-in zoom-in-95 duration-150"
                            >
                              <button
                                type="button"
                                role="menuitem"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setActiveMenu(null);
                                  openPreview(file, e);
                                }}
                                className="w-full text-left px-3.5 py-2 hover:bg-surface-container text-on-surface flex items-center gap-2.5 font-body-sm text-body-sm transition-colors"
                              >
                                <span className="material-symbols-outlined text-[18px] text-on-surface-variant">visibility</span>
                                Preview
                              </button>
                              <button
                                type="button"
                                role="menuitem"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setActiveMenu(null);
                                  handleDownload(file._id, file.name, e, file.size);
                                }}
                                className="w-full text-left px-3.5 py-2 hover:bg-surface-container text-on-surface flex items-center gap-2.5 font-body-sm text-body-sm transition-colors"
                              >
                                <span className="material-symbols-outlined text-[18px] text-on-surface-variant">download</span>
                                Download
                              </button>
                              
                              {isEditor && (
                                <button
                                  type="button"
                                  role="menuitem"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setActiveMenu(null);
                                    openRenameModal(file, e);
                                  }}
                                  className="w-full text-left px-3.5 py-2 hover:bg-surface-container text-on-surface flex items-center gap-2.5 font-body-sm text-body-sm transition-colors"
                                >
                                  <span className="material-symbols-outlined text-[18px] text-on-surface-variant">edit</span>
                                  Rename
                                </button>
                              )}
                              
                              {isOwner && (
                                <button
                                  type="button"
                                  role="menuitem"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setActiveMenu(null);
                                    setShareModalTarget({ id: file._id, type: 'file', name: file.name });
                                  }}
                                  className="w-full text-left px-3.5 py-2 hover:bg-surface-container text-on-surface flex items-center gap-2.5 font-body-sm text-body-sm transition-colors"
                                >
                                  <span className="material-symbols-outlined text-[18px] text-on-surface-variant">person_add</span>
                                  Share
                                </button>
                              )}

                              {isEditor && (
                                <>
                                  <div className="h-px bg-border-subtle my-1"></div>
                                  <button
                                    type="button"
                                    role="menuitem"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      setActiveMenu(null);
                                      confirmDeleteFile(file, e);
                                    }}
                                    className="w-full text-left px-3.5 py-2 hover:bg-surface-container text-error hover:text-error flex items-center gap-2.5 font-body-sm text-body-sm transition-colors"
                                  >
                                    <span className="material-symbols-outlined text-[18px]">delete</span>
                                    Delete
                                  </button>
                                </>
                              )}
                            </div>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
        </div>
      )}
    </div>
  );
}
