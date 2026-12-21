import React from 'react';

export interface OverviewSkeletonProps {
  greeting?: string;
  firstName?: string;
}

export default function OverviewSkeleton({
  greeting = 'Welcome back',
  firstName = ''
}: OverviewSkeletonProps) {
  const statCardPlaceholders = [
    { label: 'Total Files', iconColor: 'text-primary/40', bgColor: 'bg-primary-container/10' },
    { label: 'Total Folders', iconColor: 'text-secondary/40', bgColor: 'bg-secondary-container/10' },
    { label: 'Favorites', iconColor: 'text-[#FFD700]/40', bgColor: 'bg-[#FFD700]/10' },
    { label: 'Shared Items', iconColor: 'text-tertiary/40', bgColor: 'bg-tertiary-container/10' },
  ];

  const breakdownPlaceholders = [
    { label: 'Documents', textClass: 'text-primary' },
    { label: 'Images', textClass: 'text-accent-sky' },
    { label: 'Videos', textClass: 'text-secondary' },
    { label: 'Other', textClass: 'text-slate-400' },
  ];

  const activityPlaceholders = Array.from({ length: 4 });

  return (
    <div 
      className="min-h-full transition-colors duration-300 pb-20 select-none animate-in fade-in duration-200"
      role="status"
      aria-label="Loading dashboard telemetry..."
      aria-busy="true"
    >
      <span className="sr-only">Loading dashboard telemetry...</span>

      {/* Header */}
      <div className="flex flex-col gap-1 mb-6 p-2">
        <h1 className="font-headline-xl text-headline-xl text-on-surface tracking-tight mt-4">
          {firstName ? `${greeting}, ${firstName}` : <div className="h-9 w-60 rounded-xl skeleton-box" />}
        </h1>
        <p className="font-body-md text-body-md text-on-surface-variant">
          Here is what is happening with your CloudVault storage space.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-space-md mx-2">
        {/* Storage Telemetry Orbit Card Placeholder */}
        <div className="lg:col-span-4 bg-surface-container-low rounded-2xl p-space-lg shadow-lg border border-surface-container-highest flex flex-col items-center justify-between relative overflow-hidden min-h-[420px]">
          <div className="absolute -top-32 -left-20 w-80 h-80 rounded-full bg-secondary-container/5 blur-[80px] pointer-events-none"></div>
          <div className="absolute -bottom-24 -right-16 w-72 h-72 rounded-full bg-primary-container/5 blur-[72px] pointer-events-none"></div>
          
          <div className="w-full flex items-center justify-between mb-4 relative z-10">
            <h3 className="font-headline-sm text-body-md text-on-surface font-semibold tracking-tight">Storage Capacity</h3>
            <span className="font-label-mono tabular-nums text-caption text-primary/70 px-2.5 py-0.5 rounded-full bg-primary/10 border border-primary/20 font-medium">
              5 GB Max
            </span>
          </div>

          {/* Orbital Circle Gauge Placeholder */}
          <div className="relative w-64 h-64 flex items-center justify-center shrink-0 my-2 z-10">
            <svg className="w-full h-full transform -rotate-90 absolute" viewBox="0 0 200 200" aria-hidden="true">
              <ellipse 
                className="origin-center stroke-primary/15 stroke-[1px] transform rotate-45" 
                cx="100" cy="100" fill="none" rx="92" ry="46" strokeDasharray="4 6"
              />
              <circle 
                className="text-surface-container-high" 
                cx="100" cy="100" fill="none" r="78" stroke="currentColor" strokeWidth={10} 
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center text-center z-10">
              <div className="h-10 w-20 rounded-xl skeleton-box mb-2" />
              <div className="h-3 w-12 rounded skeleton-box" />
            </div>
          </div>

          {/* Allocated Footer */}
          <div className="w-full relative z-10 mt-3 bg-surface-container/60 border border-surface-container-highest py-3 px-4 rounded-xl flex items-center justify-between">
            <span className="font-body-sm text-on-surface-variant">Allocated</span>
            <div className="flex items-center gap-1.5">
              <div className="h-4 w-16 rounded skeleton-box" />
              <span className="font-body-sm text-on-surface-variant">/ 5.0 GB</span>
            </div>
          </div>
        </div>

        {/* Right Section: Statistics & Storage Breakdown */}
        <div className="lg:col-span-8 flex flex-col gap-space-md">
          {/* Quick Stats Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-space-md">
            {statCardPlaceholders.map((stat) => (
              <div
                key={stat.label}
                className="bg-surface-container-low rounded-2xl p-space-md shadow-sm border border-surface-container-highest flex flex-col justify-between h-[124px]"
              >
                <div className={`w-10 h-10 rounded-xl ${stat.bgColor} flex items-center justify-center mb-2`}>
                  <div className="w-5 h-5 rounded-md skeleton-box opacity-50" />
                </div>
                <div>
                  <div className="h-7 w-12 rounded-lg skeleton-box mb-1.5" />
                  <span className="font-label-mono text-caption text-on-surface-variant uppercase tracking-wider block">
                    {stat.label}
                  </span>
                </div>
              </div>
            ))}
          </div>

          {/* Storage Breakdown Horizontal Bars Placeholder */}
          <div className="bg-surface-container-low rounded-2xl p-space-lg shadow-sm border border-surface-container-highest flex-1">
            <div className="flex items-center justify-between mb-5">
              <h3 className="font-headline-sm text-body-md text-on-surface font-semibold">Storage Breakdown</h3>
              <span className="font-body-sm text-caption text-on-surface-variant">By category</span>
            </div>

            <div className="flex flex-col gap-4">
              {breakdownPlaceholders.map((item) => (
                <div key={item.label} className="flex flex-col gap-2">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                      <div className="w-4 h-4 rounded skeleton-box" />
                      <span className="font-body-md text-body-sm text-on-surface">{item.label}</span>
                    </div>
                    <div className="flex items-center gap-3">
                      <div className="h-3.5 w-14 rounded skeleton-box" />
                      <div className="h-3.5 w-8 rounded skeleton-box" />
                    </div>
                  </div>
                  <div className="w-full h-2 rounded-full bg-surface-container-highest overflow-hidden">
                    <div className="h-full w-1/4 rounded-full skeleton-box" />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Activity and Quick Actions */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-space-md mx-2 mt-space-md">
        {/* Recent Activity Placeholder */}
        <div className="lg:col-span-8 bg-surface-container-low rounded-2xl p-space-lg shadow-sm border border-surface-container-highest">
          <div className="flex items-center justify-between mb-5">
            <h3 className="font-headline-sm text-body-md text-on-surface font-semibold">Recent Activity</h3>
            <div className="h-3.5 w-24 rounded skeleton-box" />
          </div>

          <div className="flex flex-col gap-2.5">
            {activityPlaceholders.map((_, i) => (
              <div 
                key={`act-skel-${i}`}
                className="flex items-center gap-3.5 p-3 rounded-xl border border-transparent bg-surface-container/30"
              >
                <div className="w-9 h-9 rounded-xl bg-surface-container-high skeleton-box shrink-0" />
                <div className="flex flex-col flex-1 min-w-0">
                  <div className="h-4 w-40 sm:w-56 rounded skeleton-box mb-1.5" />
                  <div className="h-2.5 w-16 rounded skeleton-box" />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Quick Actions Placeholder */}
        <div className="lg:col-span-4 bg-surface-container-low rounded-2xl p-space-lg shadow-sm border border-surface-container-highest flex flex-col justify-between">
          <div>
            <h3 className="font-headline-sm text-body-md text-on-surface font-semibold mb-4">Quick Actions</h3>
            <div className="flex flex-col gap-3">
              <div className="flex items-center gap-4 p-3.5 rounded-xl bg-surface-container border border-surface-container-highest/50">
                <div className="w-10 h-10 rounded-xl bg-primary-container/20 flex items-center justify-center shrink-0">
                  <span className="material-symbols-outlined text-[20px] text-primary">cloud_upload</span>
                </div>
                <div className="flex flex-col flex-1 min-w-0">
                  <span className="font-headline-sm text-body-sm text-on-surface font-medium">Upload Files</span>
                  <span className="font-body-sm text-caption text-on-surface-variant">Store documents, media, or archives</span>
                </div>
              </div>

              <div className="flex items-center gap-4 p-3.5 rounded-xl bg-surface-container border border-surface-container-highest/50">
                <div className="w-10 h-10 rounded-xl bg-surface-container-highest flex items-center justify-center shrink-0">
                  <span className="material-symbols-outlined text-[20px] text-on-surface-variant">create_new_folder</span>
                </div>
                <div className="flex flex-col flex-1 min-w-0">
                  <span className="font-headline-sm text-body-sm text-on-surface font-medium">Create Folder</span>
                  <span className="font-body-sm text-caption text-on-surface-variant">Structure and group your files</span>
                </div>
              </div>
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
    </div>
  );
}
