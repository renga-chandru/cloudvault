import React, { useState, useEffect } from 'react';
import { useCloudDrive } from '../hooks/useCloudDrive';
import CloudVaultLoader from '../components/CloudVaultLoader';

export default function Storage() {
  const drive = useCloudDrive({ mode: 'overview' });
  const { storage, formatBytes, calculatePercentage, isLoading } = drive;
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setIsMounted(true), 60);
    return () => clearTimeout(timer);
  }, []);

  if (isLoading && (!storage || storage.totalBytes === 0)) {
    return (
      <div className="flex-1 flex items-center justify-center min-h-[50vh] py-24">
        <CloudVaultLoader size={76} label="Loading storage analytics..." />
      </div>
    );
  }

  const totalBytes = storage?.totalBytes ?? 0;
  const percentage = calculatePercentage(totalBytes);

  const breakdownCategories = [
    { label: 'Documents', size: storage?.breakdown?.documents ?? 0, color: 'bg-primary', icon: 'description', textClass: 'text-primary' },
    { label: 'Images', size: storage?.breakdown?.images ?? 0, color: 'bg-[#00F2FE]', icon: 'image', textClass: 'text-[#00F2FE]' },
    { label: 'Videos', size: storage?.breakdown?.videos ?? 0, color: 'bg-[#A78BFA]', icon: 'movie', textClass: 'text-[#A78BFA]' },
    { label: 'Other', size: storage?.breakdown?.other ?? 0, color: 'bg-[#94A3B8]', icon: 'folder_zip', textClass: 'text-[#94A3B8]' }
  ];

  return (
    <div className="min-h-full transition-colors duration-300">
      <div className="flex items-center justify-between gap-space-md p-2 mb-6">
        <div>
          <h1 className="font-headline-xl text-headline-xl text-on-surface tracking-tight animate-in slide-in-from-left-4 duration-500">
            Storage Analytics
          </h1>
          <p className="font-body-md text-body-md text-on-surface-variant mt-1">
            Real-time telemetry and quota breakdown for your encrypted CloudVault drive.
          </p>
        </div>
      </div>

      <div className="mx-2 mt-4 bg-surface-container-low rounded-2xl p-6 sm:p-10 shadow-sm border border-border-subtle/50 flex flex-col items-center py-12 animate-in fade-in duration-300 relative overflow-hidden">
        <div className="absolute -top-32 -left-20 w-96 h-96 rounded-full bg-secondary-container/10 blur-[110px] pointer-events-none"></div>
        <div className="absolute -bottom-24 -right-16 w-80 h-80 rounded-full bg-primary-container/10 blur-[90px] pointer-events-none"></div>

        {/* Circular Orbital Gauge */}
        <div className="relative w-64 h-64 flex items-center justify-center shrink-0 mb-8 z-10">
          <svg className="w-full h-full transform -rotate-90 absolute" viewBox="0 0 200 200" aria-hidden="true">
            {/* Outer dotted telemetry orbit */}
            <ellipse 
              className="origin-center stroke-primary/30 stroke-[1px] transform rotate-45" 
              cx="100" cy="100" fill="none" rx="92" ry="46" strokeDasharray="4 6"
            />
            {/* Background circular track */}
            <circle 
              className="text-surface-container-high transition-all duration-500" 
              cx="100" cy="100" fill="none" r="78" stroke="currentColor" strokeWidth={10} 
            />
            {/* Active Cyan Progress Stroke with smooth sweep */}
            <circle 
              className="text-primary transition-all duration-1000 ease-out drop-shadow-[0_0_10px_rgba(0,229,255,0.45)]" 
              cx="100" cy="100" fill="none" r="78" stroke="currentColor" 
              strokeWidth={10} 
              strokeDasharray="490" 
              strokeDashoffset={!isMounted ? 490 : 490 - (490 * (percentage / 100))} 
              strokeLinecap="round"
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center text-center z-10 select-none">
            <span className="font-metric-mono-lg text-[44px] text-primary font-bold leading-none tracking-tight drop-shadow-[0_0_12px_rgba(0,229,255,0.3)]">
              {percentage}%
            </span>
            <span className="font-label-mono text-caption text-on-surface-variant tracking-widest uppercase mt-2">
              {formatBytes(totalBytes)} of 5 GB
            </span>
          </div>
        </div>

        {/* 4 Category Breakdown Cards */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 w-full max-w-3xl z-10">
          {breakdownCategories.map((item) => (
            <div 
              key={item.label}
              className="flex flex-col items-center p-4 rounded-xl bg-surface-container/60 border border-border-subtle/40 hover:border-border-highlight transition-all"
            >
              <div className="w-8 h-8 rounded-lg bg-surface-container-high flex items-center justify-center mb-2">
                <span className={`material-symbols-outlined text-[18px] ${item.textClass}`}>{item.icon}</span>
              </div>
              <span className="font-body-md text-caption text-on-surface-variant mb-1">{item.label}</span>
              <span className="font-metric-mono-lg text-body-md text-on-surface font-semibold">{formatBytes(item.size)}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
