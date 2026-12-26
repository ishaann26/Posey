import React from 'react';

interface BrandLogoProps {
  variant?: 'horizontal' | 'full' | 'mark';
  className?: string;
  height?: number;
}

/**
 * Renders the user's uploaded POSEY logo cleanly in BOTH Day (white) and Night (black) modes.
 * Uses pure CSS visibility switching keyed on <meta name="color-scheme"> + prefers-color-scheme
 * so there is zero flash of the wrong logo variant.
 */
export function BrandLogo({ variant = 'horizontal', className = '', height = 34 }: BrandLogoProps) {
  if (variant === 'full') {
    return (
      <div className={`inline-flex items-center select-none ${className}`}>
        <img
          src="/logo-full-light.png"
          alt="POSEY — AI Posture & Fitness Assistant"
          style={{ height }}
          className="posey-logo-for-light w-auto object-contain"
        />
        <img
          src="/logo-full-dark.png"
          alt="POSEY — AI Posture & Fitness Assistant"
          style={{ height }}
          className="posey-logo-for-dark w-auto object-contain"
        />
      </div>
    );
  }

  if (variant === 'mark') {
    return (
      <div className={`inline-flex items-center justify-center select-none shrink-0 ${className}`}>
        <img
          src="/logo-mark-light.png"
          alt="POSEY"
          style={{ height, width: height }}
          className="posey-logo-for-light object-contain"
        />
        <img
          src="/logo-mark-dark.png"
          alt="POSEY"
          style={{ height, width: height }}
          className="posey-logo-for-dark object-contain"
        />
      </div>
    );
  }

  // Horizontal lockup pairing the uploaded P-mark and Posey wordmark cleanly
  return (
    <div className={`inline-flex items-center gap-2.5 select-none ${className}`}>
      <div className="shrink-0">
        <img
          src="/logo-mark-light.png"
          alt=""
          style={{ height: height, width: height }}
          className="posey-logo-for-light object-contain"
        />
        <img
          src="/logo-mark-dark.png"
          alt=""
          style={{ height: height, width: height }}
          className="posey-logo-for-dark object-contain"
        />
      </div>
      <div className="shrink-0">
        <img
          src="/logo-word-light.png"
          alt="POSEY"
          style={{ height: Math.round(height * 0.62) }}
          className="posey-logo-for-light w-auto object-contain"
        />
        <img
          src="/logo-word-dark.png"
          alt="POSEY"
          style={{ height: Math.round(height * 0.62) }}
          className="posey-logo-for-dark w-auto object-contain"
        />
      </div>
    </div>
  );
}
