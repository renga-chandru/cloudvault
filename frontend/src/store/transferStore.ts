import { create } from 'zustand';
import axios, { type CancelTokenSource } from 'axios';

export type TransferType = 'upload' | 'download';
export type TransferState = 'QUEUED' | 'UPLOADING' | 'DOWNLOADING' | 'PROCESSING' | 'SUCCESS' | 'ERROR' | 'CANCELED';

export interface TransferTask {
  id: string;
  transferType: TransferType;
  file?: File;
  fileId?: string;
  folderId?: string | null;
  fileName: string;
  fileSize: number;
  bytesTransferred: number;
  totalBytes: number;
  progress: number; // 0 to 100
  state: TransferState;
  error?: string;
  isDuplicate?: boolean;
  cancelSource?: CancelTokenSource;
  speedBps?: number;
  startedAt?: number;
}

interface TransferStoreState {
  tasks: TransferTask[];
  isProminentCardOpen: boolean;
  activeTaskId: string | null;
  setIsProminentCardOpen: (open: boolean) => void;
  setActiveTaskId: (id: string | null) => void;
  uploadFiles: (files: FileList | File[], folderId?: string | null, onComplete?: () => void) => Promise<void>;
  downloadFile: (file: { id: string; name: string; size?: number }) => Promise<void>;
  retryTask: (id: string) => Promise<void>;
  replaceDuplicate: (id: string, onComplete?: () => void) => Promise<void>;
  renameDuplicate: (id: string, newName: string, onComplete?: () => void) => Promise<void>;
  cancelTask: (id: string) => void;
  dismissTask: (id: string) => void;
  clearCompleted: () => void;
}

export const useTransferStore = create<TransferStoreState>((set, get) => ({
  tasks: [],
  isProminentCardOpen: false,
  activeTaskId: null,

  setIsProminentCardOpen: (open: boolean) => set({ isProminentCardOpen: open }),
  setActiveTaskId: (id: string | null) => set({ activeTaskId: id }),

  uploadFiles: async (filesInput: FileList | File[], folderId: string | null = null, onComplete?: () => void) => {
    const token = localStorage.getItem('token');
    const filesArray = Array.from(filesInput);
    if (filesArray.length === 0) return;

    const newTasks: TransferTask[] = filesArray.map((file) => ({
      id: `up-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`,
      transferType: 'upload',
      file,
      folderId,
      fileName: file.name,
      fileSize: file.size,
      bytesTransferred: 0,
      totalBytes: file.size,
      progress: 0,
      state: 'QUEUED',
      startedAt: Date.now()
    }));

    // Add tasks to store and immediately open the prominent transfer card
    set((state) => ({
      tasks: [...state.tasks, ...newTasks],
      isProminentCardOpen: true,
      activeTaskId: newTasks[0].id
    }));

    // Process all uploads concurrently with independent progress callbacks
    await Promise.all(
      newTasks.map(async (task) => {
        const cancelSource = axios.CancelToken.source();

        set((state) => ({
          tasks: state.tasks.map((t) =>
            t.id === task.id ? { ...t, state: 'UPLOADING', progress: 0, cancelSource } : t
          )
        }));

        const formData = new FormData();
        if (task.file) formData.append('file', task.file);
        if (folderId) formData.append('folder', folderId);

        let lastLoaded = 0;
        let lastTime = Date.now();

        try {
          await axios.post('http://localhost:3000/api/files/upload', formData, {
            headers: {
              Authorization: token ? `Bearer ${token}` : '',
              'Content-Type': 'multipart/form-data'
            },
            cancelToken: cancelSource.token,
            onUploadProgress: (progressEvent) => {
              const loaded = progressEvent.loaded;
              const total = progressEvent.total || task.fileSize || 1;
              const now = Date.now();
              const elapsedSec = (now - lastTime) / 1000;
              let speed = 0;
              if (elapsedSec > 0.3) {
                speed = Math.round((loaded - lastLoaded) / elapsedSec);
                lastLoaded = loaded;
                lastTime = now;
              }

              // Calculate accurate numeric progress strictly based on real loaded/total
              // Keep progress strictly <= 99 while transfer request is in flight
              const rawPercentage = Math.round((loaded * 100) / total);
              const progress = Math.min(99, Math.max(0, rawPercentage));

              set((state) => ({
                tasks: state.tasks.map((t) =>
                  t.id === task.id
                    ? {
                        ...t,
                        bytesTransferred: loaded,
                        totalBytes: total,
                        progress,
                        speedBps: speed > 0 ? speed : t.speedBps
                      }
                    : t
                )
              }));
            }
          });

          // Upload confirmed successful by backend: set to 100% and state to SUCCESS
          set((state) => ({
            tasks: state.tasks.map((t) =>
              t.id === task.id
                ? {
                    ...t,
                    state: 'SUCCESS',
                    progress: 100,
                    bytesTransferred: t.totalBytes
                  }
                : t
            )
          }));

          if (onComplete) onComplete();
        } catch (error: any) {
          if (axios.isCancel(error)) {
            set((state) => ({
              tasks: state.tasks.map((t) =>
                t.id === task.id ? { ...t, state: 'CANCELED', progress: 0 } : t
              )
            }));
          } else {
            const isDuplicate = error.response?.status === 409 || error.response?.data?.code === 'DUPLICATE_FILE';
            const errorMsg = error.response?.data?.message || (isDuplicate ? `File already exists. '${task.fileName}' already exists in this folder.` : 'Upload failed');
            set((state) => ({
              tasks: state.tasks.map((t) =>
                t.id === task.id
                  ? {
                      ...t,
                      state: 'ERROR',
                      error: errorMsg,
                      isDuplicate
                    }
                  : t
              )
            }));
          }
        }
      })
    );
  },

  downloadFile: async (file: { id: string; name: string; size?: number }) => {
    const token = localStorage.getItem('token');
    const cancelSource = axios.CancelToken.source();
    const taskId = `dl-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`;

    const newTask: TransferTask = {
      id: taskId,
      transferType: 'download',
      fileId: file.id,
      fileName: file.name,
      fileSize: file.size || 0,
      bytesTransferred: 0,
      totalBytes: file.size || 0,
      progress: file.size ? 0 : null as any,
      state: 'DOWNLOADING',
      cancelSource,
      startedAt: Date.now()
    };

    set((state) => ({
      tasks: [...state.tasks, newTask],
      isProminentCardOpen: true,
      activeTaskId: taskId
    }));

    let lastLoaded = 0;
    let lastTime = Date.now();

    try {
      const response = await axios.get(`http://localhost:3000/api/files/${file.id}/download`, {
        headers: { Authorization: token ? `Bearer ${token}` : '' },
        responseType: 'blob',
        cancelToken: cancelSource.token,
        onDownloadProgress: (progressEvent) => {
          const loaded = progressEvent.loaded;
          const total = progressEvent.total || file.size || 0;
          const now = Date.now();
          const elapsedSec = (now - lastTime) / 1000;
          let speed = 0;
          if (elapsedSec > 0.3) {
            speed = Math.round((loaded - lastLoaded) / elapsedSec);
            lastLoaded = loaded;
            lastTime = now;
          }

          if (total > 0) {
            const rawPercentage = Math.round((loaded * 100) / total);
            const progress = Math.min(99, Math.max(0, rawPercentage));
            set((state) => ({
              tasks: state.tasks.map((t) =>
                t.id === taskId
                  ? {
                      ...t,
                      bytesTransferred: loaded,
                      totalBytes: total,
                      progress,
                      speedBps: speed > 0 ? speed : t.speedBps
                    }
                  : t
              )
            }));
          } else {
            // Indeterminate download size
            set((state) => ({
              tasks: state.tasks.map((t) =>
                t.id === taskId
                  ? {
                      ...t,
                      bytesTransferred: loaded,
                      progress: null as any,
                      speedBps: speed > 0 ? speed : t.speedBps
                    }
                  : t
              )
            }));
          }
        }
      });

      // Download completed: trigger browser save
      const blob = new Blob([response.data]);
      const downloadUrl = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = downloadUrl;
      link.setAttribute('download', file.name);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(downloadUrl);

      set((state) => ({
        tasks: state.tasks.map((t) =>
          t.id === taskId
            ? { ...t, state: 'SUCCESS', progress: 100, bytesTransferred: t.totalBytes }
            : t
        )
      }));
    } catch (error: any) {
      if (axios.isCancel(error)) {
        set((state) => ({
          tasks: state.tasks.map((t) =>
            t.id === taskId ? { ...t, state: 'CANCELED', progress: 0 } : t
          )
        }));
      } else {
        set((state) => ({
          tasks: state.tasks.map((t) =>
            t.id === taskId
              ? { ...t, state: 'ERROR', error: error.response?.data?.message || 'Download failed' }
              : t
          )
        }));
      }
    }
  },

  retryTask: async (id: string) => {
    const task = get().tasks.find((t) => t.id === id);
    if (!task) return;
    get().dismissTask(id);
    if (task.transferType === 'upload' && task.file) {
      await get().uploadFiles([task.file], task.folderId);
    } else if (task.transferType === 'download' && task.fileId) {
      await get().downloadFile({ id: task.fileId, name: task.fileName, size: task.fileSize });
    }
  },

  replaceDuplicate: async (id: string, onComplete?: () => void) => {
    const task = get().tasks.find((t) => t.id === id);
    if (!task || !task.file) return;

    const token = localStorage.getItem('token');
    const cancelSource = axios.CancelToken.source();

    set((state) => ({
      tasks: state.tasks.map((t) =>
        t.id === id
          ? {
              ...t,
              state: 'UPLOADING',
              progress: 0,
              error: undefined,
              isDuplicate: false,
              cancelSource,
              startedAt: Date.now()
            }
          : t
      )
    }));

    const formData = new FormData();
    formData.append('file', task.file);
    if (task.folderId) formData.append('folder', task.folderId);
    formData.append('name', task.fileName);
    formData.append('replace', 'true');

    let lastLoaded = 0;
    let lastTime = Date.now();

    try {
      await axios.post('http://localhost:3000/api/files/upload', formData, {
        headers: {
          Authorization: token ? `Bearer ${token}` : '',
          'Content-Type': 'multipart/form-data'
        },
        cancelToken: cancelSource.token,
        onUploadProgress: (progressEvent) => {
          const loaded = progressEvent.loaded;
          const total = progressEvent.total || task.fileSize || 1;
          const now = Date.now();
          const elapsedSec = (now - lastTime) / 1000;
          let speed = 0;
          if (elapsedSec > 0.3) {
            speed = Math.round((loaded - lastLoaded) / elapsedSec);
            lastLoaded = loaded;
            lastTime = now;
          }
          const rawPercentage = Math.round((loaded * 100) / total);
          const progress = Math.min(99, Math.max(0, rawPercentage));

          set((state) => ({
            tasks: state.tasks.map((t) =>
              t.id === id
                ? {
                    ...t,
                    bytesTransferred: loaded,
                    totalBytes: total,
                    progress,
                    speedBps: speed > 0 ? speed : t.speedBps
                  }
                : t
            )
          }));
        }
      });

      set((state) => ({
        tasks: state.tasks.map((t) =>
          t.id === id
            ? {
                ...t,
                state: 'SUCCESS',
                progress: 100,
                bytesTransferred: t.totalBytes
              }
            : t
        )
      }));

      if (onComplete) onComplete();
    } catch (error: any) {
      if (axios.isCancel(error)) {
        set((state) => ({
          tasks: state.tasks.map((t) =>
            t.id === id ? { ...t, state: 'CANCELED', progress: 0 } : t
          )
        }));
      } else {
        set((state) => ({
          tasks: state.tasks.map((t) =>
            t.id === id
              ? {
                  ...t,
                  state: 'ERROR',
                  error: error.response?.data?.message || 'Replace upload failed'
                }
              : t
          )
        }));
      }
    }
  },

  renameDuplicate: async (id: string, newName: string, onComplete?: () => void) => {
    const task = get().tasks.find((t) => t.id === id);
    if (!task || !task.file) return;

    const token = localStorage.getItem('token');
    const cancelSource = axios.CancelToken.source();

    set((state) => ({
      tasks: state.tasks.map((t) =>
        t.id === id
          ? {
              ...t,
              fileName: newName,
              state: 'UPLOADING',
              progress: 0,
              error: undefined,
              isDuplicate: false,
              cancelSource,
              startedAt: Date.now()
            }
          : t
      )
    }));

    const formData = new FormData();
    formData.append('file', task.file);
    if (task.folderId) formData.append('folder', task.folderId);
    formData.append('name', newName);

    let lastLoaded = 0;
    let lastTime = Date.now();

    try {
      await axios.post('http://localhost:3000/api/files/upload', formData, {
        headers: {
          Authorization: token ? `Bearer ${token}` : '',
          'Content-Type': 'multipart/form-data'
        },
        cancelToken: cancelSource.token,
        onUploadProgress: (progressEvent) => {
          const loaded = progressEvent.loaded;
          const total = progressEvent.total || task.fileSize || 1;
          const now = Date.now();
          const elapsedSec = (now - lastTime) / 1000;
          let speed = 0;
          if (elapsedSec > 0.3) {
            speed = Math.round((loaded - lastLoaded) / elapsedSec);
            lastLoaded = loaded;
            lastTime = now;
          }
          const rawPercentage = Math.round((loaded * 100) / total);
          const progress = Math.min(99, Math.max(0, rawPercentage));

          set((state) => ({
            tasks: state.tasks.map((t) =>
              t.id === id
                ? {
                    ...t,
                    bytesTransferred: loaded,
                    totalBytes: total,
                    progress,
                    speedBps: speed > 0 ? speed : t.speedBps
                  }
                : t
            )
          }));
        }
      });

      set((state) => ({
        tasks: state.tasks.map((t) =>
          t.id === id
            ? {
                ...t,
                state: 'SUCCESS',
                progress: 100,
                bytesTransferred: t.totalBytes
              }
            : t
        )
      }));

      if (onComplete) onComplete();
    } catch (error: any) {
      if (axios.isCancel(error)) {
        set((state) => ({
          tasks: state.tasks.map((t) =>
            t.id === id ? { ...t, state: 'CANCELED', progress: 0 } : t
          )
        }));
      } else {
        const isDuplicate = error.response?.status === 409 || error.response?.data?.code === 'DUPLICATE_FILE';
        set((state) => ({
          tasks: state.tasks.map((t) =>
            t.id === id
              ? {
                  ...t,
                  state: 'ERROR',
                  error: error.response?.data?.message || (isDuplicate ? `File already exists. '${newName}' already exists in this folder.` : 'Upload failed'),
                  isDuplicate
                }
              : t
          )
        }));
      }
    }
  },

  cancelTask: (id: string) => {
    const task = get().tasks.find((t) => t.id === id);
    if (task && task.cancelSource) {
      task.cancelSource.cancel('Transfer cancelled by user');
    }
    set((state) => ({
      tasks: state.tasks.map((t) =>
        t.id === id ? { ...t, state: 'CANCELED' } : t
      )
    }));
  },

  dismissTask: (id: string) => {
    set((state) => {
      const remaining = state.tasks.filter((t) => t.id !== id);
      const newActive =
        state.activeTaskId === id ? (remaining.length > 0 ? remaining[0].id : null) : state.activeTaskId;
      return {
        tasks: remaining,
        activeTaskId: newActive,
        isProminentCardOpen: remaining.length > 0 ? state.isProminentCardOpen : false
      };
    });
  },

  clearCompleted: () => {
    set((state) => {
      const remaining = state.tasks.filter((t) => t.state === 'UPLOADING' || t.state === 'DOWNLOADING' || t.state === 'QUEUED');
      return {
        tasks: remaining,
        activeTaskId: remaining.length > 0 ? remaining[0].id : null,
        isProminentCardOpen: remaining.length > 0
      };
    });
  }
}));

if (typeof window !== 'undefined') {
  (window as any).__TRANSFER_STORE__ = useTransferStore;
}

