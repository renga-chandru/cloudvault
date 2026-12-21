import { useState, useEffect } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import Sidebar from '../components/Sidebar';
import TopBar from '../components/TopBar';
import ProminentTransferCard from '../components/ProminentTransferCard';

export default function DashboardLayout() {
  const [isMobileNavOpen, setIsMobileNavOpen] = useState(false);
  const location = useLocation();

  // Close mobile drawer whenever route changes (adjusting state during render)
  const [prevPathname, setPrevPathname] = useState(location.pathname);
  if (location.pathname !== prevPathname) {
    setPrevPathname(location.pathname);
    setIsMobileNavOpen(false);
  }

  // Handle Escape key to close mobile drawer
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isMobileNavOpen) {
        setIsMobileNavOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isMobileNavOpen]);

  // Lock body scroll when mobile drawer is open
  useEffect(() => {
    if (isMobileNavOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [isMobileNavOpen]);

  return (
    <div className="min-h-[100dvh] bg-surface text-on-surface flex flex-col antialiased selection:bg-primary-container selection:text-on-primary-container">
      <Sidebar 
        isMobileOpen={isMobileNavOpen} 
        onClose={() => setIsMobileNavOpen(false)} 
      />
      <div className="flex-1 flex flex-col pl-0 lg:pl-[260px] min-w-0 transition-[padding] duration-200">
        <TopBar 
          onToggleMobileNav={() => setIsMobileNavOpen(prev => !prev)} 
          isMobileNavOpen={isMobileNavOpen} 
        />
        <main className="flex-1 pt-16 w-full px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex flex-col w-full gap-y-6 max-w-[1480px] mx-auto pb-16">
            <div className="animate-in fade-in duration-150">
              <Outlet />
            </div>
          </div>
        </main>
      </div>

      {/* Prominent Active Transfer Experience */}
      <ProminentTransferCard />
    </div>
  );
}

