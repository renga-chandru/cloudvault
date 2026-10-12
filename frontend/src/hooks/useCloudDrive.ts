import { useState, useEffect, useRef, useCallback } from 'react';
import axios, { type CancelTokenSource } from 'axios';
import { useAuthStore } from '../store/authStore';
import { useSearchParams } from 'react-router-dom';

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

export function useCloudDrive({ mode = 'overview' }: { mode?: string }) {
  const { user, token } = useAuthStore();
  const firstName = user?.name?.split(' ')[0] || 'User';
  
  const [storage, setStorage] = useState({ totalBytes: 0, breakdown: { documents: 0, images: 0, videos: 0, other: 0 }});
  const [activities, setActivities] = useState<any[]>([]);
  
  const [files, setFiles] = useState<any[]>([]);
  const [folders, setFolders] = useState<any[]>([]);
  
  const [currentFolder, setCurrentFolder] = useState<string | null>(null);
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

  const [uploadTasks, setUploadTasks] = useState<UploadTask[]>([]);
  const [downloadTasks, setDownloadTasks] = useState<DownloadTask[]>([]);
  const [isDragging, setIsDragging] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  
  const [analytics, setAnalytics] = useState<any>(null);
  
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  const [searchParams] = useSearchParams();
  const searchQuery = searchParams.get('q') || '';

  const fetchData = async () => {
    if (!token) return;
    const config = { headers: { Authorization: `Bearer ${token}` } };
    setIsLoading(true);
    try {
      if (mode === 'search') {
        if (!searchQuery) {
          setFiles([]);
          setFolders([]);
        } else {
          const res = await axios.get(`http://localhost:3000/api/search?q=${encodeURIComponent(searchQuery)}`, config);
          setFiles(res.data.files || []);
          setFolders(res.data.folders || []);
        }
      } else if (mode === 'shared' && !currentFolder) {
        const res = await axios.get(`http://localhost:3000/api/shares/shared-with-me`, config);
        setFiles(res.data.files || []);
        setFolders(res.data.folders || []);
      } else if (mode === 'recent') {
        const [activityRes, filesRes] = await Promise.all([
          axios.get('http://localhost:3000/api/activity', config),
          axios.get(`http://localhost:3000/api/files?recent=true`, config)
        ]);
        setActivities(activityRes.data);
        setFiles(filesRes.data);
        setFolders([]);
      } else if (mode === 'favorites') {
        const [filesRes, foldersRes] = await Promise.all([
          axios.get(`http://localhost:3000/api/files?isFavorite=true`, config),
          axios.get(`http://localhost:3000/api/folders?isFavorite=true`, config)
        ]);
        setFiles(filesRes.data);
        setFolders(foldersRes.data);
      } else if (mode === 'trash') {
        const trashRes = await axios.get('http://localhost:3000/api/trash', config);
        setFiles(trashRes.data.files || []);
        setFolders(trashRes.data.folders || []);
      } else if (mode === 'overview') {
        const [storageRes, activityRes, analyticsRes] = await Promise.all([
          axios.get('http://localhost:3000/api/storage/summary', config),
          axios.get('http://localhost:3000/api/activity', config),
          axios.get('http://localhost:3000/api/analytics/dashboard', config)
        ]);
        setStorage(storageRes.data);
        setActivities(activityRes.data);
        setAnalytics(analyticsRes.data);
        setFiles([]);
        setFolders([]);
      } else {
        const [storageRes, activityRes, filesRes, foldersRes] = await Promise.all([
          axios.get('http://localhost:3000/api/storage/summary', config),
          axios.get('http://localhost:3000/api/activity', config),
          axios.get(`http://localhost:3000/api/files?folder=${currentFolder || 'null'}`, config),
          axios.get(`http://localhost:3000/api/folders?parentFolder=${currentFolder || 'null'}`, config)
        ]);
        if (!currentFolder) {
          setStorage(storageRes.data);
          setActivities(activityRes.data);
        }
        setFiles(filesRes.data);
        setFolders(foldersRes.data);
      }
    } catch (err) {
      console.error('Failed to fetch data', err);
    } finally {
      setIsLoading(false);
    }
  };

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

  const processQueue = async (newTasks: UploadTask[]) => {
    // Process all tasks concurrently so simultaneous uploads are accurately supported
    await Promise.all(newTasks.map(async (task) => {
      setUploadTasks(prev => prev.map(t => t.id === task.id ? { ...t, state: 'UPLOADING', progress: 0 } : t));
      
      const formData = new FormData();
      formData.append('file', task.file);
      if (currentFolder) formData.append('folder', currentFolder);

      const cancelSource = axios.CancelToken.source();
      setUploadTasks(prev => prev.map(t => t.id === task.id ? { ...t, cancelSource } : t));

      try {
        await axios.post('http://localhost:3000/api/files/upload', formData, {
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'multipart/form-data'
          },
          cancelToken: cancelSource.token,
          onUploadProgress: (progressEvent) => {
            if (progressEvent.total) {
              const p = Math.round((progressEvent.loaded * 100) / progressEvent.total);
              setUploadTasks(prev => prev.map(t => t.id === task.id ? {
                ...t,
                progress: p,
                bytesTransferred: progressEvent.loaded,
                totalBytes: progressEvent.total,
                state: p === 100 ? 'PROCESSING' : 'UPLOADING'
              } : t));
            } else {
              setUploadTasks(prev => prev.map(t => t.id === task.id ? {
                ...t,
                bytesTransferred: progressEvent.loaded,
                state: 'UPLOADING'
              } : t));
            }
          }
        });
        
        setUploadTasks(prev => prev.map(t => t.id === task.id ? {
          ...t,
          state: 'SUCCESS',
          progress: 100,
          bytesTransferred: t.totalBytes || t.file.size
        } : t));
        fetchData();
      } catch (err: any) {
        if (axios.isCancel(err)) {
          setUploadTasks(prev => prev.map(t => t.id === task.id ? { ...t, state: 'CANCELED' } : t));
        } else {
          setUploadTasks(prev => prev.map(t => t.id === task.id ? { ...t, state: 'ERROR', error: err.response?.data?.message || 'Upload failed' } : t));
        }
      }
    }));

    setTimeout(() => {
      setUploadTasks(prev => prev.filter(t => t.state !== 'SUCCESS' && t.state !== 'CANCELED'));
    }, 4000);
  };

  const addFilesToQueue = (fileList: FileList) => {
    if (!fileList || fileList.length === 0) return;
    const newTasks: UploadTask[] = Array.from(fileList).map(file => ({
      id: Math.random().toString(36).substr(2, 9),
      file,
      progress: 0,
      bytesTransferred: 0,
      totalBytes: file.size,
      state: 'QUEUED'
    }));
    setUploadTasks(prev => [...prev, ...newTasks]);
    processQueue(newTasks);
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
  }, []);

  const cancelUpload = (taskId: string) => {
    setUploadTasks(prev => prev.map(t => {
      if (t.id === taskId && t.cancelSource) {
        t.cancelSource.cancel('Upload canceled by user.');
        return { ...t, state: 'CANCELED' };
      }
      return t;
    }));
  };

  const handleDownload = async (fileId: string, filename: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    const downloadId = Math.random().toString(36).substr(2, 9);
    const cancelSource = axios.CancelToken.source();

    const newTask: DownloadTask = {
      id: downloadId,
      fileId,
      fileName: filename,
      progress: 0,
      bytesTransferred: 0,
      totalBytes: null,
      state: 'DOWNLOADING',
      cancelSource
    };
    setDownloadTasks(prev => [...prev, newTask]);

    try {
      const res = await axios.get(`http://localhost:3000/api/files/${fileId}/download`, {
        headers: { Authorization: `Bearer ${token}` },
        responseType: 'blob',
        cancelToken: cancelSource.token,
        onDownloadProgress: (progressEvent) => {
          const total = progressEvent.total || null;
          const progress = total ? Math.min(100, Math.round((progressEvent.loaded * 100) / total)) : null;
          setDownloadTasks(prev => prev.map(d => d.id === downloadId ? {
            ...d,
            progress,
            bytesTransferred: progressEvent.loaded,
            totalBytes: total,
            state: 'DOWNLOADING'
          } : d));
        }
      });

      setDownloadTasks(prev => prev.map(d => d.id === downloadId ? {
        ...d,
        progress: 100,
        bytesTransferred: d.totalBytes || res.data.size || d.bytesTransferred,
        state: 'SUCCESS'
      } : d));

      const url = window.URL.createObjectURL(new Blob([res.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', filename);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
      fetchData();
    } catch (err: any) {
      if (axios.isCancel(err)) {
        setDownloadTasks(prev => prev.map(d => d.id === downloadId ? { ...d, state: 'CANCELED' } : d));
      } else {
        console.error('Download failed', err);
        setDownloadTasks(prev => prev.map(d => d.id === downloadId ? { ...d, state: 'ERROR', error: err.response?.data?.message || 'Download failed' } : d));
      }
    } finally {
      setTimeout(() => {
        setDownloadTasks(prev => prev.filter(d => d.id !== downloadId));
      }, 4000);
    }
  };

  const cancelDownload = (downloadId: string) => {
    setDownloadTasks(prev => prev.map(d => {
      if (d.id === downloadId && d.cancelSource) {
        d.cancelSource.cancel('Download canceled by user.');
        return { ...d, state: 'CANCELED' };
      }
      return d;
    }));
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
      fetchData();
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
      fetchData();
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
      fetchData();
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
      fetchData();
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
      fetchData();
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
      fetchData();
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
      fetchData();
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
    uploadTasks, downloadTasks, isDragging, isLoading,
    fileInputRef, overallState, overallProgress,
    handleUploadClick, handleFileUpload, handleDragOver, handleDragLeave, handleDrop, cancelUpload, cancelDownload,
    handleDownload, openPreview, closePreview, confirmDeleteFile, executeDeleteFile,
    openRenameModal, executeRename, handleDeleteFolder, handleRestore, handlePermanentDelete,
    handleToggleFavorite, handleCreateFolder, handleOpenFolder, handleNavigateBreadcrumb, toggleSelection,
    formatBytes, calculatePercentage, isAnimating, dashOffset, setActiveMenu
  };
}
