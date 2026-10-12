import { useState, useEffect, useRef } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import Sidebar from '../components/Sidebar';
import TopBar from '../components/TopBar';
import CloudVaultLoader from '../components/CloudVaultLoader';
import ProminentTransferCard from '../components/ProminentTransferCard';

const sectionLabels: Record<string, string> = {
  '/': 'Loading Overview...',
  '/files': 'Loading My Files...',
  '/recent': 'Loading Recent Files...',
  '/favorites': 'Loading Favorites...',
  '/shared': 'Loading Shared Items...',
  '/trash': 'Loading Trash...',
  '/storage': 'Loading Storage Analytics...',
  '/settings': 'Loading Settings...',
  '/search': 'Searching CloudVault...'
};

export default function DashboardLayout() {
  const [isMobileNavOpen, setIsMobileNavOpen] = useState(false);
  const location = useLocation();

  // Navigation Loading State with calibrated minimal presentation interval
  const [isNavigating, setIsNavigating] = useState(false);
  const [navSectionLabel, setNavSectionLabel] = useState('');
  const lastNavPath = useRef(location.pathname);

  // Close mobile drawer whenever route changes (adjusting state during render)
  const [prevPathname, setPrevPathname] = useState(location.pathname);
  if (location.pathname !== prevPathname) {
    setPrevPathname(location.pathname);
    setIsMobileNavOpen(false);
  }

  // Handle route change transition presentation
  useEffect(() => {
    if (location.pathname !== lastNavPath.current) {
      lastNavPath.current = location.pathname;

      // Check user reduced motion preference
      const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (prefersReducedMotion) {
        setIsNavigating(false);
        return;
      }

      const label = sectionLabels[location.pathname] || 'Loading CloudVault...';
      setNavSectionLabel(label);
      setIsNavigating(true);

      // Calibrated 280ms interval ensures the glowing rotation arc is visibly polished without feeling sluggish
      const timer = setTimeout(() => {
        setIsNavigating(false);
      }, 280);

      return () => clearTimeout(timer);
    }
  }, [location.pathname]);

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
    <div className="min-h-screen bg-surface text-on-surface flex flex-col antialiased selection:bg-primary-container selection:text-on-primary-container">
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
            {isNavigating && (
              <div 
                className="flex flex-col items-center justify-center min-h-[50vh] py-24 animate-in fade-in duration-200 select-none"
                aria-live="polite"
              >
                <CloudVaultLoader 
                  size={76} 
                  label={navSectionLabel}
                  variant="inline"
                />
              </div>
            )}
            <div className={isNavigating ? 'hidden' : 'animate-in fade-in duration-200'}>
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

