import { NavLink } from 'react-router-dom';
import { useAuthStore } from '../store/authStore';

interface SidebarProps {
  isMobileOpen?: boolean;
  onClose?: () => void;
}

export default function Sidebar({ isMobileOpen = false, onClose }: SidebarProps) {
  const { user, logout } = useAuthStore();
  
  const navLinkClass = ({ isActive }: { isActive: boolean }) => {
    return `flex items-center gap-3 px-3 py-2 rounded-lg transition-all duration-150 font-body-md text-body-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
      isActive 
        ? 'bg-surface-container-high text-primary font-semibold shadow-[inset_2px_0_0_0_#00e5ff]' 
        : 'text-on-surface-variant hover:bg-surface-container hover:text-on-surface'
    }`;
  };

  const handleLinkClick = () => {
    if (onClose) {
      onClose();
    }
  };

  return (
    <>
      {/* Mobile Drawer Backdrop */}
      {isMobileOpen && (
        <div 
          className="fixed inset-0 bg-black/60 backdrop-blur-sm z-40 lg:hidden transition-opacity duration-200"
          onClick={onClose}
          aria-hidden="true"
        />
      )}

      {/* Main Sidebar Shell */}
      <aside 
        id="app-sidebar"
        aria-label="Application navigation"
        className={`fixed left-0 top-0 h-full w-[260px] bg-surface-container-lowest border-r border-border-subtle z-50 flex flex-col justify-between shadow-[0_1px_8px_rgba(0,0,0,0.04)] transition-transform duration-200 ease-vault ${
          isMobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        <div className="flex flex-col">
          {/* Header & Logo */}
          <div className="h-16 px-4 flex items-center justify-between border-b border-border-subtle/40 lg:border-b-0 bg-surface-container-lowest">
            <div className="flex items-center gap-2.5">
              <img alt="CloudVault Logo" className="h-8 w-auto object-contain" src="/assets/logo.svg" />
              <span className="font-headline-sm text-headline-sm text-on-surface tracking-tight font-bold">CloudVault</span>
              <span className="px-1.5 py-0.5 rounded bg-surface-container-highest text-primary font-label-mono text-label-mono text-[11px] font-semibold">PRO</span>
            </div>
            {/* Mobile Close Button */}
            <button
              type="button"
              onClick={onClose}
              className="lg:hidden p-1.5 rounded-lg text-on-surface-variant hover:text-on-surface hover:bg-surface-container transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              aria-label="Close navigation drawer"
            >
              <span className="material-symbols-outlined text-[20px]">close</span>
            </button>
          </div>

          {/* Navigation Links */}
          <div className="px-3 py-3">
            <nav className="flex flex-col gap-1" aria-label="Main navigation">
              <NavLink to="/" end className={navLinkClass} onClick={handleLinkClick}>
                <span className="material-symbols-outlined text-[20px] shrink-0">grid_view</span>
                <span>Overview</span>
              </NavLink>
              <NavLink to="/files" className={navLinkClass} onClick={handleLinkClick}>
                <span className="material-symbols-outlined text-[20px] shrink-0">folder</span>
                <span>My Files</span>
              </NavLink>
              <NavLink to="/recent" className={navLinkClass} onClick={handleLinkClick}>
                <span className="material-symbols-outlined text-[20px] shrink-0">schedule</span>
                <span>Recent</span>
              </NavLink>
              <NavLink to="/favorites" className={navLinkClass} onClick={handleLinkClick}>
                <span className="material-symbols-outlined text-[20px] shrink-0">star</span>
                <span>Favorites</span>
              </NavLink>
              <NavLink to="/shared" className={navLinkClass} onClick={handleLinkClick}>
                <span className="material-symbols-outlined text-[20px] shrink-0">group</span>
                <span>Shared with me</span>
              </NavLink>
              <NavLink to="/trash" className={navLinkClass} onClick={handleLinkClick}>
                <span className="material-symbols-outlined text-[20px] shrink-0">delete</span>
                <span>Trash</span>
              </NavLink>
            </nav>

            <div className="my-3 h-[1px] bg-border-subtle"></div>

            <nav className="flex flex-col gap-1" aria-label="System navigation">
              <NavLink to="/storage" className={navLinkClass} onClick={handleLinkClick}>
                <span className="material-symbols-outlined text-[20px] shrink-0">cloud</span>
                <span>Storage</span>
              </NavLink>
              <NavLink to="/settings" className={navLinkClass} onClick={handleLinkClick}>
                <span className="material-symbols-outlined text-[20px] shrink-0">settings</span>
                <span>Settings</span>
              </NavLink>
            </nav>
          </div>
        </div>

        {/* User Card in Footer */}
        <div className="p-3 border-t border-border-subtle/40 bg-surface-container-lowest">
          <div className="flex items-center justify-between p-2 rounded-xl bg-surface-container-low hover:bg-surface-container border border-border-subtle/50 transition-colors">
            <div className="flex items-center gap-2.5 overflow-hidden min-w-0">
              <div className="w-8 h-8 rounded-full bg-primary-container text-on-primary-container flex items-center justify-center font-bold text-[12px] shrink-0">
                {user?.avatarInitials || 'U'}
              </div>
              <div className="flex flex-col truncate min-w-0">
                <span className="font-headline-sm text-body-sm font-semibold text-on-surface truncate">{user?.name || 'User'}</span>
                <span className="font-label-mono text-caption text-on-surface-variant truncate">{user?.email || 'user@cloudvault.io'}</span>
              </div>
            </div>
            <button 
              type="button"
              onClick={logout} 
              className="p-1.5 rounded-lg text-on-surface-variant hover:text-error hover:bg-surface-container-high transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-error shrink-0" 
              title="Log out"
              aria-label="Log out of CloudVault"
            >
              <span className="material-symbols-outlined text-[18px]">logout</span>
            </button>
          </div>
        </div>
      </aside>
    </>
  );
}

