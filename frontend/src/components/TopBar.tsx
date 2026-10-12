import { useAuthStore } from '../store/authStore';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useState, useEffect } from 'react';

export default function TopBar() {
  const { user } = useAuthStore();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const initialQuery = searchParams.get('q') || '';
  const [searchQuery, setSearchQuery] = useState(initialQuery);

  useEffect(() => {
    setSearchQuery(searchParams.get('q') || '');
  }, [searchParams]);

  useEffect(() => {
    const handler = setTimeout(() => {
      if (searchQuery.trim()) {
        navigate(`/search?q=${encodeURIComponent(searchQuery.trim())}`);
      } else if (searchParams.has('q')) {
        // If they cleared the search, maybe go back to overview
        navigate(`/`);
      }
    }, 400);
    return () => clearTimeout(handler);
  }, [searchQuery, navigate]);
  
  return (
    <header className="fixed top-0 left-[260px] right-0 h-16 bg-surface/85 backdrop-blur-xl z-40 flex items-center justify-between px-space-margin shadow-[0_1px_8px_rgba(0,0,0,0.04)]">
      <div className="flex items-center w-full max-w-lg">
        <div className="relative w-full flex items-center">
          <span className="material-symbols-outlined absolute left-space-sm text-on-surface-variant text-[20px]">search</span>
          <input 
            className="w-full bg-surface-container-low text-on-surface placeholder:text-on-surface-variant font-body-md text-body-md rounded-lg pl-10 pr-12 py-2 focus:outline-none focus:ring-1 focus:ring-primary-container" 
            placeholder="Search files, folders, people..." 
            type="text" 
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
          <span className="absolute right-space-sm px-1.5 py-0.5 rounded bg-surface-container-highest text-on-surface-variant font-label-mono text-caption">⌘K</span>
        </div>
      </div>
      <div className="flex items-center gap-space-md">
        <button className="relative p-space-xs rounded-lg text-on-surface-variant hover:bg-surface-container-high hover:text-on-surface transition-colors flex items-center justify-center">
          <span className="material-symbols-outlined text-[22px]">notifications</span>
          <span className="absolute top-1 right-1 w-2 h-2 rounded-full bg-primary-container"></span>
        </button>
        <button className="p-space-xs rounded-lg text-on-surface-variant hover:bg-surface-container-high hover:text-on-surface transition-colors flex items-center justify-center">
          <span className="material-symbols-outlined text-[22px]">help</span>
        </button>
        <div className="flex items-center gap-space-xs pl-space-xs cursor-pointer group">
          <div className="relative">
            <div className="w-8 h-8 rounded-full bg-primary-container text-on-primary-container flex items-center justify-center font-bold text-[12px]">
              {user?.avatarInitials || 'U'}
            </div>
            <span className="absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full bg-primary-container ring-2 ring-surface"></span>
          </div>
          <span className="material-symbols-outlined text-on-surface-variant group-hover:text-on-surface text-[18px] transition-colors">keyboard_arrow_down</span>
        </div>
      </div>
    </header>
  );
}
