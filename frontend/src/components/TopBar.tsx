import { useAuthStore } from '../store/authStore';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useState, useEffect, useRef, useCallback } from 'react';
import axios from 'axios';
import { useTransferStore } from '../store/transferStore';
import CloudVaultLoader from './CloudVaultLoader';

interface TopBarProps {
  onToggleMobileNav?: () => void;
  isMobileNavOpen?: boolean;
}

interface ActivityItem {
  _id: string;
  type: string;
  metadata?: { name?: string };
  createdAt: string;
}

function formatRelativeTime(dateStr: string): string {
  if (!dateStr) return '';
  const date = new Date(dateStr).getTime();
  if (isNaN(date)) return '';
  const diffMs = Date.now() - date;
  const diffMins = Math.round(diffMs / 60000);
  const diffHours = Math.round(diffMs / 3600000);
  const diffDays = Math.round(diffMs / 86400000);

  if (diffMins < 1) return 'Just now';
  if (diffMins < 60) return `${diffMins}m ago`;
  if (diffHours < 24) return `${diffHours}h ago`;
  return `${diffDays}d ago`;
}

const activityTypeMeta: Record<string, { icon: string; color: string; label: string }> = {
  file_uploaded: { icon: 'cloud_upload', color: 'text-primary', label: 'Uploaded' },
  upload: { icon: 'cloud_upload', color: 'text-primary', label: 'Uploaded' },
  folder_created: { icon: 'create_new_folder', color: 'text-[#00daf3]', label: 'Created folder' },
  create_folder: { icon: 'create_new_folder', color: 'text-[#00daf3]', label: 'Created folder' },
  file_deleted: { icon: 'delete', color: 'text-error', label: 'Moved to trash' },
  delete: { icon: 'delete', color: 'text-error', label: 'Moved to trash' },
  folder_deleted: { icon: 'delete', color: 'text-error', label: 'Deleted folder' },
  file_shared: { icon: 'group', color: 'text-secondary', label: 'Shared' },
  share: { icon: 'group', color: 'text-secondary', label: 'Shared' },
  file_renamed: { icon: 'edit', color: 'text-[#00F2FE]', label: 'Renamed' },
  rename: { icon: 'edit', color: 'text-[#00F2FE]', label: 'Renamed' },
  file_favorited: { icon: 'star', color: 'text-[#FFD700]', label: 'Favorited' },
};

export default function TopBar({ onToggleMobileNav, isMobileNavOpen = false }: TopBarProps) {
  const { user, logout } = useAuthStore();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const urlQuery = searchParams.get('q') || '';
  const [prevUrlQuery, setPrevUrlQuery] = useState(urlQuery);
  const [searchQuery, setSearchQuery] = useState(urlQuery);
  const searchInputRef = useRef<HTMLInputElement>(null);

  // Dropdown States
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);
  const [isHelpOpen, setIsHelpOpen] = useState(false);

  // Global Transfer Store
  const { tasks, isProminentCardOpen, setIsProminentCardOpen } = useTransferStore();
  const activeTransfers = tasks.filter(
    (t) => t.state === 'UPLOADING' || t.state === 'DOWNLOADING' || t.state === 'QUEUED'
  );
  const activeCount = activeTransfers.length;
  const latestActiveTask = activeTransfers[0] || tasks[0];

  // Notifications Data State
  const [notifications, setNotifications] = useState<ActivityItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [isLoadingNotifications, setIsLoadingNotifications] = useState(false);

  // Refs for outside click detection
  const profileRef = useRef<HTMLDivElement>(null);
  const notificationsRef = useRef<HTMLDivElement>(null);
  const helpRef = useRef<HTMLDivElement>(null);

  // Non-blocking refresh state
  const [isRefreshing, setIsRefreshing] = useState(false);

  if (urlQuery !== prevUrlQuery) {
    setPrevUrlQuery(urlQuery);
    setSearchQuery(urlQuery);
  }

  const fetchNotifications = useCallback(() => {
    setIsLoadingNotifications(true);
    axios.get('http://localhost:3000/api/activity')
      .then(res => {
        if (Array.isArray(res.data)) {
          setNotifications(res.data);
          setUnreadCount(Math.min(res.data.length, 5));
        }
      })
      .catch(() => {
        setNotifications([]);
      })
      .finally(() => {
        setIsLoadingNotifications(false);
      });
  }, []);

  const handleRefresh = useCallback(() => {
    setIsRefreshing(true);
    window.dispatchEvent(new CustomEvent('cloudvault-refresh'));
    fetchNotifications();
    setTimeout(() => {
      setIsRefreshing(false);
    }, 600);
  }, [fetchNotifications]);

  useEffect(() => {
    let isSubscribed = true;
    axios.get('http://localhost:3000/api/activity')
      .then(res => {
        if (isSubscribed && Array.isArray(res.data)) {
          setNotifications(res.data);
          setUnreadCount(Math.min(res.data.length, 5));
        }
      })
      .catch(() => {});
    return () => {
      isSubscribed = false;
    };
  }, []);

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

  // Outside click listener to dismiss panels
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (profileRef.current && !profileRef.current.contains(target)) {
        setIsProfileOpen(false);
      }
      if (notificationsRef.current && !notificationsRef.current.contains(target)) {
        setIsNotificationsOpen(false);
      }
      if (helpRef.current && !helpRef.current.contains(target)) {
        setIsHelpOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Escape key listener to close active dropdowns
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (isProfileOpen || isNotificationsOpen || isHelpOpen) {
          setIsProfileOpen(false);
          setIsNotificationsOpen(false);
          setIsHelpOpen(false);
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isProfileOpen, isNotificationsOpen, isHelpOpen]);

  const toggleNotifications = () => {
    const next = !isNotificationsOpen;
    setIsNotificationsOpen(next);
    if (next) {
      setIsProfileOpen(false);
      setIsHelpOpen(false);
      fetchNotifications();
    }
  };

  const toggleHelp = () => {
    const next = !isHelpOpen;
    setIsHelpOpen(next);
    if (next) {
      setIsProfileOpen(false);
      setIsNotificationsOpen(false);
    }
  };

  const toggleProfile = () => {
    const next = !isProfileOpen;
    setIsProfileOpen(next);
    if (next) {
      setIsNotificationsOpen(false);
      setIsHelpOpen(false);
    }
  };

  const handleMarkAllRead = () => {
    setUnreadCount(0);
  };

  const handleSignOut = () => {
    setIsProfileOpen(false);
    logout();
    navigate('/login');
  };

  return (
    <header className="fixed top-0 left-0 lg:left-[260px] right-0 h-16 bg-surface/90 backdrop-blur-xl z-30 flex items-center justify-between px-3 sm:px-6 border-b border-border-subtle/50 transition-[left] duration-200 shadow-[0_1px_8px_rgba(0,0,0,0.04)]">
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

      {/* Right: Actions, Notifications, Help, and Profile Menu */}
      <div className="flex items-center gap-1 sm:gap-2 shrink-0">
        {/* Persistent Transfer Status Indicator Pill */}
        {tasks.length > 0 && (
          <button
            type="button"
            id="active-transfers-indicator"
            onClick={() => setIsProminentCardOpen(!isProminentCardOpen)}
            className={`flex items-center gap-2 px-3 py-1.5 rounded-full border transition-all text-caption font-medium select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
              activeCount > 0
                ? 'bg-primary/10 border-primary/40 text-primary hover:bg-primary/20 shadow-[0_0_12px_rgba(0,229,255,0.25)]'
                : 'bg-surface-container border-border-subtle text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high'
            }`}
            title={activeCount > 0 ? `${activeCount} active transfer(s). Click to view details.` : 'Transfers finished. Click to view details.'}
            aria-label={activeCount > 0 ? `${activeCount} active transfers in progress` : 'Transfers complete'}
          >
            {activeCount > 0 ? (
              <>
                <div className="w-4 h-4 flex items-center justify-center shrink-0">
                  <CloudVaultLoader
                    size={18}
                    progress={latestActiveTask?.progress}
                    status="loading"
                    variant="inline"
                    showPercentage={false}
                  />
                </div>
                <span className="font-metric-mono-lg font-bold text-[12px] whitespace-nowrap">
                  {latestActiveTask?.progress !== null && latestActiveTask?.progress !== undefined
                    ? `${latestActiveTask.progress}%`
                    : 'Syncing...'}
                </span>
                {activeCount > 1 && (
                  <span className="text-[10px] bg-primary/20 px-1.5 py-0.2 rounded-full font-label-mono">
                    +{activeCount - 1}
                  </span>
                )}
              </>
            ) : (
              <>
                <span className="material-symbols-outlined text-[16px] text-primary" style={{ fontVariationSettings: "'FILL' 1" }}>
                  check_circle
                </span>
                <span className="font-label-mono text-[11px] whitespace-nowrap">Done</span>
              </>
            )}
          </button>
        )}

        {/* Vault Data Refresh Action Trigger */}
        <button
          type="button"
          id="topbar-refresh-button"
          onClick={handleRefresh}
          className="p-2 rounded-lg transition-colors flex items-center justify-center text-on-surface-variant hover:bg-surface-container hover:text-on-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          aria-label="Refresh vault data"
          title="Refresh vault data"
        >
          <span className={`material-symbols-outlined text-[20px] sm:text-[22px] transition-transform duration-300 ${isRefreshing ? 'animate-spin text-primary' : ''}`}>
            refresh
          </span>
        </button>

        {/* Notifications Flyout Trigger & Panel */}
        <div className="relative" ref={notificationsRef}>
          <button 
            type="button"
            onClick={toggleNotifications}
            className={`relative p-2 rounded-lg transition-colors flex items-center justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
              isNotificationsOpen 
                ? 'bg-surface-container text-primary ring-1 ring-primary/40' 
                : 'text-on-surface-variant hover:bg-surface-container hover:text-on-surface'
            }`}
            aria-label={`Notifications (${unreadCount} unread)`}
            aria-haspopup="dialog"
            aria-expanded={isNotificationsOpen}
            aria-controls="notifications-flyout"
            id="notifications-button"
          >
            <span className="material-symbols-outlined text-[20px] sm:text-[22px]">notifications</span>
            {unreadCount > 0 && (
              <span className="absolute top-1.5 right-1.5 min-w-[8px] h-2 px-0.5 rounded-full bg-primary-container ring-2 ring-surface animate-pulse" aria-hidden="true" />
            )}
          </button>

          {isNotificationsOpen && (
            <div 
              id="notifications-flyout"
              role="region"
              aria-labelledby="notifications-button"
              className="absolute right-0 mt-2 w-[calc(100vw-1.5rem)] sm:w-80 max-w-sm bg-surface-container-low border border-border-medium rounded-xl shadow-panel p-0 z-50 animate-dropdown overflow-hidden"
            >
              {/* Header */}
              <div className="flex items-center justify-between px-4 py-3 border-b border-border-subtle/40 bg-surface-container-lowest/60">
                <div className="flex items-center gap-2">
                  <span className="font-headline-sm text-body-md text-on-surface font-semibold">Notifications</span>
                  {unreadCount > 0 ? (
                    <span className="px-1.5 py-0.5 rounded-full bg-primary/10 text-primary font-label-mono text-[11px] font-semibold border border-primary/20">
                      {unreadCount} new
                    </span>
                  ) : (
                    <span className="px-1.5 py-0.5 rounded-full bg-surface-container-high text-on-surface-variant font-label-mono text-[11px]">
                      Caught up
                    </span>
                  )}
                </div>
                {unreadCount > 0 && (
                  <button 
                    type="button"
                    onClick={handleMarkAllRead}
                    className="font-body-sm text-caption text-primary hover:underline hover:text-primary-fixed focus-visible:outline-none"
                  >
                    Mark read
                  </button>
                )}
              </div>

              {/* Notifications Stream */}
              <div className="max-h-72 overflow-y-auto vault-scrollbar divide-y divide-border-subtle/20">
                {isLoadingNotifications ? (
                  <div className="p-6 text-center text-on-surface-variant font-body-sm flex items-center justify-center gap-2">
                    <span className="w-4 h-4 border-2 border-primary border-t-transparent rounded-full animate-spin"></span>
                    <span>Checking notifications...</span>
                  </div>
                ) : notifications.length === 0 ? (
                  <div className="p-8 text-center flex flex-col items-center justify-center text-on-surface-variant">
                    <div className="w-10 h-10 rounded-full bg-surface-container-high text-on-surface-variant flex items-center justify-center mb-2">
                      <span className="material-symbols-outlined text-[20px]">notifications_paused</span>
                    </div>
                    <span className="font-headline-sm text-body-sm text-on-surface">All caught up</span>
                    <span className="font-body-sm text-caption text-on-surface-variant mt-0.5">No recent activity notifications</span>
                  </div>
                ) : (
                  notifications.slice(0, 6).map((item) => {
                    const meta = activityTypeMeta[item.type] || { icon: 'history', color: 'text-primary', label: 'Activity' };
                    const time = formatRelativeTime(item.createdAt);
                    return (
                      <div 
                        key={item._id} 
                        className="px-4 py-3 hover:bg-surface-container transition-colors flex items-start gap-3 group"
                      >
                        <div className="w-8 h-8 rounded-lg bg-surface-container-high flex items-center justify-center shrink-0 mt-0.5">
                          <span className={`material-symbols-outlined text-[17px] ${meta.color}`}>{meta.icon}</span>
                        </div>
                        <div className="flex flex-col min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-body-md text-body-sm text-on-surface font-medium truncate">
                              {meta.label}
                            </span>
                            <span className="font-label-mono text-[10px] text-on-surface-variant shrink-0">{time}</span>
                          </div>
                          <span className="font-body-sm text-caption text-on-surface-variant truncate">
                            {item.metadata?.name || 'Vault object'}
                          </span>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

              {/* Footer */}
              <div className="px-4 py-2.5 bg-surface-container-lowest/80 border-t border-border-subtle/30 flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => {
                    setIsNotificationsOpen(false);
                    navigate('/recent');
                  }}
                  className="font-body-sm text-caption text-primary hover:text-primary-fixed font-medium flex items-center gap-1 focus-visible:outline-none"
                >
                  <span>View all activity</span>
                  <span className="material-symbols-outlined text-[14px]">chevron_right</span>
                </button>
                <span className="font-label-mono text-[10px] text-on-surface-variant">Live Telemetry</span>
              </div>
            </div>
          )}
        </div>

        {/* Help & Resources Trigger & Panel */}
        <div className="relative" ref={helpRef}>
          <button 
            type="button"
            onClick={toggleHelp}
            className={`p-2 rounded-lg transition-colors hidden sm:flex items-center justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
              isHelpOpen 
                ? 'bg-surface-container text-primary ring-1 ring-primary/40' 
                : 'text-on-surface-variant hover:bg-surface-container hover:text-on-surface'
            }`}
            aria-label="Help and resources"
            aria-haspopup="dialog"
            aria-expanded={isHelpOpen}
            aria-controls="help-panel"
            id="help-button"
          >
            <span className="material-symbols-outlined text-[20px] sm:text-[22px]">help</span>
          </button>

          {isHelpOpen && (
            <div 
              id="help-panel"
              role="dialog"
              aria-labelledby="help-button"
              className="absolute right-0 mt-2 w-84 sm:w-96 bg-surface-container-low border border-border-medium rounded-xl shadow-panel p-0 z-50 animate-dropdown overflow-hidden"
            >
              {/* Header */}
              <div className="flex items-center justify-between px-4 py-3 border-b border-border-subtle/40 bg-surface-container-lowest/60">
                <div className="flex items-center gap-2">
                  <span className="material-symbols-outlined text-primary text-[20px]">help_center</span>
                  <span className="font-headline-sm text-body-md text-on-surface font-semibold">Help & Shortcuts</span>
                </div>
                <button 
                  type="button"
                  onClick={() => setIsHelpOpen(false)}
                  className="p-1 rounded-lg text-on-surface-variant hover:text-on-surface hover:bg-surface-container transition-colors focus-visible:outline-none"
                  aria-label="Close help panel"
                >
                  <span className="material-symbols-outlined text-[18px]">close</span>
                </button>
              </div>

              {/* Shortcuts & Guide Content */}
              <div className="p-4 space-y-4 max-h-96 overflow-y-auto vault-scrollbar">
                <div>
                  <h4 className="font-label-mono text-[11px] text-on-surface-variant uppercase tracking-wider mb-2 font-semibold">
                    Keyboard Shortcuts
                  </h4>
                  <div className="grid grid-cols-2 gap-2">
                    <div className="p-2 rounded-lg bg-surface-container/60 border border-border-subtle/30 flex items-center justify-between">
                      <span className="font-body-sm text-caption text-on-surface">Search</span>
                      <kbd className="px-1.5 py-0.5 rounded bg-surface-container-highest text-primary font-label-mono text-[11px]">⌘K</kbd>
                    </div>
                    <div className="p-2 rounded-lg bg-surface-container/60 border border-border-subtle/30 flex items-center justify-between">
                      <span className="font-body-sm text-caption text-on-surface">Dismiss</span>
                      <kbd className="px-1.5 py-0.5 rounded bg-surface-container-highest text-primary font-label-mono text-[11px]">Esc</kbd>
                    </div>
                    <div className="p-2 rounded-lg bg-surface-container/60 border border-border-subtle/30 flex items-center justify-between">
                      <span className="font-body-sm text-caption text-on-surface">Preview File</span>
                      <kbd className="px-1.5 py-0.5 rounded bg-surface-container-highest text-primary font-label-mono text-[11px]">Enter</kbd>
                    </div>
                    <div className="p-2 rounded-lg bg-surface-container/60 border border-border-subtle/30 flex items-center justify-between">
                      <span className="font-body-sm text-caption text-on-surface">Trash Item</span>
                      <kbd className="px-1.5 py-0.5 rounded bg-surface-container-highest text-primary font-label-mono text-[11px]">Del</kbd>
                    </div>
                  </div>
                </div>

                <div>
                  <h4 className="font-label-mono text-[11px] text-on-surface-variant uppercase tracking-wider mb-2 font-semibold">
                    CloudVault Essentials
                  </h4>
                  <div className="space-y-2 text-caption font-body-sm text-on-surface-variant">
                    <div className="flex items-start gap-2">
                      <span className="material-symbols-outlined text-[16px] text-primary shrink-0 mt-0.5">cloud_upload</span>
                      <span>Drag and drop files anywhere on the interface to initiate instant upload.</span>
                    </div>
                    <div className="flex items-start gap-2">
                      <span className="material-symbols-outlined text-[16px] text-secondary shrink-0 mt-0.5">security</span>
                      <span>Viewer collaborators can read & download; Editors can modify & rename.</span>
                    </div>
                    <div className="flex items-start gap-2">
                      <span className="material-symbols-outlined text-[16px] text-[#FFD700] shrink-0 mt-0.5">star</span>
                      <span>Star critical files to access them quickly from the Favorites sidebar.</span>
                    </div>
                  </div>
                </div>

                {/* System Specs */}
                <div className="p-2.5 rounded-xl bg-surface-container/40 border border-border-subtle/30 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-success"></span>
                    <span className="font-body-sm text-caption text-on-surface">Vault Status: Healthy</span>
                  </div>
                  <span className="font-label-mono text-[11px] text-on-surface-variant">v1.2 PRO</span>
                </div>
              </div>

              {/* Footer */}
              <div className="px-4 py-2.5 bg-surface-container-lowest/80 border-t border-border-subtle/30 flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => {
                    setIsHelpOpen(false);
                    navigate('/settings');
                  }}
                  className="font-body-sm text-caption text-primary hover:text-primary-fixed font-medium focus-visible:outline-none"
                >
                  Configure Settings
                </button>
                <span className="font-label-mono text-[10px] text-on-surface-variant">Encrypted Storage</span>
              </div>
            </div>
          )}
        </div>

        {/* User Account Menu Trigger & Dropdown */}
        <div className="relative" ref={profileRef}>
          <button 
            type="button"
            onClick={toggleProfile}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                toggleProfile();
              }
            }}
            className={`flex items-center gap-1.5 pl-1.5 pr-2 py-1 cursor-pointer rounded-xl transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
              isProfileOpen 
                ? 'bg-surface-container text-on-surface ring-1 ring-primary/40' 
                : 'hover:bg-surface-container text-on-surface-variant hover:text-on-surface'
            }`}
            aria-label="User account menu"
            aria-haspopup="menu"
            aria-expanded={isProfileOpen}
            aria-controls="profile-menu-dropdown"
            id="profile-menu-button"
          >
            <div className="relative shrink-0">
              <div className="w-8 h-8 rounded-full bg-primary-container text-on-primary-container flex items-center justify-center font-bold text-[12px] ring-1 ring-border-subtle/60 shadow-sm">
                {user?.avatarInitials || 'U'}
              </div>
              <span className="absolute bottom-0 right-0 w-2 h-2 rounded-full bg-primary ring-2 ring-surface" aria-hidden="true"></span>
            </div>
            <span className={`material-symbols-outlined text-[18px] transition-transform duration-200 hidden sm:inline-block ${isProfileOpen ? 'rotate-180 text-primary' : ''}`}>
              keyboard_arrow_down
            </span>
          </button>

          {isProfileOpen && (
            <div 
              id="profile-menu-dropdown"
              role="menu"
              aria-labelledby="profile-menu-button"
              className="absolute right-0 mt-2 w-72 bg-surface-container-low border border-border-medium rounded-xl shadow-panel p-0 z-50 animate-dropdown overflow-hidden"
            >
              {/* Account Identity Header */}
              <div className="p-4 border-b border-border-subtle/40 bg-surface-container-lowest/60 flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-primary-container text-on-primary-container flex items-center justify-center font-bold text-[14px] ring-2 ring-primary/30 shrink-0">
                  {user?.avatarInitials || 'U'}
                </div>
                <div className="flex flex-col min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <span className="font-headline-sm text-body-sm font-semibold text-on-surface truncate">
                      {user?.name || 'CloudVault User'}
                    </span>
                    <span className="px-1.5 py-0.2 rounded bg-surface-container-highest text-primary font-label-mono text-[9px] font-bold">
                      PRO
                    </span>
                  </div>
                  <span className="font-label-mono text-caption text-on-surface-variant truncate">
                    {user?.email || 'user@cloudvault.io'}
                  </span>
                </div>
              </div>

              {/* Storage Telemetry Mini Banner */}
              <div className="px-4 py-2.5 bg-surface-container/40 border-b border-border-subtle/30 flex items-center justify-between">
                <span className="font-body-sm text-caption text-on-surface-variant">Allocated Storage</span>
                <span className="font-label-mono text-[11px] text-primary font-semibold">5.0 GB</span>
              </div>

              {/* Menu Actions */}
              <div className="p-1.5 space-y-0.5">
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setIsProfileOpen(false);
                    navigate('/settings');
                  }}
                  className="w-full flex items-center gap-3 px-3 py-2 rounded-lg text-body-sm font-body-md text-on-surface hover:bg-surface-container hover:text-primary transition-colors text-left focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-primary"
                >
                  <span className="material-symbols-outlined text-[18px] text-on-surface-variant">settings</span>
                  <span>Account Settings</span>
                </button>

                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setIsProfileOpen(false);
                    navigate('/storage');
                  }}
                  className="w-full flex items-center gap-3 px-3 py-2 rounded-lg text-body-sm font-body-md text-on-surface hover:bg-surface-container hover:text-primary transition-colors text-left focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-primary"
                >
                  <span className="material-symbols-outlined text-[18px] text-on-surface-variant">cloud</span>
                  <span>Storage Breakdown</span>
                </button>

                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setIsProfileOpen(false);
                    navigate('/files');
                  }}
                  className="w-full flex items-center gap-3 px-3 py-2 rounded-lg text-body-sm font-body-md text-on-surface hover:bg-surface-container hover:text-primary transition-colors text-left focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-primary"
                >
                  <span className="material-symbols-outlined text-[18px] text-on-surface-variant">folder</span>
                  <span>My Files</span>
                </button>
              </div>

              <div className="h-[1px] bg-border-subtle/40 mx-2"></div>

              {/* Sign Out Action */}
              <div className="p-1.5">
                <button
                  type="button"
                  role="menuitem"
                  onClick={handleSignOut}
                  className="w-full flex items-center gap-3 px-3 py-2 rounded-lg text-body-sm font-body-md text-error hover:bg-error/10 hover:text-error transition-colors text-left focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-error"
                >
                  <span className="material-symbols-outlined text-[18px]">logout</span>
                  <span>Sign Out</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
