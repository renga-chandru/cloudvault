import { useAuthStore } from '../store/authStore';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useState, useEffect, useRef } from 'react';

interface TopBarProps {
  onToggleMobileNav?: () => void;
  isMobileNavOpen?: boolean;
}

export default function TopBar({ onToggleMobileNav, isMobileNavOpen = false }: TopBarProps) {
  const { user } = useAuthStore();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const urlQuery = searchParams.get('q') || '';
  const [prevUrlQuery, setPrevUrlQuery] = useState(urlQuery);
  const [searchQuery, setSearchQuery] = useState(urlQuery);
  const searchInputRef = useRef<HTMLInputElement>(null);

  if (urlQuery !== prevUrlQuery) {
    setPrevUrlQuery(urlQuery);
    setSearchQuery(urlQuery);
  }

  useEffect(() => {
    const handler = setTimeout(() => {
      if (searchQuery.trim()) {
        navigate(`/search?q=${encodeURIComponent(searchQuery.trim())}`);
      } else if (searchParams.has('q')) {
        navigate(`/`);
      }
    }, 400);
    return () => clearTimeout(handler);
  }, [searchQuery, navigate, searchParams]);

  // Global keyboard shortcut to focus search input (Cmd+K / Ctrl+K)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  return (
    <header className="fixed top-0 left-0 lg:left-[260px] right-0 h-16 bg-surface/85 backdrop-blur-xl z-30 flex items-center justify-between px-3 sm:px-6 border-b border-border-subtle/50 transition-[left] duration-200 shadow-[0_1px_8px_rgba(0,0,0,0.04)]">
      {/* Left: Mobile Nav Toggle & Search */}
      <div className="flex items-center w-full max-w-lg min-w-0 mr-2 sm:mr-4">
        {/* Mobile Hamburger Button */}
        <button
          type="button"
          onClick={onToggleMobileNav}
          className="lg:hidden p-2 -ml-1 mr-2 rounded-lg text-on-surface-variant hover:text-on-surface hover:bg-surface-container transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary shrink-0"
          aria-label={isMobileNavOpen ? "Close navigation menu" : "Open navigation menu"}
          aria-expanded={isMobileNavOpen}
          aria-controls="app-sidebar"
        >
          <span className="material-symbols-outlined text-[24px]">menu</span>
        </button>

        {/* Search Bar */}
        <div className="relative w-full flex items-center min-w-0">
          <span 
            className="material-symbols-outlined absolute left-3 text-on-surface-variant text-[20px] pointer-events-none select-none"
            aria-hidden="true"
          >
            search
          </span>
          <input 
            ref={searchInputRef}
            aria-label="Search files, folders, and shared items"
            className="w-full bg-surface-container-low text-on-surface placeholder:text-on-surface-variant font-body-md text-body-md rounded-lg pl-9 pr-3 sm:pr-12 py-2 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-primary border border-border-subtle/50 transition-colors" 
            placeholder="Search files, folders, people..." 
            type="search" 
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
          <kbd 
            className="hidden sm:inline-flex items-center absolute right-3 px-1.5 py-0.5 rounded bg-surface-container-highest text-on-surface-variant font-label-mono text-[11px] pointer-events-none border border-border-subtle/40"
            aria-hidden="true"
          >
            ⌘K
          </kbd>
        </div>
      </div>

      {/* Right: Actions and User Info */}
      <div className="flex items-center gap-1 sm:gap-2 shrink-0">
        <button 
          type="button"
          className="relative p-2 rounded-lg text-on-surface-variant hover:bg-surface-container hover:text-on-surface transition-colors flex items-center justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          aria-label="Notifications"
        >
          <span className="material-symbols-outlined text-[20px] sm:text-[22px]">notifications</span>
          <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-primary-container" aria-hidden="true"></span>
        </button>
        <button 
          type="button"
          className="p-2 rounded-lg text-on-surface-variant hover:bg-surface-container hover:text-on-surface transition-colors hidden sm:flex items-center justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          aria-label="Help and resources"
        >
          <span className="material-symbols-outlined text-[20px] sm:text-[22px]">help</span>
        </button>
        <div 
          className="flex items-center gap-1 pl-1 cursor-pointer group rounded-lg p-1 hover:bg-surface-container transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          role="button"
          tabIndex={0}
          aria-label="User account menu"
        >
          <div className="relative shrink-0">
            <div className="w-8 h-8 rounded-full bg-primary-container text-on-primary-container flex items-center justify-center font-bold text-[12px] ring-1 ring-border-subtle/50">
              {user?.avatarInitials || 'U'}
            </div>
            <span className="absolute bottom-0 right-0 w-2 h-2 rounded-full bg-primary-container ring-2 ring-surface" aria-hidden="true"></span>
          </div>
          <span className="material-symbols-outlined text-on-surface-variant group-hover:text-on-surface text-[18px] transition-colors hidden sm:inline-block">
            keyboard_arrow_down
          </span>
        </div>
      </div>
    </header>
  );
}
