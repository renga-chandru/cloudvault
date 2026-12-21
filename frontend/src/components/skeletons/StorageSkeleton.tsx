import React from 'react';

export default function StorageSkeleton() {
  const breakdownCategories = [
    { label: 'Documents', icon: 'description', textClass: 'text-primary' },
    { label: 'Images', icon: 'image', textClass: 'text-accent-sky' },
    { label: 'Videos', icon: 'movie', textClass: 'text-secondary' },
    { label: 'Other', icon: 'folder_zip', textClass: 'text-slate-400' }
  ];

  return (
    <div 
      className="min-h-full transition-colors duration-300 select-none animate-in fade-in duration-200"
      role="status"
      aria-label="Loading storage analytics..."
      aria-busy="true"
    >
      <span className="sr-only">Loading storage analytics...</span>

      {/* Page Header */}
      <div className="flex items-center justify-between gap-space-md p-2 mb-6">
        <div>
          <h1 className="font-headline-xl text-headline-xl text-on-surface tracking-tight">
            Storage Analytics
          </h1>
          <p className="font-body-md text-body-md text-on-surface-variant mt-1">
            Real-time telemetry and quota breakdown for your encrypted CloudVault drive.
          </p>
        </div>
      </div>

      <div className="mx-2 mt-4 bg-surface-container-low rounded-2xl p-6 sm:p-10 shadow-sm border border-border-subtle/50 flex flex-col items-center py-12 relative overflow-hidden">
        <div className="absolute -top-32 -left-20 w-80 h-80 rounded-full bg-secondary-container/10 blur-[80px] pointer-events-none"></div>
        <div className="absolute -bottom-24 -right-16 w-72 h-72 rounded-full bg-primary-container/10 blur-[72px] pointer-events-none"></div>

        {/* Circular Orbital Gauge Placeholder */}
        <div className="relative w-64 h-64 flex items-center justify-center shrink-0 mb-8 z-10">
          <svg className="w-full h-full transform -rotate-90 absolute" viewBox="0 0 200 200" aria-hidden="true">
            {/* Outer dotted telemetry orbit */}
            <ellipse 
              className="origin-center stroke-primary/20 stroke-[1px] transform rotate-45" 
              cx="100" cy="100" fill="none" rx="92" ry="46" strokeDasharray="4 6"
            />
            {/* Background circular track */}
            <circle 
              className="text-surface-container-high transition-all" 
              cx="100" cy="100" fill="none" r="78" stroke="currentColor" strokeWidth={10} 
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center text-center z-10">
            <div className="h-10 w-20 rounded-xl skeleton-box mb-2" />
            <div className="h-3 w-28 rounded skeleton-box" />
          </div>
        </div>

        {/* 4 Category Breakdown Cards Placeholder */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 w-full max-w-3xl z-10">
          {breakdownCategories.map((item) => (
            <div 
              key={item.label}
              className="flex flex-col items-center p-4 rounded-xl bg-surface-container/60 border border-border-subtle/40"
            >
              <div className="w-8 h-8 rounded-lg bg-surface-container-high flex items-center justify-center mb-2">
                <span className={`material-symbols-outlined text-[18px] ${item.textClass}`}>{item.icon}</span>
              </div>
              <span className="font-body-md text-caption text-on-surface-variant mb-2">{item.label}</span>
              <div className="h-4 w-16 rounded skeleton-box" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
