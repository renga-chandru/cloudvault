import { NavLink } from 'react-router-dom';
import { useAuthStore } from '../store/authStore';

export default function Sidebar() {
  const { user, logout } = useAuthStore();
  
  const navLinkClass = ({ isActive }: { isActive: boolean }) => {
    return `flex items-center gap-space-sm px-space-sm py-2 rounded-lg transition-all ${
      isActive 
        ? 'bg-surface-container-high text-primary font-headline-sm font-semibold shadow-[inset_2px_0_0_0_#00e5ff]' 
        : 'text-on-surface-variant hover:bg-surface-container-high hover:text-on-surface'
    }`;
  };

  return (
    <aside className="fixed left-0 top-0 h-full w-[260px] bg-surface-container-lowest z-50 flex flex-col justify-between shadow-[0_1px_8px_rgba(0,0,0,0.04)]">
      <div className="flex flex-col">
        <div className="h-16 px-space-md flex items-center gap-space-sm bg-surface-container-lowest">
          <img alt="CloudVault Logo" className="h-8 w-auto object-contain" src="/assets/logo.svg" />
          <span className="font-headline-sm text-headline-sm text-on-surface tracking-tight">CloudVault</span>
          <span className="px-space-xs py-0.5 rounded bg-surface-container-highest text-primary font-label-mono text-label-mono">PRO</span>
        </div>
        <div className="px-space-sm py-space-sm">
          <nav className="flex flex-col gap-space-xs">
            <NavLink to="/" end className={navLinkClass}>
              <span className="material-symbols-outlined text-[20px]">grid_view</span>
              <span className="font-body-md text-body-md">Overview</span>
            </NavLink>
            <NavLink to="/files" className={navLinkClass}>
              <span className="material-symbols-outlined text-[20px]">folder</span>
              <span className="font-body-md text-body-md">My Files</span>
            </NavLink>
            <NavLink to="/recent" className={navLinkClass}>
              <span className="material-symbols-outlined text-[20px]">schedule</span>
              <span className="font-body-md text-body-md">Recent</span>
            </NavLink>
            <NavLink to="/favorites" className={navLinkClass}>
              <span className="material-symbols-outlined text-[20px]">star</span>
              <span className="font-body-md text-body-md">Favorites</span>
            </NavLink>
            <NavLink to="/shared" className={navLinkClass}>
              <span className="material-symbols-outlined text-[20px]">group</span>
              <span className="font-body-md text-body-md">Shared with me</span>
            </NavLink>
            <NavLink to="/trash" className={navLinkClass}>
              <span className="material-symbols-outlined text-[20px]">delete</span>
              <span className="font-body-md text-body-md">Trash</span>
            </NavLink>
          </nav>
          <div className="my-space-sm h-[1px] bg-surface-container-highest"></div>
          <nav className="flex flex-col gap-space-xs">
            <NavLink to="/storage" className={navLinkClass}>
              <span className="material-symbols-outlined text-[20px]">cloud</span>
              <span className="font-body-md text-body-md">Storage</span>
            </NavLink>
            <NavLink to="/settings" className={navLinkClass}>
              <span className="material-symbols-outlined text-[20px]">settings</span>
              <span className="font-body-md text-body-md">Settings</span>
            </NavLink>
          </nav>
        </div>
      </div>
      <div className="p-space-sm bg-surface-container-lowest">
        <div className="flex items-center justify-between p-space-sm rounded-xl bg-surface-container-low hover:bg-surface-container transition-colors cursor-pointer group">
          <div className="flex items-center gap-space-sm overflow-hidden">
            <div className="w-8 h-8 rounded-full bg-primary-container text-on-primary-container flex items-center justify-center font-bold text-[12px] shrink-0">
              {user?.avatarInitials || 'U'}
            </div>
            <div className="flex flex-col truncate">
              <span className="font-headline-sm text-body-sm font-semibold text-on-surface truncate">{user?.name || 'User'}</span>
              <span className="font-label-mono text-caption text-on-surface-variant truncate">{user?.email || 'user@cloudvault.io'}</span>
            </div>
          </div>
          <button onClick={logout} className="text-on-surface-variant hover:text-error transition-colors" title="Log out">
            <span className="material-symbols-outlined text-[18px]">logout</span>
          </button>
        </div>
      </div>
    </aside>
  );
}
