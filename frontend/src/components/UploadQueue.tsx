import React from 'react';

export default function UploadQueue({ drive }: { drive: any }) {
  const { uploadTasks, formatBytes, cancelUpload } = drive;

  if (uploadTasks.length === 0) return null;

  return (
    <div className="mx-2 mt-space-md flex flex-col gap-2">
      <h3 className="font-headline-sm text-body-md text-on-surface">Upload Queue</h3>
      <div className="flex flex-col gap-2">
        {uploadTasks.map((task: any) => (
          <div key={task.id} className="flex items-center justify-between p-3 bg-surface-container-low border border-surface-container-highest rounded-xl animate-in slide-in-from-bottom-2 duration-300">
            <div className="flex items-center gap-3 overflow-hidden flex-1">
              <span className="material-symbols-outlined text-primary text-[20px]">insert_drive_file</span>
              <div className="flex flex-col min-w-0 flex-1">
                <span className="font-headline-sm text-body-sm text-on-surface truncate">{task.file.name}</span>
                <div className="flex items-center gap-2">
                  <span className="font-body-sm text-[11px] text-on-surface-variant">{formatBytes(task.file.size)}</span>
                  {task.state === 'ERROR' && <span className="font-body-sm text-[11px] text-error">{task.error}</span>}
                  {task.state === 'CANCELED' && <span className="font-body-sm text-[11px] text-error">Canceled</span>}
                  {task.state === 'SUCCESS' && <span className="font-body-sm text-[11px] text-primary">Complete</span>}
                  {task.state === 'PROCESSING' && <span className="font-body-sm text-[11px] text-primary">Processing...</span>}
                  {task.state === 'UPLOADING' && <span className="font-body-sm text-[11px] text-on-surface-variant">{task.progress}%</span>}
                </div>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              {task.state === 'UPLOADING' && (
                <>
                  <div className="w-16 h-1.5 bg-surface-container-highest rounded-full overflow-hidden">
                    <div className="h-full bg-primary rounded-full transition-all duration-300" style={{ width: `${task.progress}%` }}></div>
                  </div>
                  <button onClick={() => cancelUpload(task.id)} className="p-1 rounded hover:bg-surface-container-high text-on-surface-variant text-[18px] material-symbols-outlined">cancel</button>
                </>
              )}
              {task.state === 'SUCCESS' && <span className="material-symbols-outlined text-primary text-[20px]">check_circle</span>}
              {task.state === 'ERROR' && <span className="material-symbols-outlined text-error text-[20px]">error</span>}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
