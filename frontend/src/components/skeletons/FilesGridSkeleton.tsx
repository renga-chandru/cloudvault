import React from 'react';

export interface FilesGridSkeletonProps {
  viewMode?: 'grid' | 'list';
  isNavigatingFolder?: boolean;
}

export default function FilesGridSkeleton({
  viewMode = 'grid',
  isNavigatingFolder = false
}: FilesGridSkeletonProps) {
  const folderPlaceholders = Array.from({ length: 4 });
  const filePlaceholders = Array.from({ length: 8 });
  const listRowPlaceholders = Array.from({ length: 7 });

  return (
    <div 
      className="flex flex-col gap-6 animate-in fade-in duration-200"
      role="status"
      aria-label={isNavigatingFolder ? "Loading folder contents..." : "Loading files and folders..."}
      aria-busy="true"
    >
      <span className="sr-only">
        {isNavigatingFolder ? "Loading folder contents..." : "Loading files and folders..."}
      </span>

      {isNavigatingFolder && (
        <div 
          className="flex items-center gap-2.5 px-3 py-2 rounded-xl bg-surface-container/50 border border-border-subtle/50 text-primary w-fit animate-in fade-in duration-150"
          aria-live="polite"
        >
          <div className="w-3.5 h-3.5 rounded-full border-2 border-primary border-t-transparent animate-spin shrink-0 motion-reduce:animate-none" />
          <span className="font-headline-sm text-caption font-medium tracking-wide">
            Opening folder...
          </span>
        </div>
      )}

      {viewMode === 'grid' ? (
        <div className="flex flex-col gap-6 select-none">
          {/* Folders Section Skeleton */}
          <section aria-label="Loading folders">
            <div className="h-4 w-28 rounded-md skeleton-box mb-3" />
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3.5">
              {folderPlaceholders.map((_, i) => (
                <div
                  key={`folder-skel-${i}`}
                  className="p-3.5 rounded-xl border border-border-subtle/50 bg-surface-container-low flex items-center justify-between"
                >
                  <div className="flex items-center gap-3 min-w-0 pr-2">
                    <div className="w-10 h-10 rounded-lg bg-surface-container-high skeleton-box shrink-0" />
                    <div className="flex flex-col min-w-0">
                      <div className="h-4 w-24 sm:w-28 rounded skeleton-box mb-1.5" />
                      <div className="h-2.5 w-16 rounded skeleton-box" />
                    </div>
                  </div>
                  <div className="w-6 h-6 rounded-md skeleton-box opacity-30 shrink-0" />
                </div>
              ))}
            </div>
          </section>

          {/* Files Section Skeleton */}
          <section aria-label="Loading files">
            <div className="h-4 w-20 rounded-md skeleton-box mb-3" />
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3.5">
              {filePlaceholders.map((_, i) => (
                <div
                  key={`file-skel-${i}`}
                  className="p-3.5 rounded-xl border border-border-subtle/50 bg-surface-container-low flex flex-col justify-between min-h-[148px]"
                >
                  {/* Top Row: Icon and Actions placeholder */}
                  <div className="flex items-center justify-between mb-3">
                    <div className="w-10 h-10 rounded-lg bg-surface-container-high skeleton-box shrink-0" />
                    <div className="flex items-center gap-1">
                      <div className="w-6 h-6 rounded-md skeleton-box opacity-30" />
                      <div className="w-6 h-6 rounded-md skeleton-box opacity-30" />
                    </div>
                  </div>

                  {/* Bottom Row: Filename and Metadata */}
                  <div className="flex flex-col min-w-0">
                    <div className="h-4 w-4/5 rounded skeleton-box mb-2" />
                    <div className="flex items-center justify-between">
                      <div className="h-2.5 w-14 rounded skeleton-box" />
                      <div className="h-2.5 w-16 rounded skeleton-box" />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>
      ) : (
        /* List View Skeleton */
        <div 
          className="flex flex-col bg-surface-container-low rounded-xl border border-border-subtle/50 overflow-hidden shadow-sm select-none"
          role="table"
          aria-label="Loading files list"
        >
          {/* Table Header matching actual list view */}
          <div 
            className="grid grid-cols-12 px-4 py-2.5 bg-surface-container-high/60 border-b border-border-subtle/50 font-label-mono text-[11px] text-on-surface-variant font-medium select-none"
            role="row"
          >
            <div className="col-span-7 sm:col-span-6 md:col-span-6 flex items-center" role="columnheader">Name</div>
            <div className="col-span-3 sm:col-span-3 md:col-span-3 hidden sm:flex items-center" role="columnheader">Date Modified</div>
            <div className="col-span-3 sm:col-span-2 md:col-span-2 flex items-center justify-end sm:justify-start" role="columnheader">Size</div>
            <div className="col-span-2 sm:col-span-1 md:col-span-1 flex items-center justify-end" role="columnheader">
              <span className="sr-only">Actions</span>
            </div>
          </div>

          {/* Table Rows Skeleton */}
          <div className="divide-y divide-border-subtle/30" role="rowgroup">
            {listRowPlaceholders.map((_, i) => (
              <div 
                key={`list-skel-${i}`} 
                className="grid grid-cols-12 px-4 py-3 items-center"
                role="row"
              >
                <div className="col-span-7 sm:col-span-6 md:col-span-6 flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg bg-surface-container-high skeleton-box shrink-0" />
                  <div className="h-3.5 w-36 sm:w-56 rounded skeleton-box" />
                </div>
                <div className="col-span-3 sm:col-span-3 md:col-span-3 hidden sm:flex items-center">
                  <div className="h-3 w-24 rounded skeleton-box" />
                </div>
                <div className="col-span-3 sm:col-span-2 md:col-span-2 flex items-center justify-end sm:justify-start">
                  <div className="h-3 w-14 rounded skeleton-box" />
                </div>
                <div className="col-span-2 sm:col-span-1 md:col-span-1 flex items-center justify-end">
                  <div className="w-6 h-6 rounded-md skeleton-box opacity-30" />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
