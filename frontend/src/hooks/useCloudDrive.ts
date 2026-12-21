import { useState, useEffect, useRef, useCallback } from 'react';
import axios, { type CancelTokenSource } from 'axios';
import { useAuthStore } from '../store/authStore';
import { useSearchParams } from 'react-router-dom';
import { useTransferStore } from '../store/transferStore';

export type UploadState = 'IDLE' | 'QUEUED' | 'UPLOADING' | 'PROCESSING' | 'SUCCESS' | 'ERROR' | 'CANCELED';

export interface UploadTask {
  id: string;
  file: File;
  progress: number;
  bytesTransferred?: number;
  totalBytes?: number;
  state: UploadState;
  error?: string;
  cancelSource?: CancelTokenSource;
}

export type DownloadState = 'DOWNLOADING' | 'SUCCESS' | 'ERROR' | 'CANCELED';

export interface DownloadTask {
  id: string;
  fileId: string;
  fileName: string;
  progress: number | null;
  bytesTransferred: number;
  totalBytes: number | null;
  state: DownloadState;
  error?: string;
  cancelSource?: CancelTokenSource;
}

export interface Breadcrumb {
  id: string | null;
  name: string;
}

// In-memory session cache to eliminate menu-switching loaders across sidebar destinations
interface DriveCache {
  storage: { totalBytes: number; breakdown: { documents: number; images: number; videos: number; other: number } } | null;
  activities: any[] | null;
  analytics: any | null;
  dataByMode: Record<string, { files: any[]; folders: any[] }>;
}

let driveCache: DriveCache = {
  storage: null,
  activities: null,
  analytics: null,
  dataByMode: {}
};

export function clearDriveCache() {
  driveCache = {
    storage: null,
    activities: null,
    analytics: null,
    dataByMode: {}
  };
}

function getCacheKey(mode: string, folder: string | null, searchQuery: string): string {
  if (mode === 'search') return `search:${searchQuery}`;
  if (mode === 'overview') return 'overview';
  if (mode === 'recent') return 'recent';
  if (mode === 'favorites') return 'favorites';
  if (mode === 'trash') return 'trash';
  if (mode === 'storage') return 'storage';
  return `${mode}:${folder || 'root'}`;
}

export function useCloudDrive({ mode = 'overview' }: { mode?: string }) {
  const { user, token } = useAuthStore();
  const firstName = user?.name?.split(' ')[0] || user?.email?.split('@')[0] || 'there';
  const [searchParams] = useSearchParams();
  const searchQuery = searchParams.get('q') || '';
  
  const [currentFolder, setCurrentFolder] = useState<string | null>(null);

  // Check if we have cached data for the initial mount of this mode
  const initialKey = getCacheKey(mode, null, searchQuery);
  const cachedModeData = driveCache.dataByMode[initialKey];
  const hasCachedData = mode === 'overview'
    ? driveCache.analytics !== null
    : mode === 'storage'
    ? driveCache.storage !== null
    : cachedModeData !== undefined;

  const [storage, setStorage] = useState(() => driveCache.storage || { totalBytes: 0, breakdown: { documents: 0, images: 0, videos: 0, other: 0 }});
  const [activities, setActivities] = useState<any[]>(() => driveCache.activities || []);
  const [analytics, setAnalytics] = useState<any>(() => driveCache.analytics || null);
  
  const [files, setFiles] = useState<any[]>(() => cachedModeData?.files || []);
  const [folders, setFolders] = useState<any[]>(() => cachedModeData?.folders || []);
  const [breadcrumbs, setBreadcrumbs] = useState<Breadcrumb[]>([{ id: null, name: 'My Cloud' }]);
  
  const [selectedItems, setSelectedItems] = useState<Set<string>>(new Set());
  const [activeMenu, setActiveMenu] = useState<string | null>(null);
  
  const [showNewFolderModal, setShowNewFolderModal] = useState(false);
  const [newFolderName, setNewFolderName] = useState('');
  
  const [showRenameModal, setShowRenameModal] = useState(false);
  const [renameFileTarget, setRenameFileTarget] = useState<any>(null);
  const [newFileName, setNewFileName] = useState('');
  
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleteFileTarget, setDeleteFileTarget] = useState<any>(null);
  
  const [showPreviewModal, setShowPreviewModal] = useState(false);
  const [previewFile, setPreviewFile] = useState<any>(null);
  const [previewContent, setPreviewContent] = useState<any>(null);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [previewError, setPreviewError] = useState(false);

  const [shareModalTarget, setShareModalTarget] = useState<{ id: string, type: 'file' | 'folder', name: string } | null>(null);

  const transferTasks = useTransferStore((s) => s.tasks);
  const uploadTasks: UploadTask[] = transferTasks
    .filter((t) => t.transferType === 'upload')
    .map((t) => ({
      id: t.id,
      file: t.file || (new File([], t.fileName) as any),
      progress: t.progress ?? 0,
      bytesTransferred: t.bytesTransferred,
      totalBytes: t.totalBytes,
      state: t.state as UploadState,
      error: t.error,
      cancelSource: t.cancelSource
    }));
  const downloadTasks: DownloadTask[] = transferTasks
    .filter((t) => t.transferType === 'download')
    .map((t) => ({
      id: t.id,
      fileId: t.fileId || '',
      fileName: t.fileName,
      progress: t.progress,
      bytesTransferred: t.bytesTransferred,
      totalBytes: t.totalBytes,
      state: t.state as DownloadState,
      error: t.error,
      cancelSource: t.cancelSource
    }));
  const [isDragging, setIsDragging] = useState(false);
  
  // Start with isLoading = false if we already have cached data, eliminating menu-switching loaders
  const [isLoading, setIsLoading] = useState(() => !hasCachedData);
  const [isRefreshing, setIsRefreshing] = useState(false);
  
  const fileInputRef = useRef<HTMLInputElement>(null);
  const activeFetchKeyRef = useRef('');

  const invalidateCaches = () => {
    driveCache.dataByMode = {};
    driveCache.storage = null;
    driveCache.analytics = null;
    driveCache.activities = null;
  };

  const fetchData = async (isManualRefresh = false, isBackground = false) => {
    if (!token) return;
    const config = { headers: { Authorization: `Bearer ${token}` } };
    const currentKey = getCacheKey(mode, currentFolder, searchQuery);
    activeFetchKeyRef.current = currentKey;
    const hasData = mode === 'overview'
      ? driveCache.analytics !== null
      : mode === 'storage'
      ? driveCache.storage !== null
      : driveCache.dataByMode[currentKey] !== undefined;

    // Only activate blocking loading state if no cached data exists for this view
    // Background and manual refresh NEVER block the UI or trigger skeletons
    if (!hasData && !isBackground && !isManualRefresh) {
      setIsLoading(true);
    }
    if (isBackground || isManualRefresh) {
      setIsRefreshing(true);
    }
    try {
      if (mode === 'search') {
        if (!searchQuery) {
          driveCache.dataByMode[currentKey] = { files: [], folders: [] };
          if (activeFetchKeyRef.current === currentKey) {
            setFiles([]);
            setFolders([]);
          }
        } else {
          const res = await axios.get(`http://localhost:3000/api/search?q=${encodeURIComponent(searchQuery)}`, config);
          const f = res.data.files || [];
          const fo = res.data.folders || [];
          driveCache.dataByMode[currentKey] = { files: f, folders: fo };
          if (activeFetchKeyRef.current === currentKey) {
            setFiles(f);
            setFolders(fo);
          }
        }
      } else if (mode === 'shared' && !currentFolder) {
        const res = await axios.get(`http://localhost:3000/api/shares/shared-with-me`, config);
        const f = res.data.files || [];
        const fo = res.data.folders || [];
        driveCache.dataByMode[currentKey] = { files: f, folders: fo };
        if (activeFetchKeyRef.current === currentKey) {
          setFiles(f);
          setFolders(fo);
        }
      } else if (mode === 'recent') {
        const [activityRes, filesRes] = await Promise.all([
          axios.get('http://localhost:3000/api/activity', config),
          axios.get(`http://localhost:3000/api/files?recent=true`, config)
        ]);
        driveCache.activities = activityRes.data;
        driveCache.dataByMode[currentKey] = { files: filesRes.data, folders: [] };
        if (activeFetchKeyRef.current === currentKey) {
          setActivities(activityRes.data);
          setFiles(filesRes.data);
          setFolders([]);
        }
      } else if (mode === 'favorites') {
        const [filesRes, foldersRes] = await Promise.all([
          axios.get(`http://localhost:3000/api/files?isFavorite=true`, config),
          axios.get(`http://localhost:3000/api/folders?isFavorite=true`, config)
        ]);
        driveCache.dataByMode[currentKey] = { files: filesRes.data, folders: foldersRes.data };
        if (activeFetchKeyRef.current === currentKey) {
          setFiles(filesRes.data);
          setFolders(foldersRes.data);
        }
      } else if (mode === 'trash') {
        const trashRes = await axios.get('http://localhost:3000/api/trash', config);
        const f = trashRes.data.files || [];
        const fo = trashRes.data.folders || [];
        driveCache.dataByMode[currentKey] = { files: f, folders: fo };
        if (activeFetchKeyRef.current === currentKey) {
          setFiles(f);
          setFolders(fo);
        }
      } else if (mode === 'overview') {
        const [storageRes, activityRes, analyticsRes] = await Promise.all([
          axios.get('http://localhost:3000/api/storage/summary', config),
          axios.get('http://localhost:3000/api/activity', config),
          axios.get('http://localhost:3000/api/analytics/dashboard', config)
        ]);
        driveCache.storage = storageRes.data;
        driveCache.activities = activityRes.data;
        driveCache.analytics = analyticsRes.data;
        driveCache.dataByMode[currentKey] = { files: [], folders: [] };
        if (activeFetchKeyRef.current === currentKey) {
          setStorage(storageRes.data);
          setActivities(activityRes.data);
          setAnalytics(analyticsRes.data);
          setFiles([]);
          setFolders([]);
        }
      } else {
        const [storageRes, activityRes, filesRes, foldersRes] = await Promise.all([
          axios.get('http://localhost:3000/api/storage/summary', config),
          axios.get('http://localhost:3000/api/activity', config),
          axios.get(`http://localhost:3000/api/files?folder=${currentFolder || 'null'}`, config),
          axios.get(`http://localhost:3000/api/folders?parentFolder=${currentFolder || 'null'}`, config)
        ]);
        if (!currentFolder) {
          driveCache.storage = storageRes.data;
          driveCache.activities = activityRes.data;
        }
        driveCache.dataByMode[currentKey] = { files: filesRes.data, folders: foldersRes.data };
        if (activeFetchKeyRef.current === currentKey) {
          if (!currentFolder) {
            setStorage(storageRes.data);
            setActivities(activityRes.data);
          }
          setFiles(filesRes.data);
          setFolders(foldersRes.data);
        }
      }
    } catch (err) {
      console.error('Failed to fetch data', err);
    } finally {
      if (activeFetchKeyRef.current === currentKey) {
        setIsLoading(false);
        setIsRefreshing(false);
      }
    }
  };

  const refresh = useCallback(async () => {
    setIsRefreshing(true);
    await fetchData(false, true);
    setIsRefreshing(false);
  }, [mode, currentFolder, searchQuery, token]);

  useEffect(() => {
    const handleGlobalRefresh = () => {
      refresh();
    };
    window.addEventListener('cloudvault-refresh', handleGlobalRefresh);
    return () => window.removeEventListener('cloudvault-refresh', handleGlobalRefresh);
  }, [refresh]);

  useEffect(() => {
    fetchData();
    setSelectedItems(new Set()); 
    setActiveMenu(null);
    
    // Reset to root when changing modes
    setCurrentFolder(null);
    let rootName = 'My Cloud';
    if (mode === 'search') rootName = `Search results for "${searchQuery}"`;
    if (mode === 'recent') rootName = 'Recent';
    if (mode === 'favorites') rootName = 'Favorites';
    if (mode === 'trash') rootName = 'Trash';
    if (mode === 'shared') rootName = 'Shared with me';
    setBreadcrumbs([{ id: null, name: rootName }]);
  }, [token, mode, searchQuery]);

  useEffect(() => {
    if (mode === 'overview' || mode === 'files' || mode === 'shared') {
      const folderKey = getCacheKey(mode, currentFolder, searchQuery);
      const cached = driveCache.dataByMode[folderKey];
      if (cached) {
        setFiles(cached.files);
        setFolders(cached.folders);
        setIsLoading(false);
      }
      fetchData();
    }
  }, [currentFolder]);

  useEffect(() => {
    const handleGlobalClick = () => setActiveMenu(null);
    document.addEventListener('click', handleGlobalClick);
    return () => document.removeEventListener('click', handleGlobalClick);
  }, []);

  let overallState: UploadState = 'IDLE';
  if (uploadTasks.some(t => t.state === 'ERROR')) overallState = 'ERROR';
  if (uploadTasks.some(t => t.state === 'SUCCESS')) overallState = 'SUCCESS';
  if (uploadTasks.some(t => t.state === 'QUEUED')) overallState = 'QUEUED';
  if (uploadTasks.some(t => t.state === 'PROCESSING')) overallState = 'PROCESSING';
  if (uploadTasks.some(t => t.state === 'UPLOADING')) overallState = 'UPLOADING';
  if (isDragging) overallState = 'QUEUED';

  const activeTasks = uploadTasks.filter(t => t.state === 'UPLOADING' || t.state === 'PROCESSING' || t.state === 'QUEUED');
  let overallProgress = 0;
  if (activeTasks.length > 0) {
    overallProgress = activeTasks.reduce((acc, t) => acc + t.progress, 0) / activeTasks.length;
  }

  const handleUploadClick = () => {
    fileInputRef.current?.click();
  };

  const addFilesToQueue = (fileList: FileList | File[]) => {
    if (!fileList || (fileList as any).length === 0) return;
    useTransferStore.getState().uploadFiles(fileList, currentFolder, () => {
      fetchData(false, true);
    });
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) addFilesToQueue(e.target.files);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleDragOver = useCallback((e: React.DragEvent) => { e.preventDefault(); e.stopPropagation(); setIsDragging(true); }, []);
  const handleDragLeave = useCallback((e: React.DragEvent) => { e.preventDefault(); e.stopPropagation(); setIsDragging(false); }, []);
  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault(); e.stopPropagation(); setIsDragging(false);
    if (e.dataTransfer.files) addFilesToQueue(e.dataTransfer.files);
  }, [currentFolder]);

  const cancelUpload = (taskId: string) => {
    useTransferStore.getState().cancelTask(taskId);
  };

  const handleDownload = async (fileId: string, filename: string, e?: React.MouseEvent, fileSize?: number) => {
    if (e) e.stopPropagation();
    const foundFile = files.find((f: any) => f._id === fileId);
    const size = fileSize || foundFile?.size;
    await useTransferStore.getState().downloadFile({ id: fileId, name: filename, size });
  };

  const cancelDownload = (downloadId: string) => {
    useTransferStore.getState().cancelTask(downloadId);
  };

  const openPreview = async (file: any, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    setPreviewFile(file);
    setShowPreviewModal(true);
    setPreviewLoading(true);
    setPreviewError(false);
    setPreviewContent(null);

    const isImage = file.mimeType.startsWith('image/');
    const isPDF = file.mimeType === 'application/pdf';
    const isText = ['text/plain', 'application/json', 'text/csv', 'text/markdown'].includes(file.mimeType);

    if (isImage || isPDF || isText) {
      try {
        const res = await axios.get(`http://localhost:3000/api/files/${file._id}/download?preview=true`, {
          headers: { Authorization: `Bearer ${token}` },
          responseType: isText ? 'text' : 'blob'
        });
        if (isText) {
          setPreviewContent(res.data);
        } else {
          setPreviewContent(window.URL.createObjectURL(new Blob([res.data])));
        }
        fetchData();
      } catch (err) {
        setPreviewError(true);
      } finally {
        setPreviewLoading(false);
      }
    } else {
      setPreviewLoading(false);
    }
  };

  const closePreview = () => {
    setShowPreviewModal(false);
    if (previewContent && typeof previewContent === 'string' && previewContent.startsWith('blob:')) {
      window.URL.revokeObjectURL(previewContent);
    }
    setPreviewContent(null);
    setPreviewFile(null);
  };

  const confirmDeleteFile = (file: any, e: React.MouseEvent) => {
    e.stopPropagation();
    setDeleteFileTarget(file);
    setShowDeleteModal(true);
  };

  const executeDeleteFile = async () => {
    if (!deleteFileTarget) return;
    try {
      await axios.delete(`http://localhost:3000/api/files/${deleteFileTarget._id}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setShowDeleteModal(false);
      setDeleteFileTarget(null);
      fetchData(false, true);
    } catch (err) {
      alert('Failed to delete file');
    }
  };

  const openRenameModal = (file: any, e: React.MouseEvent) => {
    e.stopPropagation();
    setRenameFileTarget(file);
    setNewFileName(file.name);
    setShowRenameModal(true);
  };

  const executeRename = async () => {
    const name = newFileName.trim();
    if (!name || !renameFileTarget) return;
    try {
      await axios.patch(`http://localhost:3000/api/files/${renameFileTarget._id}`, { name }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setShowRenameModal(false);
      setRenameFileTarget(null);
      fetchData(false, true);
    } catch (err: any) {
      alert(err.response?.data?.message || 'Failed to rename file');
    }
  };

  const handleDeleteFolder = async (folderId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!confirm('Are you sure you want to move this folder to trash?')) return;
    try {
      await axios.delete(`http://localhost:3000/api/folders/${folderId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      fetchData(false, true);
    } catch (err) {
      alert('Failed to delete folder');
    }
  };

  const handleRestore = async (id: string, type: 'file' | 'folder', e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      await axios.patch(`http://localhost:3000/api/${type}s/${id}/restore`, {}, {
        headers: { Authorization: `Bearer ${token}` }
      });
      fetchData(false, true);
    } catch (err) {
      alert(`Failed to restore ${type}`);
    }
  };

  const handlePermanentDelete = async (id: string, type: 'file' | 'folder', e: React.MouseEvent) => {
    e.stopPropagation();
    if (!confirm(`Permanently delete this ${type}? This cannot be undone.`)) return;
    try {
      await axios.delete(`http://localhost:3000/api/${type}s/${id}/permanent`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      fetchData(false, true);
    } catch (err) {
      alert(`Failed to permanently delete ${type}`);
    }
  };

  const handleToggleFavorite = async (fileId: string, isFavorite: boolean, e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      await axios.patch(`http://localhost:3000/api/files/${fileId}`, { isFavorite: !isFavorite }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      fetchData(false, true);
    } catch (err) {}
  };

  const handleCreateFolder = async () => {
    const name = newFolderName.trim();
    if (!name) return;
    try {
      await axios.post('http://localhost:3000/api/folders', { name, parentFolder: currentFolder }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setNewFolderName('');
      setShowNewFolderModal(false);
      fetchData(false, true);
    } catch (err: any) {
      alert(err.response?.data?.message || 'Failed to create folder');
    }
  };

  const handleOpenFolder = (folderId: string, folderName: string) => {
    if (mode !== 'overview' && mode !== 'files' && mode !== 'search' && mode !== 'shared') {
      return;
    }
    setCurrentFolder(folderId);
    setBreadcrumbs(prev => [...prev, { id: folderId, name: folderName }]);
  };

  const handleNavigateBreadcrumb = (index: number) => {
    const target = breadcrumbs[index];
    setCurrentFolder(target.id);
    setBreadcrumbs(prev => prev.slice(0, index + 1));
  };

  const toggleSelection = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setSelectedItems(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });
  };

  const formatBytes = (bytes: number) => {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
  };

  const calculatePercentage = (bytes: number) => {
    return Math.min(100, Math.round((bytes / 5368709120) * 100));
  };

  const isAnimating = overallState === 'UPLOADING' || overallState === 'PROCESSING';
  const dashOffset = 490 - (490 * overallProgress) / 100;

  return {
    mode, analytics,
    user, firstName, token, storage, activities, files, folders,
    currentFolder, breadcrumbs, selectedItems, activeMenu,
    showNewFolderModal, setShowNewFolderModal, newFolderName, setNewFolderName,
    showRenameModal, setShowRenameModal, renameFileTarget, newFileName, setNewFileName,
    showDeleteModal, setShowDeleteModal, deleteFileTarget,
    showPreviewModal, setShowPreviewModal, previewFile, previewContent, previewLoading, previewError,
    shareModalTarget, setShareModalTarget,
    uploadTasks, downloadTasks, isDragging, isLoading, isRefreshing,
    fileInputRef, overallState, overallProgress,
    handleUploadClick, handleFileUpload, handleDragOver, handleDragLeave, handleDrop, cancelUpload, cancelDownload,
    handleDownload, openPreview, closePreview, confirmDeleteFile, executeDeleteFile,
    openRenameModal, executeRename, handleDeleteFolder, handleRestore, handlePermanentDelete,
    handleToggleFavorite, handleCreateFolder, handleOpenFolder, handleNavigateBreadcrumb, toggleSelection,
    formatBytes, calculatePercentage, isAnimating, dashOffset, setActiveMenu, refresh
  };
}
