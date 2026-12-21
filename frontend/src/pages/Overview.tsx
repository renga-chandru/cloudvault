import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useCloudDrive } from '../hooks/useCloudDrive';
import CloudDriveModals from '../components/CloudDriveModals';
import UploadQueue from '../components/UploadQueue';
import OverviewSkeleton from '../components/skeletons/OverviewSkeleton';
import { useSmartLoading } from '../hooks/useSmartLoading';

function getRelativeTime(dateStr: string, currentTime: number): string {
  if (!dateStr) return '';
  const date = new Date(dateStr).getTime();
  if (isNaN(date)) return '';
  const diffMs = currentTime - date;
  const diffMins = Math.round(diffMs / 60000);
  const diffHours = Math.round(diffMs / 3600000);
  const diffDays = Math.round(diffMs / 86400000);

  if (diffMins < 1) return 'Just now';
  if (diffMins < 60) return `${diffMins}m ago`;
  if (diffHours < 24) return `${diffHours}h ago`;
  return `${diffDays}d ago`;
}

import { getTimeGreeting } from '../utils/greeting';

export default function Overview({ mode = 'overview' }: { mode?: string }) {
  const drive = useCloudDrive({ mode });
  const [currentTime] = useState(() => Date.now());
  const [isMounted, setIsMounted] = useState(false);
  const [greeting, setGreeting] = useState(() => getTimeGreeting());

  useEffect(() => {
    const timer = setTimeout(() => setIsMounted(true), 60);
    return () => clearTimeout(timer);
  }, []);

  // Update greeting dynamically if the dashboard crosses greeting boundaries while open
  useEffect(() => {
    const update = () => setGreeting(getTimeGreeting());
    update();
    const interval = setInterval(update, 30000);
    return () => clearInterval(interval);
  }, []);

  const {
    firstName, storage, activities, analytics, isLoading,
    setShowNewFolderModal, isDragging, overallState, overallProgress,
    handleUploadClick, handleFileUpload, handleDragOver, handleDragLeave, handleDrop,
    formatBytes, calculatePercentage, isAnimating, dashOffset, fileInputRef
  } = drive;

  const isBlockingLoading = isLoading && !analytics;
  const showSkeleton = useSmartLoading(isBlockingLoading, {
    immediate: true,
    minVisibleMs: 300
  });

  if (showSkeleton && !analytics) {
    return <OverviewSkeleton greeting={greeting} firstName={firstName} />;
  }

  if (!analytics && !isLoading) {
    return (
      <div className="flex-1 flex items-center justify-center min-h-[60vh]">
        <div className="text-center p-8 bg-surface-container-low rounded-2xl border border-error/20 max-w-md">
          <div className="w-14 h-14 rounded-full bg-error/10 text-error flex items-center justify-center mx-auto mb-4">
            <span className="material-symbols-outlined text-[32px]">error</span>
          </div>
          <h3 className="font-headline-sm text-on-surface mb-2">Unable to load analytics</h3>
          <p className="font-body-sm text-on-surface-variant mb-6">Unable to connect to your CloudVault storage telemetry. Please refresh the page.</p>
          <button 
            type="button"
            id="overview-retry-refresh"
            onClick={() => drive.refresh()} 
            className="px-5 py-2.5 bg-primary-container text-on-primary-container hover:bg-primary hover:text-on-primary rounded-xl font-semibold text-body-sm transition-all shadow-sm flex items-center justify-center gap-2 mx-auto"
          >
            <span className={`material-symbols-outlined text-[18px] ${drive.isRefreshing ? 'animate-spin' : ''}`}>
              refresh
            </span>
            <span>Refresh Dashboard</span>
          </button>
        </div>
      </div>
    );
  }

  const totalBytes = storage?.totalBytes ?? 0;
  const storagePercentage = calculatePercentage(totalBytes);

  const breakdownItems = [
    { label: 'Documents', size: storage?.breakdown?.documents ?? 0, color: 'bg-primary', icon: 'description', textClass: 'text-primary' },
    { label: 'Images', size: storage?.breakdown?.images ?? 0, color: 'bg-accent-sky', icon: 'image', textClass: 'text-accent-sky' },
    { label: 'Videos', size: storage?.breakdown?.videos ?? 0, color: 'bg-secondary', icon: 'movie', textClass: 'text-secondary' },
    { label: 'Other', size: storage?.breakdown?.other ?? 0, color: 'bg-slate-400', icon: 'folder_zip', textClass: 'text-slate-400' }
  ];

  const actionIcons: Record<string, { icon: string, color: string }> = {
    upload: { icon: 'cloud_upload', color: 'text-primary' },
    download: { icon: 'cloud_download', color: 'text-secondary' },
    rename: { icon: 'edit', color: 'text-[#00F2FE]' },
    delete: { icon: 'delete', color: 'text-error' },
    restore: { icon: 'restore', color: 'text-primary' },
    share: { icon: 'person_add', color: 'text-[#A78BFA]' },
    create_folder: { icon: 'create_new_folder', color: 'text-on-surface' },
  };

  return (
    <div 
      onDragOver={handleDragOver} onDragLeave={handleDragLeave} onDrop={handleDrop}
      className={`min-h-full transition-colors duration-300 pb-20 ${isDragging ? 'bg-primary-container/10 border-2 border-dashed border-primary rounded-2xl' : 'border-2 border-transparent'}`}
    >
      {/* Header */}
      <div className="flex flex-col gap-1 mb-6 p-2">
        <h1 className="font-headline-xl text-headline-xl text-on-surface tracking-tight mt-4 animate-in slide-in-from-left-4 duration-500">
          {greeting}, {firstName}
        </h1>
        <p className="font-body-md text-body-md text-on-surface-variant animate-in slide-in-from-left-4 duration-500 delay-100">
          Here is what is happening with your CloudVault storage space.
        </p>
      </div>

      {isLoading && (
        <div className="mx-2 mb-3 h-0.5 bg-primary/20 overflow-hidden rounded-full z-10" role="progressbar" aria-label="Refreshing dashboard telemetry...">
          <div className="h-full w-1/3 bg-primary animate-[vaultShimmer_1.4s_ease-in-out_infinite] rounded-full" />
        </div>
      )}

      <UploadQueue drive={drive} />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-space-md mx-2">
        {/* Storage Telemetry Orbit Card */}
        <div className="lg:col-span-4 bg-surface-container-low rounded-2xl p-space-lg shadow-lg border border-surface-container-highest flex flex-col items-center justify-between relative overflow-hidden animate-in zoom-in-95 duration-500">
          <div className="absolute -top-32 -left-20 w-80 h-80 rounded-full bg-secondary-container/10 blur-[80px] pointer-events-none"></div>
          <div className="absolute -bottom-24 -right-16 w-72 h-72 rounded-full bg-primary-container/10 blur-[72px] pointer-events-none"></div>
          
          <div className="w-full flex items-center justify-between mb-4 relative z-10">
            <h3 className="font-headline-sm text-body-md text-on-surface font-semibold tracking-tight">Storage Capacity</h3>
            <span className="font-label-mono tabular-nums text-caption text-primary px-2.5 py-0.5 rounded-full bg-primary/10 border border-primary/20 font-medium">
              5 GB Max
            </span>
          </div>
          
          <div className="relative w-64 h-64 flex items-center justify-center shrink-0 my-2 z-10">
            <svg className="w-full h-full transform -rotate-90 absolute" viewBox="0 0 200 200" aria-hidden="true">
              {/* Outer telemetry orbit */}
              <ellipse 
                className={`origin-center stroke-primary/30 stroke-[1px] ${isAnimating ? 'animate-[spin_4s_linear_infinite]' : 'transform rotate-45'} ${overallState === 'PROCESSING' ? 'animate-[spin_1.5s_linear_infinite] stroke-primary/70' : ''}`} 
                cx="100" cy="100" fill="none" rx="92" ry="46" strokeDasharray="4 6"
              />
              {/* Background circular track */}
              <circle className="text-surface-container-high transition-all duration-500" cx="100" cy="100" fill="none" r="78" stroke="currentColor" strokeWidth={isAnimating ? 6 : 10} />
              {/* Active Cyan Progress Stroke */}
              <circle 
                className={`text-primary transition-all duration-1000 ease-out ${overallState === 'SUCCESS' ? 'text-[#00d2ea]' : ''} drop-shadow-[0_0_8px_rgba(0,210,234,0.35)]`} 
                cx="100" cy="100" fill="none" r="78" stroke="currentColor" 
                strokeWidth={isAnimating || overallState === 'SUCCESS' ? 8 : 10} 
                strokeDasharray="490" 
                strokeDashoffset={isAnimating ? dashOffset : (overallState === 'SUCCESS' ? 0 : (!isMounted ? 490 : 490 - (490 * (storagePercentage / 100))))} 
                strokeLinecap="round"
              />
            </svg>
            
            <div className="absolute inset-0 flex flex-col items-center justify-center text-center z-10 select-none">
              {overallState === 'IDLE' ? (
                <>
                  <span className="font-metric-mono-lg tabular-nums text-[44px] text-primary font-bold leading-none tracking-tight transition-all drop-shadow-[0_0_8px_rgba(0,210,234,0.25)]">
                    {storagePercentage}%
                  </span>
                  <span className="font-label-mono text-caption text-on-surface-variant tracking-widest uppercase mt-2">
                    Used
                  </span>
                </>
              ) : (
                <div className={`flex flex-col items-center justify-center transition-all duration-500 ${overallState === 'SUCCESS' ? 'scale-110' : 'scale-100'}`}>
                  <img src="/assets/logo.svg" alt="CloudVault Core" className={`w-14 h-14 mb-2 ${overallState === 'PROCESSING' ? 'animate-pulse' : ''} ${overallState === 'QUEUED' || isDragging ? 'opacity-80 scale-105' : ''}`} />
                  <span className="font-label-mono text-caption text-primary font-bold tracking-wider uppercase">
                    {isDragging ? 'Drop Files' : overallState}
                  </span>
                  {overallState === 'UPLOADING' && (
                    <span className="font-metric-mono-lg tabular-nums text-headline-sm text-on-surface mt-1">
                      {Math.round(overallProgress)}%
                    </span>
                  )}
                </div>
              )}
            </div>
          </div>
          
          <div className="w-full relative z-10 mt-3 bg-surface-container/60 border border-surface-container-highest py-3 px-4 rounded-xl flex items-center justify-between">
            <span className="font-body-sm text-on-surface-variant">Allocated</span>
            <div className="flex items-center gap-1.5">
              <span className="font-metric-mono-lg tabular-nums text-body-md text-on-surface font-semibold">{formatBytes(totalBytes)}</span>
              <span className="font-body-sm text-on-surface-variant">/ 5.0 GB</span>
            </div>
          </div>
        </div>

        {/* Right Section: Statistics & Storage Breakdown */}
        <div className="lg:col-span-8 flex flex-col gap-space-md">
          {/* Quick Stats Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-space-md">
            <Link 
              to="/files" 
              className="bg-surface-container-low rounded-2xl p-space-md shadow-sm border border-surface-container-highest flex flex-col justify-between relative overflow-hidden group hover:-translate-y-0.5 hover:border-primary/40 transition-all duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              aria-label="View all files"
            >
              <div className="w-10 h-10 rounded-xl bg-primary-container/20 text-primary flex items-center justify-center mb-3 group-hover:scale-105 transition-transform">
                <span className="material-symbols-outlined text-[20px]">insert_drive_file</span>
              </div>
              <div>
                <span className="font-metric-mono-lg tabular-nums text-headline-lg text-on-surface font-bold leading-none block">{analytics?.files || 0}</span>
                <span className="font-label-mono text-caption text-on-surface-variant uppercase tracking-wider mt-1 block">Total Files</span>
              </div>
              <div className="absolute -bottom-6 -right-6 w-20 h-20 bg-primary/5 rounded-full blur-xl group-hover:bg-primary/10 transition-colors"></div>
            </Link>
            
            <Link 
              to="/files" 
              className="bg-surface-container-low rounded-2xl p-space-md shadow-sm border border-surface-container-highest flex flex-col justify-between relative overflow-hidden group hover:-translate-y-0.5 hover:border-secondary/40 transition-all duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary"
              aria-label="View folders"
            >
              <div className="w-10 h-10 rounded-xl bg-secondary-container/20 text-on-secondary-container flex items-center justify-center mb-3 group-hover:scale-105 transition-transform">
                <span className="material-symbols-outlined text-[20px]">folder</span>
              </div>
              <div>
                <span className="font-metric-mono-lg tabular-nums text-headline-lg text-on-surface font-bold leading-none block">{analytics?.folders || 0}</span>
                <span className="font-label-mono text-caption text-on-surface-variant uppercase tracking-wider mt-1 block">Total Folders</span>
              </div>
              <div className="absolute -bottom-6 -right-6 w-20 h-20 bg-secondary/5 rounded-full blur-xl group-hover:bg-secondary/10 transition-colors"></div>
            </Link>
            
            <Link 
              to="/favorites" 
              className="bg-surface-container-low rounded-2xl p-space-md shadow-sm border border-surface-container-highest flex flex-col justify-between relative overflow-hidden group hover:-translate-y-0.5 hover:border-[#FFD700]/40 transition-all duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFD700]"
              aria-label="View favorite files"
            >
              <div className="w-10 h-10 rounded-xl bg-[#FFD700]/10 text-[#FFD700] flex items-center justify-center mb-3 group-hover:scale-105 transition-transform">
                <span className="material-symbols-outlined text-[20px]" style={{fontVariationSettings: "'FILL' 1"}}>star</span>
              </div>
              <div>
                <span className="font-metric-mono-lg tabular-nums text-headline-lg text-on-surface font-bold leading-none block">{analytics?.favorites || 0}</span>
                <span className="font-label-mono text-caption text-on-surface-variant uppercase tracking-wider mt-1 block">Favorites</span>
              </div>
              <div className="absolute -bottom-6 -right-6 w-20 h-20 bg-[#FFD700]/5 rounded-full blur-xl group-hover:bg-[#FFD700]/10 transition-colors"></div>
            </Link>
            
            <Link 
              to="/shared" 
              className="bg-surface-container-low rounded-2xl p-space-md shadow-sm border border-surface-container-highest flex flex-col justify-between relative overflow-hidden group hover:-translate-y-0.5 hover:border-tertiary/40 transition-all duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-tertiary"
              aria-label="View shared items"
            >
              <div className="w-10 h-10 rounded-xl bg-tertiary-container/20 text-on-tertiary-container flex items-center justify-center mb-3 group-hover:scale-105 transition-transform">
                <span className="material-symbols-outlined text-[20px]">group</span>
              </div>
              <div>
                <span className="font-metric-mono-lg tabular-nums text-headline-lg text-on-surface font-bold leading-none block">{analytics?.totalShared || 0}</span>
                <span className="font-label-mono text-caption text-on-surface-variant uppercase tracking-wider mt-1 block">Shared Items</span>
              </div>
              <div className="absolute -bottom-6 -right-6 w-20 h-20 bg-tertiary/5 rounded-full blur-xl group-hover:bg-tertiary/10 transition-colors"></div>
            </Link>
          </div>

          {/* Storage Breakdown Horizontal Bars */}
          <div className="bg-surface-container-low rounded-2xl p-space-lg shadow-sm border border-surface-container-highest flex-1">
            <div className="flex items-center justify-between mb-5">
              <h3 className="font-headline-sm text-body-md text-on-surface font-semibold">Storage Breakdown</h3>
              <span className="font-body-sm text-caption text-on-surface-variant">By category</span>
            </div>
            
            <div className="flex flex-col gap-4">
              {breakdownItems.map(item => {
                const total = totalBytes || 1;
                const percent = Math.min(100, Math.round((item.size / total) * 100));
                return (
                  <div key={item.label} className="flex flex-col gap-2">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2.5">
                        <span className={`material-symbols-outlined text-[18px] ${item.textClass}`}>{item.icon}</span>
                        <span className="font-body-md text-body-sm text-on-surface">{item.label}</span>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="font-metric-mono-lg text-body-sm text-on-surface font-semibold">{formatBytes(item.size)}</span>
                        <span className="font-label-mono text-caption text-on-surface-variant w-10 text-right">{item.size > 0 ? percent : 0}%</span>
                      </div>
                    </div>
                    <div className="w-full h-2 rounded-full bg-surface-container-highest overflow-hidden">
                      <div 
                        className={`h-full rounded-full transition-all duration-1000 ease-out ${item.color}`} 
                        style={{ width: isMounted && item.size > 0 ? `${Math.max(2, percent)}%` : '0%' }}
                      ></div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Activity and Quick Actions */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-space-md mx-2 mt-space-md">
        {/* Recent Activity */}
        <div className="lg:col-span-8 bg-surface-container-low rounded-2xl p-space-lg shadow-sm border border-surface-container-highest">
          <div className="flex items-center justify-between mb-5">
            <h3 className="font-headline-sm text-body-md text-on-surface font-semibold">Recent Activity</h3>
            {activities && activities.length > 0 && (
              <span className="font-label-mono text-caption text-on-surface-variant">Latest {Math.min(6, activities.length)} events</span>
            )}
          </div>
          
          {(!activities || activities.length === 0) ? (
            <div className="flex flex-col items-center justify-center text-center py-12 px-4 rounded-xl border border-dashed border-surface-container-highest/60 bg-surface-container/20">
              <div className="w-12 h-12 rounded-full bg-surface-container-high text-on-surface-variant flex items-center justify-center mb-3">
                <span className="material-symbols-outlined text-[24px]">history</span>
              </div>
              <p className="font-headline-sm text-body-sm text-on-surface mb-1">No recent activity</p>
              <p className="font-body-sm text-caption text-on-surface-variant max-w-xs">Actions like uploading, renaming, and sharing files will show up here.</p>
            </div>
          ) : (
            <div className="flex flex-col gap-2.5">
              {activities.slice(0, 6).map((act: any) => {
                const typeInfo = actionIcons[act.type] || { icon: 'history', color: 'text-on-surface-variant' };
                const timeStr = getRelativeTime(act.createdAt, currentTime);

                return (
                  <div key={act._id} className="flex items-center gap-3.5 p-3 rounded-xl hover:bg-surface-container border border-transparent hover:border-surface-container-highest transition-colors group">
                    <div className="w-9 h-9 rounded-xl bg-surface-container-high flex items-center justify-center shrink-0">
                      <span className={`material-symbols-outlined text-[18px] ${typeInfo.color}`}>{typeInfo.icon}</span>
                    </div>
                    <div className="flex flex-col flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-headline-sm text-body-sm text-on-surface capitalize font-medium">{act.type.replace(/_/g, ' ')}</span>
                        <span className="font-body-sm text-body-sm text-on-surface-variant truncate">{act.metadata?.name || 'Item'}</span>
                      </div>
                      <span className="font-label-mono text-[11px] text-on-surface-variant">{timeStr}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Quick Actions */}
        <div className="lg:col-span-4 bg-surface-container-low rounded-2xl p-space-lg shadow-sm border border-surface-container-highest flex flex-col justify-between">
          <div>
            <h3 className="font-headline-sm text-body-md text-on-surface font-semibold mb-4">Quick Actions</h3>
            
            <div className="flex flex-col gap-3">
              <button 
                onClick={handleUploadClick} 
                className="flex items-center gap-4 p-3.5 rounded-xl bg-surface-container hover:bg-surface-container-high border border-surface-container-highest/50 hover:border-primary/30 transition-all group active:scale-[0.99] text-left"
              >
                <div className="w-10 h-10 rounded-xl bg-primary-container/20 text-primary flex items-center justify-center group-hover:scale-105 transition-transform shrink-0">
                  <span className="material-symbols-outlined text-[20px]" style={{ fontVariationSettings: "'FILL' 1" }}>cloud_upload</span>
                </div>
                <div className="flex flex-col flex-1 min-w-0">
                  <span className="font-headline-sm text-body-sm text-on-surface font-medium">Upload Files</span>
                  <span className="font-body-sm text-caption text-on-surface-variant">Store documents, media, or archives</span>
                </div>
                <span className="material-symbols-outlined text-on-surface-variant group-hover:text-primary transition-colors text-[20px] shrink-0">chevron_right</span>
              </button>
              <input type="file" ref={fileInputRef} onChange={handleFileUpload} multiple style={{display: 'none'}} />

              <button 
                onClick={() => setShowNewFolderModal(true)} 
                className="flex items-center gap-4 p-3.5 rounded-xl bg-surface-container hover:bg-surface-container-high border border-surface-container-highest/50 hover:border-secondary/30 transition-all group active:scale-[0.99] text-left"
              >
                <div className="w-10 h-10 rounded-xl bg-surface-container-highest text-on-surface flex items-center justify-center group-hover:scale-105 transition-transform shrink-0">
                  <span className="material-symbols-outlined text-[20px]">create_new_folder</span>
                </div>
                <div className="flex flex-col flex-1 min-w-0">
                  <span className="font-headline-sm text-body-sm text-on-surface font-medium">Create Folder</span>
                  <span className="font-body-sm text-caption text-on-surface-variant">Structure and group your files</span>
                </div>
                <span className="material-symbols-outlined text-on-surface-variant group-hover:text-primary transition-colors text-[20px] shrink-0">chevron_right</span>
              </button>
            </div>
          </div>

          <div className="mt-6 p-3.5 rounded-xl bg-surface-container/50 border border-surface-container-highest flex items-center gap-3">
            <span className="material-symbols-outlined text-primary text-[20px]">tips_and_updates</span>
            <p className="font-body-sm text-caption text-on-surface-variant leading-relaxed">
              Drag and drop files anywhere on the dashboard to trigger an immediate upload.
            </p>
          </div>
        </div>
      </div>

      <CloudDriveModals drive={drive} />
    </div>
  );
}

