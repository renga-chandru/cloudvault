import React from 'react';
import { useCloudDrive } from '../hooks/useCloudDrive';

export default function Storage() {
  const drive = useCloudDrive({ mode: 'overview' });
  const { storage, formatBytes, calculatePercentage } = drive;

  return (
    <div className="min-h-full transition-colors duration-300">
      <div className="flex items-center justify-between gap-space-md p-2 mb-6">
        <h1 className="font-headline-xl text-headline-xl text-on-surface tracking-tight animate-in slide-in-from-left-4 duration-500">Storage Analytics</h1>
      </div>

      <div className="mx-2 mt-4 bg-surface-container-low rounded-2xl p-space-xl shadow-lg border border-surface-container-highest flex flex-col items-center py-20 animate-in fade-in duration-300">
        <div className="relative w-64 h-64 flex items-center justify-center shrink-0 mb-8">
          <svg className="w-full h-full transform -rotate-90 absolute" viewBox="0 0 200 200">
            <circle className="text-surface-container-high transition-all duration-500" cx="100" cy="100" fill="none" r="78" stroke="currentColor" strokeWidth={12}></circle>
            <circle 
              className="text-primary transition-all duration-1000 ease-out" 
              cx="100" cy="100" fill="none" r="78" stroke="currentColor" 
              strokeWidth={12} 
              strokeDasharray="490" 
              strokeDashoffset={490 - (490 * (storage.totalBytes / 5368709120))} 
              strokeLinecap="round"
            ></circle>
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center text-center z-10">
            <span className="font-metric-mono-lg text-headline-xl text-primary font-bold leading-none tracking-tight">{formatBytes(storage.totalBytes)}</span>
            <span className="font-label-mono text-caption text-on-surface-variant mt-2">Used of 5 GB</span>
          </div>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 w-full max-w-3xl">
          <div className="flex flex-col items-center p-4 rounded-xl bg-surface-container">
            <div className="w-3 h-3 rounded-full bg-primary-container mb-2"></div>
            <span className="text-on-surface-variant text-sm mb-1">Documents</span>
            <span className="text-on-surface font-semibold">{formatBytes(storage.breakdown.documents)}</span>
          </div>
          <div className="flex flex-col items-center p-4 rounded-xl bg-surface-container">
            <div className="w-3 h-3 rounded-full bg-secondary-fixed mb-2"></div>
            <span className="text-on-surface-variant text-sm mb-1">Images</span>
            <span className="text-on-surface font-semibold">{formatBytes(storage.breakdown.images)}</span>
          </div>
          <div className="flex flex-col items-center p-4 rounded-xl bg-surface-container">
            <div className="w-3 h-3 rounded-full bg-secondary-container mb-2"></div>
            <span className="text-on-surface-variant text-sm mb-1">Videos</span>
            <span className="text-on-surface font-semibold">{formatBytes(storage.breakdown.videos)}</span>
          </div>
          <div className="flex flex-col items-center p-4 rounded-xl bg-surface-container">
            <div className="w-3 h-3 rounded-full bg-outline-variant mb-2"></div>
            <span className="text-on-surface-variant text-sm mb-1">Other</span>
            <span className="text-on-surface font-semibold">{formatBytes(storage.breakdown.other)}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
