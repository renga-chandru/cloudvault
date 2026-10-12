import { useCloudDrive } from '../hooks/useCloudDrive';
import CloudDriveModals from '../components/CloudDriveModals';
import UploadQueue from '../components/UploadQueue';
import CloudVaultLoader from '../components/CloudVaultLoader';

export default function Overview({ mode = 'overview' }: { mode?: string }) {
  const drive = useCloudDrive({ mode });

  const {
    firstName, storage, activities, analytics, isLoading,
    setShowNewFolderModal, isDragging, overallState, overallProgress,
    handleUploadClick, handleFileUpload, handleDragOver, handleDragLeave, handleDrop,
    formatBytes, calculatePercentage, isAnimating, dashOffset, fileInputRef
  } = drive;

  if (isLoading && !analytics) {
    return (
      <div className="flex-1 flex items-center justify-center min-h-[60vh]">
        <CloudVaultLoader size={80} />
      </div>
    );
  }

  if (!analytics && !isLoading) {
    return (
      <div className="flex-1 flex items-center justify-center min-h-[60vh]">
        <div className="text-center p-8 bg-surface-container-low rounded-2xl border border-error/20">
          <span className="material-symbols-outlined text-[48px] text-error mb-4">error</span>
          <h3 className="font-headline-sm text-on-surface mb-2">Unable to load analytics</h3>
          <p className="font-body-sm text-on-surface-variant">Please try refreshing the page.</p>
        </div>
      </div>
    );
  }

  const storagePercentage = calculatePercentage(storage.totalBytes);

  return (
    <div 
      onDragOver={handleDragOver} onDragLeave={handleDragLeave} onDrop={handleDrop}
      className={`min-h-full transition-colors duration-300 pb-20 ${isDragging ? 'bg-primary-container/10 border-2 border-dashed border-primary rounded-xl' : 'border-2 border-transparent'}`}
    >
      {/* Header */}
      <div className="flex flex-col gap-1 mb-8 p-2">
        <h1 className="font-headline-xl text-headline-xl text-on-surface tracking-tight mt-6 animate-in slide-in-from-left-4 duration-500">Good morning, {firstName}</h1>
        <p className="font-body-md text-body-md text-on-surface-variant animate-in slide-in-from-left-4 duration-500 delay-100">Here's what's happening with your CloudVault.</p>
      </div>

      <UploadQueue drive={drive} />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-space-md mx-2">
        {/* Storage Ring Card */}
        <div className="lg:col-span-4 bg-surface-container-low rounded-2xl p-space-lg shadow-lg border border-surface-container-highest flex flex-col items-center justify-center relative overflow-hidden animate-in zoom-in-95 duration-500">
          <div className="absolute -top-32 -left-20 w-96 h-96 rounded-full bg-secondary-container/10 blur-[110px] pointer-events-none"></div>
          <div className="absolute -bottom-24 -right-16 w-80 h-80 rounded-full bg-primary-container/10 blur-[90px] pointer-events-none"></div>
          
          <h3 className="font-headline-sm text-body-md text-on-surface w-full text-left mb-6 relative z-10">Storage Capacity</h3>
          
          <div className="relative w-64 h-64 flex items-center justify-center shrink-0 mb-4 z-10">
            <svg className="w-full h-full transform -rotate-90 absolute" viewBox="0 0 200 200">
              <circle className="text-surface-container-high transition-all duration-500" cx="100" cy="100" fill="none" r="78" stroke="currentColor" strokeWidth={isAnimating ? 4 : 12}></circle>
              <circle 
                className={`text-primary transition-all duration-1000 ease-out ${overallState === 'SUCCESS' ? 'text-[#00e5ff]' : ''} drop-shadow-[0_0_8px_rgba(0,229,255,0.4)]`} 
                cx="100" cy="100" fill="none" r="78" stroke="currentColor" 
                strokeWidth={isAnimating || overallState === 'SUCCESS' ? 8 : 12} 
                strokeDasharray="490" 
                strokeDashoffset={isAnimating ? dashOffset : (overallState === 'SUCCESS' ? 0 : 490 - (490 * (storagePercentage / 100)))} 
                strokeLinecap="round"
              ></circle>
              <ellipse 
                className={`origin-center stroke-primary stroke-[1px] opacity-35 ${isAnimating ? 'animate-[spin_3s_linear_infinite]' : 'transform rotate-45'} ${overallState === 'PROCESSING' ? 'animate-[spin_1s_linear_infinite] opacity-60' : ''}`} 
                cx="100" cy="100" fill="none" rx="92" ry="46" strokeDasharray="4 6"
              ></ellipse>
            </svg>
            
            <div className="absolute inset-0 flex flex-col items-center justify-center text-center z-10">
              {overallState === 'IDLE' ? (
                <>
                  <span className="font-metric-mono-lg text-headline-xl text-primary font-bold leading-none tracking-tight transition-all">{storagePercentage}%</span>
                  <span className="font-label-mono text-caption text-on-surface-variant tracking-wider uppercase mt-1">Used</span>
                </>
              ) : (
                <div className={`flex flex-col items-center justify-center transition-all duration-500 ${overallState === 'SUCCESS' ? 'scale-110' : 'scale-100'}`}>
                  <img src="/assets/logo.svg" alt="CloudVault Core" className={`w-16 h-16 mb-2 ${overallState === 'PROCESSING' ? 'animate-pulse' : ''} ${overallState === 'QUEUED' || isDragging ? 'opacity-80 scale-105' : ''}`} />
                  <span className="font-label-mono text-caption text-primary font-bold tracking-wider uppercase">{isDragging ? 'Drop Files' : overallState}</span>
                  {overallState === 'UPLOADING' && <span className="font-metric-mono-lg text-headline-sm text-on-surface mt-1">{Math.round(overallProgress)}%</span>}
                </div>
              )}
            </div>
          </div>
          
          <div className="text-center relative z-10 w-full mt-4 bg-surface-container/50 py-3 rounded-xl">
            <span className="font-body-md text-on-surface font-semibold">{formatBytes(storage.totalBytes)}</span>
            <span className="font-body-sm text-on-surface-variant"> / 5 GB</span>
          </div>
        </div>

        {/* File Statistics Cards */}
        <div className="lg:col-span-8 flex flex-col gap-space-md">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-space-md h-full">
            <div className="bg-surface-container-low rounded-2xl p-space-md shadow-lg border border-surface-container-highest flex flex-col justify-center relative overflow-hidden group hover:-translate-y-1 transition-transform duration-300 animate-in fade-in slide-in-from-bottom-4 delay-100">
              <div className="w-10 h-10 rounded-full bg-primary-container text-primary flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                <span className="material-symbols-outlined text-[20px]">insert_drive_file</span>
              </div>
              <span className="font-metric-mono-lg text-headline-lg text-on-surface font-bold">{analytics?.files || 0}</span>
              <span className="font-label-mono text-caption text-on-surface-variant uppercase tracking-wider mt-1">Total Files</span>
              <div className="absolute -bottom-6 -right-6 w-24 h-24 bg-primary/5 rounded-full blur-xl group-hover:bg-primary/10 transition-colors"></div>
            </div>
            
            <div className="bg-surface-container-low rounded-2xl p-space-md shadow-lg border border-surface-container-highest flex flex-col justify-center relative overflow-hidden group hover:-translate-y-1 transition-transform duration-300 animate-in fade-in slide-in-from-bottom-4 delay-150">
              <div className="w-10 h-10 rounded-full bg-secondary-container text-on-secondary-container flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                <span className="material-symbols-outlined text-[20px]">folder</span>
              </div>
              <span className="font-metric-mono-lg text-headline-lg text-on-surface font-bold">{analytics?.folders || 0}</span>
              <span className="font-label-mono text-caption text-on-surface-variant uppercase tracking-wider mt-1">Total Folders</span>
              <div className="absolute -bottom-6 -right-6 w-24 h-24 bg-secondary/5 rounded-full blur-xl group-hover:bg-secondary/10 transition-colors"></div>
            </div>
            
            <div className="bg-surface-container-low rounded-2xl p-space-md shadow-lg border border-surface-container-highest flex flex-col justify-center relative overflow-hidden group hover:-translate-y-1 transition-transform duration-300 animate-in fade-in slide-in-from-bottom-4 delay-200">
              <div className="w-10 h-10 rounded-full bg-[#FFD700]/10 text-[#FFD700] flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                <span className="material-symbols-outlined text-[20px]" style={{fontVariationSettings: "'FILL' 1"}}>star</span>
              </div>
              <span className="font-metric-mono-lg text-headline-lg text-on-surface font-bold">{analytics?.favorites || 0}</span>
              <span className="font-label-mono text-caption text-on-surface-variant uppercase tracking-wider mt-1">Favorites</span>
              <div className="absolute -bottom-6 -right-6 w-24 h-24 bg-[#FFD700]/5 rounded-full blur-xl group-hover:bg-[#FFD700]/10 transition-colors"></div>
            </div>
            
            <div className="bg-surface-container-low rounded-2xl p-space-md shadow-lg border border-surface-container-highest flex flex-col justify-center relative overflow-hidden group hover:-translate-y-1 transition-transform duration-300 animate-in fade-in slide-in-from-bottom-4 delay-250">
              <div className="w-10 h-10 rounded-full bg-tertiary-container text-on-tertiary-container flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                <span className="material-symbols-outlined text-[20px]">group</span>
              </div>
              <span className="font-metric-mono-lg text-headline-lg text-on-surface font-bold">{analytics?.totalShared || 0}</span>
              <span className="font-label-mono text-caption text-on-surface-variant uppercase tracking-wider mt-1">Shared Items</span>
              <div className="absolute -bottom-6 -right-6 w-24 h-24 bg-tertiary/5 rounded-full blur-xl group-hover:bg-tertiary/10 transition-colors"></div>
            </div>
          </div>

          {/* Storage Breakdown Horizontal Bars */}
          <div className="bg-surface-container-low rounded-2xl p-space-lg shadow-lg border border-surface-container-highest flex-1 animate-in fade-in slide-in-from-bottom-4 delay-300">
            <h3 className="font-headline-sm text-body-md text-on-surface mb-6">Storage Breakdown</h3>
            
            <div className="flex flex-col gap-6">
              {[
                { label: 'Documents', size: storage.breakdown.documents, color: 'bg-primary-container', barColor: 'bg-primary' },
                { label: 'Images', size: storage.breakdown.images, color: 'bg-secondary-fixed', barColor: 'bg-secondary' },
                { label: 'Videos', size: storage.breakdown.videos, color: 'bg-secondary-container', barColor: 'bg-tertiary' },
                { label: 'Other', size: storage.breakdown.other, color: 'bg-outline-variant', barColor: 'bg-on-surface-variant' }
              ].map((item, i) => {
                const total = storage.totalBytes || 1;
                const percent = Math.max(0.5, Math.round((item.size / total) * 100));
                return (
                  <div key={item.label} className="flex flex-col gap-2">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className={`w-2.5 h-2.5 rounded-full ${item.color}`}></span>
                        <span className="font-body-md text-body-sm text-on-surface">{item.label}</span>
                      </div>
                      <div className="flex items-center gap-4">
                        <span className="font-semibold text-on-surface">{formatBytes(item.size)}</span>
                        <span className="font-label-mono text-caption text-on-surface-variant w-8 text-right">{item.size > 0 ? percent : 0}%</span>
                      </div>
                    </div>
                    <div className="w-full h-2 rounded-full bg-surface-container-highest overflow-hidden">
                      <div 
                        className={`h-full rounded-full transition-all duration-1000 ease-out ${item.barColor}`} 
                        style={{ width: item.size > 0 ? `${percent}%` : '0%' }}
                      ></div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-space-md mx-2 mt-space-md">
        {/* Recent Activity */}
        <div className="lg:col-span-8 bg-surface-container-low rounded-2xl p-space-lg shadow-lg border border-surface-container-highest animate-in fade-in slide-in-from-bottom-4 delay-400">
          <h3 className="font-headline-sm text-body-md text-on-surface mb-6">Recent Activity</h3>
          
          {activities.length === 0 ? (
            <div className="flex flex-col items-center justify-center text-center py-12">
              <div className="w-12 h-12 rounded-full bg-surface-container-high text-on-surface-variant flex items-center justify-center mb-3">
                <span className="material-symbols-outlined text-[24px]">history</span>
              </div>
              <p className="font-body-sm text-on-surface-variant">No recent activity.</p>
            </div>
          ) : (
            <div className="flex flex-col gap-4">
              {activities.slice(0, 6).map((act: any, i: number) => {
                const actionIcons: Record<string, { icon: string, color: string }> = {
                  upload: { icon: 'cloud_upload', color: 'text-primary' },
                  download: { icon: 'cloud_download', color: 'text-secondary' },
                  rename: { icon: 'edit', color: 'text-tertiary' },
                  delete: { icon: 'delete', color: 'text-error' },
                  restore: { icon: 'restore', color: 'text-[#00e5ff]' },
                  share: { icon: 'person_add', color: 'text-primary-container' },
                  create_folder: { icon: 'create_new_folder', color: 'text-on-surface' },
                };
                
                const typeInfo = actionIcons[act.type] || { icon: 'history', color: 'text-on-surface-variant' };
                
                // Format relative time
                const date = new Date(act.createdAt);
                const now = new Date();
                const diffMs = now.getTime() - date.getTime();
                const diffMins = Math.round(diffMs / 60000);
                const diffHours = Math.round(diffMs / 3600000);
                const diffDays = Math.round(diffMs / 86400000);
                
                let timeStr = '';
                if (diffMins < 60) timeStr = `${diffMins}m ago`;
                else if (diffHours < 24) timeStr = `${diffHours}h ago`;
                else timeStr = `${diffDays}d ago`;

                return (
                  <div key={act._id} className="flex items-center gap-4 p-3 rounded-xl hover:bg-surface-container transition-colors group animate-in fade-in slide-in-from-right-4" style={{ animationDelay: `${500 + i * 100}ms`, animationFillMode: 'both' }}>
                    <div className="w-10 h-10 rounded-full bg-surface-container-high flex items-center justify-center shrink-0">
                      <span className={`material-symbols-outlined text-[18px] ${typeInfo.color}`}>{typeInfo.icon}</span>
                    </div>
                    <div className="flex flex-col flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-headline-sm text-body-sm text-on-surface capitalize">{act.type.replace(/_/g, ' ')}</span>
                        <span className="font-body-sm text-body-sm text-on-surface-variant truncate">{act.metadata?.name || 'Item'}</span>
                      </div>
                      <span className="font-label-mono text-[11px] text-on-surface-variant mt-0.5">{timeStr}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Quick Actions */}
        <div className="lg:col-span-4 bg-surface-container-low rounded-2xl p-space-lg shadow-lg border border-surface-container-highest flex flex-col animate-in fade-in slide-in-from-bottom-4 delay-500">
          <h3 className="font-headline-sm text-body-md text-on-surface mb-6">Quick Actions</h3>
          
          <div className="flex flex-col gap-3">
            <button onClick={handleUploadClick} className="flex items-center gap-4 p-4 rounded-xl bg-surface-container hover:bg-surface-container-high transition-all group active:scale-[0.98]">
              <div className="w-10 h-10 rounded-full bg-primary-container text-primary flex items-center justify-center group-hover:scale-110 transition-transform">
                <span className="material-symbols-outlined text-[20px]" style={{ fontVariationSettings: "'FILL' 1" }}>cloud_upload</span>
              </div>
              <div className="flex flex-col text-left flex-1">
                <span className="font-headline-sm text-body-sm text-on-surface">Upload File</span>
                <span className="font-body-sm text-caption text-on-surface-variant">Store new documents</span>
              </div>
              <span className="material-symbols-outlined text-on-surface-variant group-hover:text-primary transition-colors text-[20px]">chevron_right</span>
            </button>
            <input type="file" ref={fileInputRef} onChange={handleFileUpload} multiple style={{display: 'none'}} />

            <button onClick={() => setShowNewFolderModal(true)} className="flex items-center gap-4 p-4 rounded-xl bg-surface-container hover:bg-surface-container-high transition-all group active:scale-[0.98]">
              <div className="w-10 h-10 rounded-full bg-surface-container-highest text-on-surface flex items-center justify-center group-hover:scale-110 transition-transform">
                <span className="material-symbols-outlined text-[20px]">create_new_folder</span>
              </div>
              <div className="flex flex-col text-left flex-1">
                <span className="font-headline-sm text-body-sm text-on-surface">New Folder</span>
                <span className="font-body-sm text-caption text-on-surface-variant">Organize your files</span>
              </div>
              <span className="material-symbols-outlined text-on-surface-variant group-hover:text-primary transition-colors text-[20px]">chevron_right</span>
            </button>
          </div>
        </div>
      </div>

      <CloudDriveModals drive={drive} />
    </div>
  );
}
