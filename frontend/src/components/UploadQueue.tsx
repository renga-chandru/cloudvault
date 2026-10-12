import React, { useState } from 'react';

export default function UploadQueue({ drive }: { drive: any }) {
  const { uploadTasks, formatBytes = (b: number) => `${b} B`, cancelUpload } = drive;
  const [isCollapsed, setIsCollapsed] = useState(false);

  if (!uploadTasks || uploadTasks.length === 0) return null;

  const activeCount = uploadTasks.filter(
    (t: any) => t.state === 'UPLOADING' || t.state === 'QUEUED' || t.state === 'PROCESSING'
  ).length;
  const successCount = uploadTasks.filter((t: any) => t.state === 'SUCCESS').length;
  const errorCount = uploadTasks.filter((t: any) => t.state === 'ERROR' || t.state === 'CANCELED').length;

  const getStatusBadge = (state: string, progress: number, errorMsg?: string) => {
    switch (state) {
      case 'QUEUED':
        return <span className="font-label-mono text-[11px] text-on-surface-variant">Queued</span>;
      case 'UPLOADING':
        return <span className="font-metric-mono-lg text-[11px] text-primary font-semibold">{progress}%</span>;
      case 'PROCESSING':
        return <span className="font-label-mono text-[11px] text-[#00F2FE] animate-pulse">Encrypting...</span>;
      case 'SUCCESS':
        return <span className="font-label-mono text-[11px] text-primary">Uploaded</span>;
      case 'ERROR':
        return <span className="font-label-mono text-[11px] text-error truncate max-w-[120px]">{errorMsg || 'Failed'}</span>;
      case 'CANCELED':
        return <span className="font-label-mono text-[11px] text-on-surface-variant">Cancelled</span>;
      default:
        return null;
    }
  };

  const getStatusIcon = (state: string) => {
    switch (state) {
      case 'QUEUED':
        return <span className="material-symbols-outlined text-[18px] text-on-surface-variant">schedule</span>;
      case 'UPLOADING':
        return <span className="material-symbols-outlined text-[18px] text-primary animate-bounce">cloud_upload</span>;
      case 'PROCESSING':
        return <span className="material-symbols-outlined text-[18px] text-[#00F2FE] animate-spin">sync</span>;
      case 'SUCCESS':
        return <span className="material-symbols-outlined text-[18px] text-primary" style={{ fontVariationSettings: "'FILL' 1" }}>check_circle</span>;
      case 'ERROR':
        return <span className="material-symbols-outlined text-[18px] text-error">error</span>;
      case 'CANCELED':
        return <span className="material-symbols-outlined text-[18px] text-on-surface-variant">cancel</span>;
      default:
        return <span className="material-symbols-outlined text-[18px] text-primary">insert_drive_file</span>;
    }
  };

  return (
    <div 
      className="fixed bottom-4 right-4 z-40 w-[calc(100vw-2rem)] sm:w-96 bg-surface-container-low/95 backdrop-blur-xl border border-surface-container-highest shadow-2xl rounded-2xl overflow-hidden animate-in slide-in-from-bottom-4 duration-300"
      role="region"
      aria-label="Upload transfers"
    >
      {/* Floating Header */}
      <div 
        className="flex items-center justify-between px-4 py-3 bg-surface-container border-b border-surface-container-highest/80 cursor-pointer select-none"
        onClick={() => setIsCollapsed(!isCollapsed)}
      >
        <div className="flex items-center gap-2.5">
          <div className="w-7 h-7 rounded-lg bg-primary-container/20 text-primary flex items-center justify-center">
            <span className="material-symbols-outlined text-[16px]">upload_file</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="font-headline-sm text-body-sm text-on-surface font-semibold">
              Uploads
            </span>
            <span className="font-label-mono text-caption text-on-surface-variant bg-surface-container-highest px-2 py-0.5 rounded-full">
              {activeCount > 0 ? `${uploadTasks.length - activeCount}/${uploadTasks.length}` : `${successCount} done`}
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
            aria-label={isCollapsed ? 'Expand upload drawer' : 'Collapse upload drawer'}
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
          {uploadTasks.map((task: any) => {
            const canCancel = task.state === 'UPLOADING' || task.state === 'QUEUED' || task.state === 'PROCESSING';

            return (
              <div 
                key={task.id} 
                className="flex items-center justify-between p-3 gap-3 hover:bg-surface-container/60 transition-colors rounded-xl"
              >
                <div className="flex items-center gap-3 min-w-0 flex-1">
                  <div className="shrink-0">
                    {getStatusIcon(task.state)}
                  </div>
                  <div className="flex flex-col min-w-0 flex-1">
                    <span className="font-headline-sm text-body-sm text-on-surface font-medium truncate" title={task.file.name}>
                      {task.file.name}
                    </span>
                    <div className="flex items-center gap-2 mt-0.5">
                      <span className="font-metric-mono-lg text-[11px] text-on-surface-variant">
                        {formatBytes(task.file.size)}
                      </span>
                      <span className="text-on-surface-variant/40 text-[10px]">•</span>
                      {getStatusBadge(task.state, task.progress, task.error)}
                    </div>

                    {/* Progress Bar for Active Uploads */}
                    {task.state === 'UPLOADING' && (
                      <div className="w-full h-1.5 bg-surface-container-highest rounded-full overflow-hidden mt-1.5">
                        <div 
                          className="h-full bg-primary rounded-full transition-all duration-300 drop-shadow-[0_0_6px_rgba(0,229,255,0.6)]" 
                          style={{ width: `${Math.max(4, task.progress)}%` }}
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
                        cancelUpload(task.id);
                      }} 
                      className="p-1.5 rounded-lg hover:bg-surface-container-highest text-on-surface-variant hover:text-error transition-colors"
                      title="Cancel upload"
                      aria-label={`Cancel upload of ${task.file.name}`}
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

