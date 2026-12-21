import React, { useState } from 'react';
import { useTransferStore, type TransferTask } from '../store/transferStore';
import CloudVaultLoader from './CloudVaultLoader';

function formatBytes(bytes: number): string {
  if (!bytes || bytes <= 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(1))} ${sizes[i]}`;
}

export default function ProminentTransferCard() {
  const [renamingTaskId, setRenamingTaskId] = useState<string | null>(null);
  const [customNameInput, setCustomNameInput] = useState('');

  const {
    tasks,
    isProminentCardOpen,
    activeTaskId,
    setIsProminentCardOpen,
    setActiveTaskId,
    cancelTask,
    dismissTask,
    clearCompleted,
    retryTask,
    replaceDuplicate,
    renameDuplicate
  } = useTransferStore();

  if (tasks.length === 0 || !isProminentCardOpen) return null;

  // Find currently selected hero task or default to first active or first task
  const activeTask: TransferTask =
    tasks.find((t) => t.id === activeTaskId) ||
    tasks.find((t) => t.state === 'UPLOADING' || t.state === 'DOWNLOADING') ||
    tasks[0];

  const activeCount = tasks.filter(
    (t) => t.state === 'UPLOADING' || t.state === 'DOWNLOADING' || t.state === 'QUEUED'
  ).length;
  const completedCount = tasks.filter((t) => t.state === 'SUCCESS').length;

  const isUpload = activeTask.transferType === 'upload';
  const isTransferring = activeTask.state === 'UPLOADING' || activeTask.state === 'DOWNLOADING';
  const isCompleted = activeTask.state === 'SUCCESS';
  const isError = activeTask.state === 'ERROR';
  const isCanceled = activeTask.state === 'CANCELED';
  const isDuplicate = isError && (activeTask.isDuplicate || (activeTask.error && activeTask.error.includes('already exists')));

  const loaderStatus = isCompleted ? 'success' : isError ? 'error' : isCanceled ? 'cancelled' : 'loading';

  return (
    <div
      id="prominent-transfer-card"
      className="fixed bottom-5 right-5 z-50 w-[92vw] max-w-[400px] bg-surface-container-low/95 border border-primary/30 rounded-3xl shadow-[0_12px_40px_rgba(0,0,0,0.65),0_0_24px_rgba(0,229,255,0.15)] backdrop-blur-2xl overflow-hidden animate-in slide-in-from-bottom-6 duration-300 select-none"
      role="dialog"
      aria-labelledby="transfer-modal-title"
      aria-live="polite"
    >
      {/* Top Header */}
      <div className="flex items-center justify-between px-5 py-3.5 bg-surface-container/80 border-b border-surface-container-highest/60">
        <div className="flex items-center gap-2.5">
          <div className={`w-2.5 h-2.5 rounded-full ${isDuplicate ? 'bg-warning animate-pulse' : isError ? 'bg-error' : isCompleted ? 'bg-primary' : 'bg-primary animate-pulse'}`} />
          <span id="transfer-modal-title" className="font-headline-sm text-body-sm font-semibold text-on-surface">
            {activeCount > 0
              ? `${isUpload ? 'Uploading' : 'Transferring'} (${activeCount} active)`
              : isDuplicate
              ? 'File Conflict'
              : isError
              ? 'Transfer Alert'
              : 'Transfers Complete'}
          </span>
          <span className="font-label-mono text-caption text-primary bg-primary/10 border border-primary/20 px-2 py-0.5 rounded-full">
            {completedCount}/{tasks.length} done
          </span>
        </div>

        <div className="flex items-center gap-1">
          {completedCount > 0 && activeCount === 0 && (
            <button
              onClick={clearCompleted}
              className="text-caption text-on-surface-variant hover:text-on-surface px-2 py-1 rounded-lg hover:bg-surface-container-highest transition-colors"
              title="Clear completed transfers"
            >
              Clear
            </button>
          )}
          <button
            onClick={() => setIsProminentCardOpen(false)}
            className="w-7 h-7 rounded-lg hover:bg-surface-container-highest text-on-surface-variant hover:text-on-surface flex items-center justify-center transition-colors"
            aria-label="Minimize transfer window"
            title="Minimize"
          >
            <span className="material-symbols-outlined text-[18px]">keyboard_arrow_down</span>
          </button>
        </div>
      </div>

      {/* Concurrent Transfers Tab Bar (when multiple files are active) */}
      {tasks.length > 1 && (
        <div className="flex items-center gap-1.5 px-4 py-2 bg-surface-container-lowest/60 border-b border-surface-container-highest/40 overflow-x-auto scrollbar-none">
          {tasks.map((task, idx) => {
            const isSelected = task.id === activeTask.id;
            return (
              <button
                key={task.id}
                onClick={() => setActiveTaskId(task.id)}
                className={`flex items-center gap-1.5 px-3 py-1 rounded-xl text-caption font-medium transition-all shrink-0 ${
                  isSelected
                    ? 'bg-primary/15 text-primary border border-primary/40 shadow-sm'
                    : 'bg-surface-container text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high border border-transparent'
                }`}
              >
                <span className="truncate max-w-[90px]">{task.fileName}</span>
                <span className="font-metric-mono-lg tabular-nums text-[11px] font-bold">
                  {task.state === 'SUCCESS' ? '✓' : `${task.progress ?? 0}%`}
                </span>
              </button>
            );
          })}
        </div>
      )}

      {/* Prominent Hero Transfer Display */}
      <div className="flex flex-col items-center justify-center p-6 text-center">
        {/* Universal CloudVault Logo Loader with Glowing Neon Cyan Ring and Exact Percentage */}
        <div className="relative mb-3 flex items-center justify-center">
          <CloudVaultLoader
            key={activeTask.id}
            size={84}
            progress={activeTask.progress}
            status={loaderStatus}
            variant="inline"
            showPercentage={true}
          />
        </div>

        {/* File Details */}
        <h3
          className="font-headline-sm text-body-md font-semibold text-on-surface truncate max-w-[320px] px-2 mb-1"
          title={activeTask.fileName}
        >
          {activeTask.fileName}
        </h3>

        {/* Byte Telemetry */}
        <div className="flex items-center gap-2 text-on-surface-variant font-label-mono text-body-sm mb-3">
          {activeTask.totalBytes && activeTask.totalBytes > 0 ? (
            <>
              <span className="tabular-nums">{formatBytes(activeTask.bytesTransferred)}</span>
              <span className="opacity-50">/</span>
              <span className="tabular-nums">{formatBytes(activeTask.totalBytes)}</span>
            </>
          ) : (
            <span className="tabular-nums">{formatBytes(activeTask.bytesTransferred)} transferred</span>
          )}
          {activeTask.speedBps && activeTask.speedBps > 0 && isTransferring && (
            <>
              <span className="opacity-30">•</span>
              <span className="text-primary font-medium tabular-nums">{formatBytes(activeTask.speedBps)}/s</span>
            </>
          )}
        </div>

        {/* Synchronized Linear Progress Bar Indicator */}
        <div 
          className="w-full max-w-[300px] h-1.5 bg-surface-container-highest/80 rounded-full overflow-hidden mb-4 border border-surface-container-highest/40"
          role="progressbar"
          aria-valuenow={activeTask.progress ?? (isCompleted ? 100 : 0)}
          aria-valuemin={0}
          aria-valuemax={100}
        >
          <div 
            className={`h-full rounded-full transition-all duration-300 ease-out ${
              isError 
                ? 'bg-error' 
                : isCompleted 
                ? 'bg-primary' 
                : 'bg-primary shadow-[0_0_8px_rgba(0,210,234,0.40)]'
            }`}
            style={{ 
              width: `${Math.min(100, Math.max(0, activeTask.progress ?? (isCompleted ? 100 : 0)))}%` 
            }}
          />
        </div>

        {/* Status Label / Action Controls */}
        <div className="flex items-center justify-center gap-3 w-full">
          {isTransferring && (
            <button
              onClick={() => cancelTask(activeTask.id)}
              className="px-4 py-1.5 rounded-xl text-body-sm font-medium bg-surface-container hover:bg-error/15 text-on-surface-variant hover:text-error border border-surface-container-highest transition-colors flex items-center gap-1.5"
            >
              <span className="material-symbols-outlined text-[16px]">close</span>
              Cancel {isUpload ? 'Upload' : 'Download'}
            </button>
          )}

          {isCompleted && (
            <div className="flex items-center gap-2">
              <div className="flex items-center gap-1.5 text-primary font-headline-sm text-body-sm font-semibold bg-primary/10 border border-primary/25 px-4 py-1.5 rounded-xl">
                <span className="material-symbols-outlined text-[18px]">check_circle</span>
                {isUpload ? 'Uploaded Successfully' : 'Downloaded Successfully'}
              </div>
              <button
                onClick={() => dismissTask(activeTask.id)}
                className="px-3 py-1.5 rounded-xl text-body-sm font-medium bg-surface-container hover:bg-surface-container-high text-on-surface-variant hover:text-on-surface border border-surface-container-highest transition-colors"
                title="Dismiss from transfers"
              >
                Done
              </button>
            </div>
          )}

          {isError && (
            <div className="flex flex-col items-center gap-2.5 w-full">
              {isDuplicate ? (
                <div className="flex flex-col items-center gap-2.5 w-full">
                  <div className="flex flex-col items-center text-center px-1">
                    <span className="font-headline-sm text-body-sm font-semibold text-warning flex items-center gap-1.5 mb-0.5">
                      <span className="material-symbols-outlined text-[18px]">warning</span>
                      File already exists
                    </span>
                    <p className="font-body-sm text-caption text-on-surface-variant max-w-[290px]">
                      '{activeTask.fileName}' already exists in this folder.
                    </p>
                  </div>

                  {renamingTaskId === activeTask.id ? (
                    <div className="flex flex-col items-center gap-2 w-full max-w-[280px]">
                      <input
                        type="text"
                        value={customNameInput}
                        onChange={(e) => setCustomNameInput(e.target.value)}
                        placeholder="New file name"
                        className="w-full px-3 py-1.5 text-body-sm bg-surface-container-high border border-primary/40 rounded-xl text-on-surface focus:outline-none focus:ring-1 focus:ring-primary"
                        autoFocus
                      />
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => {
                            if (customNameInput.trim()) {
                              renameDuplicate(activeTask.id, customNameInput.trim());
                              setRenamingTaskId(null);
                            }
                          }}
                          className="px-3 py-1 rounded-xl text-caption font-semibold bg-primary text-on-primary hover:bg-primary-hover transition-colors"
                        >
                          Save & Upload
                        </button>
                        <button
                          onClick={() => setRenamingTaskId(null)}
                          className="px-3 py-1 rounded-xl text-caption bg-surface-container text-on-surface-variant hover:text-on-surface transition-colors"
                        >
                          Back
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex items-center justify-center gap-2 flex-wrap">
                      <button
                        onClick={() => replaceDuplicate(activeTask.id)}
                        className="px-3 py-1.5 rounded-xl text-caption font-semibold bg-error/15 text-error hover:bg-error/25 border border-error/30 transition-all flex items-center gap-1"
                        title="Replace existing file in this folder"
                      >
                        <span className="material-symbols-outlined text-[15px]">sync</span>
                        Replace
                      </button>
                      <button
                        onClick={() => {
                          const parts = activeTask.fileName.split('.');
                          const ext = parts.length > 1 ? '.' + parts.pop() : '';
                          const base = parts.join('.');
                          const suggested = `${base} (1)${ext}`;
                          setRenamingTaskId(activeTask.id);
                          setCustomNameInput(suggested);
                        }}
                        className="px-3 py-1.5 rounded-xl text-caption font-semibold bg-primary/15 text-primary hover:bg-primary/25 border border-primary/30 transition-all flex items-center gap-1"
                        title="Rename file and upload"
                      >
                        <span className="material-symbols-outlined text-[15px]">edit</span>
                        Rename
                      </button>
                      <button
                        onClick={() => dismissTask(activeTask.id)}
                        className="px-3 py-1.5 rounded-xl text-caption font-medium bg-surface-container text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high border border-surface-container-highest transition-colors"
                        title="Cancel this upload"
                      >
                        Cancel
                      </button>
                    </div>
                  )}
                </div>
              ) : (
                <>
                  <span className="text-error text-caption font-medium max-w-[280px]">
                    {activeTask.error || 'Transfer failed'}
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => retryTask(activeTask.id)}
                      className="px-3 py-1 rounded-lg text-caption bg-primary/20 text-primary hover:bg-primary/30 border border-primary/30 transition-colors flex items-center gap-1"
                    >
                      <span className="material-symbols-outlined text-[14px]">refresh</span>
                      Retry
                    </button>
                    <button
                      onClick={() => dismissTask(activeTask.id)}
                      className="px-3 py-1 rounded-lg text-caption bg-surface-container text-on-surface-variant hover:text-on-surface transition-colors"
                    >
                      Dismiss
                    </button>
                  </div>
                </>
              )}
            </div>
          )}

          {isCanceled && (
            <span className="text-on-surface-variant text-caption font-medium px-3 py-1 bg-surface-container rounded-lg">
              Transfer cancelled
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
