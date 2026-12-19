import React from 'react';

/**
 * Modest corner monogram "AK" topped with Luffy's iconic straw hat.
 */
export const AkMonogram: React.FC<{ className?: string }> = ({ className = '' }) => (
  <div
    dir="ltr"
    title="AK"
    className={`inline-flex flex-col items-center opacity-75 hover:opacity-100 transition-opacity select-none ${className}`}
  >
    <svg
      width="24"
      height="12"
      viewBox="0 0 36 18"
      fill="none"
      className="-mb-1 -rotate-6"
      aria-hidden="true"
    >
      <path
        d="M10 12C10 6.2 13.5 3 18 3C22.5 3 26 6.2 26 12H10Z"
        fill="#facc15"
        stroke="#a16207"
        strokeWidth="1.2"
      />
      <rect x="9.6" y="9.4" width="16.8" height="2.7" rx="0.8" fill="#dc2626" />
      <ellipse
        cx="18"
        cy="12.8"
        rx="16"
        ry="3.1"
        fill="#fde047"
        stroke="#a16207"
        strokeWidth="1.2"
      />
    </svg>
    <span className="font-mono-num text-[10px] font-extrabold tracking-widest text-slate-400 leading-none">
      AK
    </span>
  </div>
);
