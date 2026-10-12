import React from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { useCloudDrive } from '../hooks/useCloudDrive';
import CloudDriveModals from '../components/CloudDriveModals';
import FilesGrid from '../components/FilesGrid';
import UploadQueue from '../components/UploadQueue';

export default function Search() {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const drive = useCloudDrive({ mode: 'search' });
  const { files, folders, isLoading } = drive;

  const searchQuery = searchParams.get('q') || '';
  const totalResults = (files?.length || 0) + (folders?.length || 0);

  const handleClearSearch = () => {
    setSearchParams({});
    navigate('/files');
  };

  return (
    <div className="min-h-full transition-colors duration-300 pb-20">
      {/* Search Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-2 mb-6">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="font-headline-xl text-headline-xl text-on-surface tracking-tight animate-in slide-in-from-left-4 duration-500">
              Search Results
            </h1>
            {searchQuery && !isLoading && (
              <span className="font-label-mono text-caption text-primary bg-primary/10 border border-primary/20 px-2.5 py-1 rounded-full font-medium">
                {totalResults} {totalResults === 1 ? 'match' : 'matches'}
              </span>
            )}
          </div>
          <p className="font-body-md text-body-md text-on-surface-variant mt-1 animate-in slide-in-from-left-4 duration-500 delay-100">
            {searchQuery 
              ? `Showing results matching "${searchQuery}" across your storage`
              : 'Enter a keyword above to find documents, images, and folders'}
          </p>
        </div>

        {/* Active Query Filter Pill */}
        {searchQuery && (
          <div className="flex items-center gap-2 self-start sm:self-auto animate-in fade-in duration-300">
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-surface-container-high border border-surface-container-highest text-on-surface font-body-sm">
              <span className="material-symbols-outlined text-[16px] text-primary">search</span>
              <span className="font-medium max-w-[160px] sm:max-w-xs truncate font-mono text-xs text-primary">
                "{searchQuery}"
              </span>
              <button 
                onClick={handleClearSearch}
                className="w-5 h-5 rounded-md hover:bg-surface-container-highest text-on-surface-variant hover:text-on-surface flex items-center justify-center transition-colors ml-1"
                title="Clear search"
                aria-label="Clear search"
              >
                <span className="material-symbols-outlined text-[14px]">close</span>
              </button>
            </div>
            <button 
              onClick={handleClearSearch}
              className="px-3 py-1.5 rounded-xl text-body-sm font-medium text-on-surface-variant hover:text-on-surface hover:bg-surface-container transition-colors"
            >
              Reset
            </button>
          </div>
        )}
      </div>

      <UploadQueue drive={drive} />

      {/* Files Grid with Custom Empty State */}
      <div className="mx-2 mt-4">
        <FilesGrid 
          drive={drive} 
          emptyState={
            <div className="flex flex-col items-center justify-center bg-surface-container-low/70 rounded-2xl p-space-xl border border-dashed border-surface-container-highest text-center py-20 sm:py-28 animate-in fade-in duration-300">
              <div className="w-20 h-20 rounded-2xl bg-surface-container-high/60 border border-surface-container-highest flex items-center justify-center mb-5 shadow-inner relative group">
                <div className="absolute inset-0 rounded-2xl bg-primary/5 blur-sm" />
                <span className="material-symbols-outlined text-[36px] text-primary relative z-10 transition-transform group-hover:scale-110 duration-300">search</span>
              </div>
              
              {searchQuery ? (
                <>
                  <h3 className="font-headline-lg text-headline-sm text-on-surface mb-2 font-semibold">
                    No results for "{searchQuery}"
                  </h3>
                  <p className="font-body-md text-on-surface-variant max-w-md mb-6 text-body-sm leading-relaxed">
                    We could not find any files or folders matching your criteria. Check for spelling errors or try searching by file type (e.g. .pdf, .jpg, .doc).
                  </p>
                  <button 
                    onClick={handleClearSearch}
                    className="px-5 py-2.5 bg-surface-container-high hover:bg-surface-container-highest border border-surface-container-highest rounded-xl text-on-surface font-semibold text-body-sm flex items-center gap-2 transition-all active:scale-[0.98] focus-visible:ring-2 focus-visible:ring-primary/40 focus-visible:outline-none"
                  >
                    <span className="material-symbols-outlined text-[18px]">arrow_back</span>
                    Back to All Files
                  </button>
                </>
              ) : (
                <>
                  <h3 className="font-headline-lg text-headline-sm text-on-surface mb-2 font-semibold">
                    Search your CloudVault
                  </h3>
                  <p className="font-body-md text-on-surface-variant max-w-md mb-6 text-body-sm leading-relaxed">
                    Use the search bar at the top of the window to instantly locate any file, document, or shared folder.
                  </p>
                  <button 
                    onClick={() => navigate('/files')}
                    className="px-5 py-2.5 bg-primary text-on-primary hover:brightness-110 active:scale-[0.98] rounded-xl font-semibold text-body-sm flex items-center gap-2 transition-all shadow-[0_0_15px_rgba(0,229,255,0.25)] hover:shadow-glow-cyan focus-visible:ring-2 focus-visible:ring-primary/40 focus-visible:outline-none"
                  >
                    <span className="material-symbols-outlined text-[18px]">folder_open</span>
                    Browse Files
                  </button>
                </>
              )}
            </div>
          }
        />
      </div>

      <CloudDriveModals drive={drive} />
    </div>
  );
}
