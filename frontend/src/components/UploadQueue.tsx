import React, { useState } from 'react';
import CloudVaultLoader from './CloudVaultLoader';
import { useTransferStore } from '../store/transferStore';

export default function UploadQueue({ drive }: { drive: any }) {
  const { isProminentCardOpen } = useTransferStore();
  const { 
    uploadTasks = [], 
    downloadTasks = [], 
    formatBytes = (b: number) => `${b} B`, 
    cancelUpload, 
    cancelDownload 
  } = drive;
  const [isCollapsed, setIsCollapsed] = useState(false);

  const totalTasks = [...uploadTasks.map((t: any) => ({ ...t, transferType: 'upload' })), ...downloadTasks.map((d: any) => ({ ...d, transferType: 'download' }))];

  if (totalTasks.length === 0 || isProminentCardOpen) return null;

  const activeUploads = uploadTasks.filter(
    (t: any) => t.state === 'UPLOADING' || t.state === 'QUEUED' || t.state === 'PROCESSING'
  ).length;
  const activeDownloads = downloadTasks.filter(
    (d: any) => d.state === 'DOWNLOADING'
  ).length;
  const totalActive = activeUploads + activeDownloads;

  const successCount = totalTasks.filter((t: any) => t.state === 'SUCCESS').length;
  const errorCount = totalTasks.filter((t: any) => t.state === 'ERROR' || t.state === 'CANCELED').length;

  const getTransferHeading = () => {
    if (uploadTasks.length > 0 && downloadTasks.length > 0) return 'Transfers';
    if (downloadTasks.length > 0) return 'Downloads';
    return 'Uploads';
  };

  const getStatusBadge = (task: any) => {
    switch (task.state) {
      case 'QUEUED':
        return <span className="font-label-mono text-[11px] text-on-surface-variant">Queued</span>;
      case 'UPLOADING':
      case 'DOWNLOADING':
        return (
          <span className="font-metric-mono-lg text-[11px] text-primary font-semibold">
            {task.progress !== null && task.progress !== undefined ? `${task.progress}%` : 'Transferring...'}
          </span>
        );
      case 'PROCESSING':
        return <span className="font-label-mono text-[11px] text-[#00F2FE] animate-pulse">Encrypting...</span>;
      case 'SUCCESS':
        return <span className="font-label-mono text-[11px] text-primary">Completed</span>;
      case 'ERROR':
        return <span className="font-label-mono text-[11px] text-error truncate max-w-[120px]">{task.error || 'Failed'}</span>;
      case 'CANCELED':
        return <span className="font-label-mono text-[11px] text-on-surface-variant">Cancelled</span>;
      default:
        return null;
    }
  };

  return (
    <div 
      className="fixed bottom-4 right-4 z-40 w-[calc(100vw-2rem)] sm:w-96 bg-surface-container-low/95 backdrop-blur-xl border border-surface-container-highest shadow-2xl rounded-2xl overflow-hidden animate-in slide-in-from-bottom-4 duration-300"
      role="region"
      aria-label="File transfers"
    >
      {/* Floating Header */}
      <div 
        className="flex items-center justify-between px-4 py-3 bg-surface-container border-b border-surface-container-highest/80 cursor-pointer select-none"
        onClick={() => setIsCollapsed(!isCollapsed)}
      >
        <div className="flex items-center gap-2.5">
          <div className="w-7 h-7 rounded-lg bg-primary-container/20 text-primary flex items-center justify-center">
            <span className="material-symbols-outlined text-[16px]">sync_alt</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="font-headline-sm text-body-sm text-on-surface font-semibold">
              {getTransferHeading()}
            </span>
            <span className="font-label-mono text-caption text-on-surface-variant bg-surface-container-highest px-2 py-0.5 rounded-full">
              {totalActive > 0 ? `${totalTasks.length - totalActive}/${totalTasks.length}` : `${successCount} done`}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-1">
          {errorCount > 0 && (
            <span className="font-label-mono text-[11px] text-error px-1.5 py-0.5 rounded bg-error/10 border border-error/20 mr-1">
              {errorCount} failed
            </span>
          )}
          <button 
            type="button"
            className="w-8 h-8 rounded-lg hover:bg-surface-container-highest text-on-surface-variant hover:text-on-surface flex items-center justify-center transition-colors"
            aria-label={isCollapsed ? 'Expand transfer drawer' : 'Collapse transfer drawer'}
          >
            <span className="material-symbols-outlined text-[20px]">
              {isCollapsed ? 'keyboard_arrow_up' : 'keyboard_arrow_down'}
            </span>
          </button>
        </div>
      </div>

      {/* Task List (Expandable) */}
      {!isCollapsed && (
        <div className="flex flex-col max-h-72 overflow-y-auto divide-y divide-surface-container-highest/40 p-1">
          {totalTasks.map((task: any) => {
            const isUpload = task.transferType === 'upload';
            const fileName = isUpload ? task.file?.name : task.fileName;
            const fileSize = isUpload ? task.file?.size : (task.totalBytes || 0);
            const isActive = task.state === 'UPLOADING' || task.state === 'DOWNLOADING';
            const isProcessing = task.state === 'PROCESSING';
            const canCancel = isActive || task.state === 'QUEUED' || isProcessing;

            return (
              <div 
                key={task.id} 
                className="flex items-center justify-between p-3 gap-3 hover:bg-surface-container/60 transition-colors rounded-xl"
              >
                <div className="flex items-center gap-3 min-w-0 flex-1">
                  {/* Task Indicator: Universal CloudVaultLoader during active transfer */}
                  <div className="shrink-0 flex items-center justify-center w-9 h-9">
                    {isActive ? (
                      <CloudVaultLoader 
                        size={34} 
                        progress={task.progress} 
                        status="loading"
                        showPercentage={false}
                      />
                    ) : isProcessing ? (
                      <CloudVaultLoader 
                        size={34} 
                        progress={null} 
                        status="loading"
                        showPercentage={false}
                      />
                    ) : task.state === 'SUCCESS' ? (
                      <div className="w-8 h-8 rounded-full bg-primary/10 text-primary flex items-center justify-center">
                        <span className="material-symbols-outlined text-[18px]" style={{ fontVariationSettings: "'FILL' 1" }}>
                          check_circle
                        </span>
                      </div>
                    ) : task.state === 'ERROR' ? (
                      <div className="w-8 h-8 rounded-full bg-error/10 text-error flex items-center justify-center">
                        <span className="material-symbols-outlined text-[18px]">error</span>
                      </div>
                    ) : task.state === 'CANCELED' ? (
                      <div className="w-8 h-8 rounded-full bg-surface-container-highest text-on-surface-variant flex items-center justify-center">
                        <span className="material-symbols-outlined text-[18px]">cancel</span>
                      </div>
                    ) : (
                      <div className="w-8 h-8 rounded-full bg-surface-container text-on-surface-variant flex items-center justify-center">
                        <span className="material-symbols-outlined text-[18px]">schedule</span>
                      </div>
                    )}
                  </div>

                  <div className="flex flex-col min-w-0 flex-1">
                    <span className="font-headline-sm text-body-sm text-on-surface font-medium truncate" title={fileName}>
                      {fileName}
                    </span>
                    <div className="flex items-center gap-2 mt-0.5">
                      <span className="font-label-mono text-[10px] uppercase text-on-surface-variant/80 px-1 py-0.2 rounded bg-surface-container">
                        {isUpload ? 'Upload' : 'Download'}
                      </span>
                      {fileSize > 0 && (
                        <span className="font-metric-mono-lg text-[11px] text-on-surface-variant">
                          {formatBytes(fileSize)}
                        </span>
                      )}
                      <span className="text-on-surface-variant/40 text-[10px]">•</span>
                      {getStatusBadge(task)}
                    </div>

                    {/* Progress Bar for Active Transfers */}
                    {isActive && task.progress !== null && (
                      <div className="w-full h-1.5 bg-surface-container-highest rounded-full overflow-hidden mt-1.5">
                        <div 
                          className="h-full bg-primary rounded-full transition-all duration-200 drop-shadow-[0_0_6px_rgba(0,229,255,0.6)]" 
                          style={{ width: `${Math.max(4, Math.min(100, task.progress))}%` }}
                        />
                      </div>
                    )}
                  </div>
                </div>

                {/* Cancel Trigger */}
                <div className="shrink-0 flex items-center pl-2">
                  {canCancel && (
                    <button 
                      onClick={(e) => {
                        e.stopPropagation();
                        if (isUpload) {
                          cancelUpload(task.id);
                        } else if (cancelDownload) {
                          cancelDownload(task.id);
                        }
                      }} 
                      className="p-1.5 rounded-lg hover:bg-surface-container-highest text-on-surface-variant hover:text-error transition-colors"
                      title={`Cancel ${isUpload ? 'upload' : 'download'}`}
                      aria-label={`Cancel transfer of ${fileName}`}
                    >
                      <span className="material-symbols-outlined text-[18px]">close</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
