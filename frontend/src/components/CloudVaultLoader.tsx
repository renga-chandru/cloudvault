import React from 'react';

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
  /** Visual presentation variant: 'inline' | 'page' | 'fullscreen' | 'overlay' */
  variant?: 'inline' | 'page' | 'fullscreen' | 'overlay';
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
  
  const isDeterminate = progress !== null && progress !== undefined && status !== 'cancelled';
  const clampedProgress = isDeterminate ? Math.min(100, Math.max(0, progress)) : 0;
  const strokeDashoffset = circumference - (circumference * clampedProgress) / 100;

  // Determine stroke color based on status
  let strokeColor = '#00E5FF'; // CloudVault Primary Cyan
  if (status === 'error') strokeColor = '#EF4444';
  else if (status === 'cancelled') strokeColor = '#94A3B8';
  else if (status === 'success') strokeColor = '#00E5FF';

  // Base container layout classes depending on variant
  let containerVariantClasses = 'inline-flex flex-col items-center justify-center';
  if (variant === 'page') {
    containerVariantClasses = 'flex flex-col items-center justify-center py-20 w-full animate-in fade-in duration-300';
  } else if (variant === 'fullscreen') {
    containerVariantClasses = 'fixed inset-0 z-50 flex flex-col items-center justify-center bg-surface/90 backdrop-blur-md animate-in fade-in duration-200';
  } else if (variant === 'overlay') {
    containerVariantClasses = 'absolute inset-0 z-30 flex flex-col items-center justify-center bg-surface-container-lowest/80 backdrop-blur-sm rounded-2xl animate-in fade-in duration-200';
  }

  const accessibleText = ariaLabel || label || (isDeterminate ? `${Math.round(clampedProgress)}% completed` : 'Loading CloudVault...');

  return (
    <div 
      className={`${containerVariantClasses} ${className}`}
      role="status"
      aria-label={accessibleText}
      aria-live="polite"
    >
      {/* Outer circular ring with centered CloudVault logo */}
      <div 
        className="relative flex items-center justify-center shrink-0 select-none" 
        style={{ width: size, height: size }}
      >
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
            stroke="rgba(36, 46, 61, 0.55)" 
            strokeWidth="3.5" 
            fill="none" 
          />

          {isDeterminate ? (
            /* Behavior Two: Determinate Progress Ring (Starts at 12 o'clock, fills clockwise) */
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
              className="origin-center -rotate-90 transition-[stroke-dashoffset] duration-200 ease-out drop-shadow-[0_0_8px_rgba(0,229,255,0.45)]" 
            />
          ) : (
            /* Behavior One: Ordinary Rotating Ring (Smooth clockwise rotation without percentage) */
            <circle 
              cx="50" 
              cy="50" 
              r={radius} 
              stroke={strokeColor} 
              strokeWidth="3.5" 
              strokeLinecap="round" 
              strokeDasharray="72 204.46" 
              fill="none" 
              className="origin-center animate-[spin_1.3s_linear_infinite] motion-reduce:animate-pulse drop-shadow-[0_0_6px_rgba(0,229,255,0.4)]" 
            />
          )}
        </svg>

        {/* Centered CloudVault logo - clearly visible inside the ring */}
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
          <img 
            src="/assets/logo.svg" 
            alt="CloudVault" 
            className="w-[54%] h-[54%] object-contain drop-shadow-sm select-none" 
            draggable={false}
          />
        </div>
      </div>

      {/* Behavior Two: Accurate percentage displayed directly below the logo and ring */}
      {isDeterminate && showPercentage && (
        <div 
          className="font-metric-mono-lg text-primary font-bold tracking-tight text-center mt-2 select-none"
          style={{ fontSize: Math.max(12, Math.round(size * 0.22)) }}
        >
          {Math.round(clampedProgress)}%
        </div>
      )}

      {/* Optional Primary Label */}
      {label && (
        <div className="font-headline-sm text-body-sm text-on-surface font-medium text-center mt-2.5 max-w-xs truncate px-2">
          {label}
        </div>
      )}

      {/* Optional Sublabel / Byte telemetry */}
      {sublabel && (
        <div className="font-label-mono text-caption text-on-surface-variant text-center mt-0.5 max-w-xs truncate px-2">
          {sublabel}
        </div>
      )}

      {/* Screen reader fallback */}
      <span className="sr-only">{accessibleText}</span>
    </div>
  );
}
