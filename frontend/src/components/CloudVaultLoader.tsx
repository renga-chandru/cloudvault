import React, { useState, useEffect, useRef } from 'react';

export interface CloudVaultLoaderProps {
  /** Outer diameter in pixels (e.g. 32, 40, 64, 80, 96). Default is 64 */
  size?: number;
  /** Numeric progress (0 to 100). When null/undefined, renders smooth rotating ring without percentage */
  progress?: number | null;
  /** State of the operation: 'loading' | 'success' | 'error' | 'cancelled' */
  status?: 'loading' | 'success' | 'error' | 'cancelled';
  /** Primary label displayed below loader */
  label?: string;
  /** Secondary label or byte telemetry (e.g. "4.2 MB / 10.5 MB") */
  sublabel?: string;
  /** Visual presentation variant: 'inline' | 'page' | 'fullscreen' | 'overlay' | 'prominent' */
  variant?: 'inline' | 'page' | 'fullscreen' | 'overlay' | 'prominent';
  /** Optional extra classes */
  className?: string;
  /** Accessible description */
  ariaLabel?: string;
  /** Whether to render percentage text directly below (defaults to true for determinate) */
  showPercentage?: boolean;
}

export default function CloudVaultLoader({
  size = 64,
  progress = null,
  status = 'loading',
  label,
  sublabel,
  variant = 'inline',
  className = '',
  ariaLabel,
  showPercentage = true
}: CloudVaultLoaderProps) {
  // SVG circular geometry
  const radius = 44;
  const circumference = 2 * Math.PI * radius; // ~276.46
  
  const isDeterminate = progress !== null && progress !== undefined && status !== 'cancelled' && status !== 'error';
  const targetProgress = isDeterminate ? Math.min(100, Math.max(0, progress)) : 0;

  // Smooth visual progress interpolation (shared between ring and percentage text)
  const [animatedProgress, setAnimatedProgress] = useState(targetProgress);
  const animRef = useRef<number | null>(null);
  const currentProgressRef = useRef(targetProgress);

  useEffect(() => {
    if (!isDeterminate) {
      currentProgressRef.current = targetProgress;
      setAnimatedProgress(targetProgress);
      if (animRef.current) {
        cancelAnimationFrame(animRef.current);
        animRef.current = null;
      }
      return;
    }

    // Check prefers-reduced-motion
    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReducedMotion) {
      currentProgressRef.current = targetProgress;
      setAnimatedProgress(targetProgress);
      return;
    }

    // If target jumps backwards (e.g. new transfer or tab reset), snap immediately
    if (targetProgress < currentProgressRef.current) {
      currentProgressRef.current = targetProgress;
      setAnimatedProgress(targetProgress);
      if (animRef.current) {
        cancelAnimationFrame(animRef.current);
        animRef.current = null;
      }
      return;
    }

    // Frame-rate independent exponential interpolation loop
    let lastTime = performance.now();
    const animate = (now: number) => {
      const dt = Math.min((now - lastTime) / 1000, 0.1);
      lastTime = now;

      const diff = targetProgress - currentProgressRef.current;
      if (Math.abs(diff) < 0.2) {
        currentProgressRef.current = targetProgress;
        setAnimatedProgress(targetProgress);
        animRef.current = null;
        return;
      }

      // Smooth step towards target (reaches ~95% within 220ms, settling smoothly)
      const step = diff * (1 - Math.exp(-14 * dt));
      currentProgressRef.current += step;
      setAnimatedProgress(currentProgressRef.current);

      animRef.current = requestAnimationFrame(animate);
    };

    if (animRef.current) {
      cancelAnimationFrame(animRef.current);
    }
    animRef.current = requestAnimationFrame(animate);

    return () => {
      if (animRef.current) {
        cancelAnimationFrame(animRef.current);
        animRef.current = null;
      }
    };
  }, [targetProgress, isDeterminate, status]);

  const strokeDashoffset = circumference - (circumference * animatedProgress) / 100;

  // Determine stroke color and glow filter based on status
  let strokeColor = '#00E5FF'; // CloudVault Primary Cyan
  let filterGlow = 'drop-shadow(0 0 8px rgba(0, 229, 255, 0.8)) drop-shadow(0 0 16px rgba(0, 229, 255, 0.4))';
  
  if (status === 'error') {
    strokeColor = '#EF4444';
    filterGlow = 'drop-shadow(0 0 8px rgba(239, 68, 68, 0.8)) drop-shadow(0 0 16px rgba(239, 68, 68, 0.4))';
  } else if (status === 'cancelled') {
    strokeColor = '#94A3B8';
    filterGlow = 'none';
  } else if (status === 'success') {
    strokeColor = '#00E5FF';
    filterGlow = 'drop-shadow(0 0 10px rgba(0, 229, 255, 0.9)) drop-shadow(0 0 20px rgba(0, 229, 255, 0.5))';
  }

  // Base container layout classes depending on variant
  let containerVariantClasses = 'inline-flex flex-col items-center justify-center';
  if (variant === 'page') {
    containerVariantClasses = 'flex flex-col items-center justify-center py-20 w-full animate-in fade-in duration-300';
  } else if (variant === 'fullscreen') {
    containerVariantClasses = 'fixed inset-0 z-50 flex flex-col items-center justify-center bg-surface/90 backdrop-blur-md animate-in fade-in duration-200';
  } else if (variant === 'overlay') {
    containerVariantClasses = 'absolute inset-0 z-30 flex flex-col items-center justify-center bg-surface-container-lowest/80 backdrop-blur-sm rounded-2xl animate-in fade-in duration-200';
  } else if (variant === 'prominent') {
    containerVariantClasses = 'flex flex-col items-center justify-center bg-surface-container-low/95 border border-outline-variant/60 rounded-3xl p-8 shadow-2xl backdrop-blur-xl max-w-sm w-full mx-auto animate-in zoom-in-95 duration-200';
  }

  const accessibleText = ariaLabel || label || (isDeterminate ? `${Math.round(animatedProgress)}% completed` : 'Loading CloudVault...');

  return (
    <div 
      className={`${containerVariantClasses} ${className}`}
      role="status"
      aria-label={accessibleText}
      aria-live="polite"
    >
      {/* Outer circular ring with centered CloudVault logo and cyan neon glow */}
      <div 
        className="relative flex items-center justify-center shrink-0 select-none" 
        style={{ width: size, height: size }}
      >
        {/* Subtle ambient cyan radial glow behind logo */}
        <div 
          className="absolute inset-0 rounded-full bg-[radial-gradient(ellipse_at_center,rgba(0,229,255,0.18),transparent_72%)] pointer-events-none motion-reduce:hidden" 
        />

        <svg 
          viewBox="0 0 100 100" 
          className="w-full h-full transform" 
          fill="none" 
          xmlns="http://www.w3.org/2000/svg"
        >
          {/* Outer dark track */}
          <circle 
            cx="50" 
            cy="50" 
            r={radius} 
            stroke="rgba(36, 46, 61, 0.65)" 
            strokeWidth="3.5" 
            fill="none" 
          />

          {isDeterminate ? (
            /* Behavior Two: Determinate Progress Ring (Starts at 12 o'clock, fills clockwise with neon glow, smoothly animated via RAF) */
            <circle 
              cx="50" 
              cy="50" 
              r={radius} 
              stroke={strokeColor} 
              strokeWidth="3.5" 
              strokeLinecap="round" 
              strokeDasharray={circumference} 
              strokeDashoffset={strokeDashoffset} 
              fill="none" 
              className="origin-center -rotate-90" 
              style={{ filter: filterGlow }}
            />
          ) : (
            /* Behavior One: Ordinary Rotating Ring (Smooth clockwise rotation with cyan neon glow, no percentage) */
            <circle 
              cx="50" 
              cy="50" 
              r={radius} 
              stroke={strokeColor} 
              strokeWidth="3.5" 
              strokeLinecap="round" 
              strokeDasharray="72 204.46" 
              fill="none" 
              className="origin-center animate-[spin_1.2s_linear_infinite] motion-reduce:animate-pulse" 
              style={{ filter: filterGlow }}
            />
          )}
        </svg>

        {/* Centered CloudVault logo - circularly cropped to eliminate square background and preserve artwork */}
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
          <div className="w-[68%] h-[68%] rounded-full overflow-hidden bg-[#080C11] border border-primary/25 shadow-[inset_0_0_10px_rgba(0,0,0,0.85),0_0_8px_rgba(0,229,255,0.2)] flex items-center justify-center">
            <img 
              src="/assets/logo.svg" 
              alt="CloudVault" 
              className="w-full h-full object-contain scale-[1.02] select-none pointer-events-none" 
              draggable={false}
            />
          </div>
        </div>
      </div>

      {/* Behavior Two: Prominent accurate percentage displayed directly below the logo and ring, animated in sync */}
      {isDeterminate && showPercentage && (
        <div 
          className="font-metric-mono-lg text-primary font-bold tracking-tight text-center mt-2.5 select-none transition-all"
          style={{ 
            fontSize: variant === 'prominent' ? 28 : Math.max(13, Math.round(size * 0.24)),
            textShadow: '0 0 14px rgba(0, 229, 255, 0.45)'
          }}
        >
          {Math.round(animatedProgress)}%
        </div>
      )}

      {/* Optional Primary Label */}
      {label && (
        <div className="font-headline-sm text-body-sm text-on-surface font-semibold text-center mt-2 max-w-xs truncate px-2">
          {label}
        </div>
      )}

      {/* Optional Sublabel / Byte telemetry */}
      {sublabel && (
        <div className="font-label-mono text-caption text-on-surface-variant text-center mt-0.5 max-w-xs truncate px-2 font-medium">
          {sublabel}
        </div>
      )}

      {/* Screen reader fallback */}
      <span className="sr-only">{accessibleText}</span>
    </div>
  );
}
