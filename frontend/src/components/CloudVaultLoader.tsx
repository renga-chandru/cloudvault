import React from 'react';

export default function CloudVaultLoader({ size = 64 }: { size?: number }) {
  return (
    <div className="relative flex items-center justify-center" style={{ width: size, height: size }}>
      {/* Outer rotating ring */}
      <div 
        className="absolute inset-0 rounded-full border border-white/80 border-t-transparent animate-spin"
        style={{ animationDuration: '1.5s' }}
      ></div>
      
      {/* Subtle glow behind */}
      <div className="absolute inset-0 rounded-full bg-primary/20 blur-md scale-75"></div>
      
      {/* Center logo */}
      <img src="/assets/logo.svg" alt="Loading" className="w-1/2 h-1/2 object-contain relative z-10" />
    </div>
  );
}
