import React, { useState } from 'react';
import Icon from './Icon';

export default function InteractiveBeforeAfter({
  beforeImage,
  afterImage,
  altBefore = 'Before report',
  altAfter = 'After resolution',
  className = '',
}) {
  const [sliderPos, setSliderPos] = useState(50);

  if (!afterImage) {
    return (
      <div
        className={`h-72 sm:h-80 w-full rounded-xl overflow-hidden relative border border-slate-200 dark:border-slate-800 shadow-xs bg-slate-100 dark:bg-slate-900 ${className}`}
      >
        {beforeImage ? (
          <img src={beforeImage} alt={altBefore} className="w-full h-full object-cover" />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-xs text-slate-400 font-mono">
            No photo evidence available
          </div>
        )}
        <div className="absolute bottom-3 inset-x-3 bg-white/95 dark:bg-slate-900/95 text-slate-800 dark:text-slate-200 border border-slate-200 dark:border-slate-700 shadow-sm text-xs p-3 rounded-lg backdrop-blur-md flex items-center gap-2">
          <Icon name="clock" className="w-4 h-4 text-amber-500 shrink-0" />
          <span className="text-xs">
            Resolution in progress. Inspection proof photo will appear here when completed.
          </span>
        </div>
      </div>
    );
  }

  return (
    <div
      data-testid="interactive-before-after"
      className={`relative h-80 sm:h-96 w-full rounded-xl overflow-hidden select-none border border-slate-200 dark:border-slate-800 shadow-xs bg-slate-100 dark:bg-slate-900 ${className}`}
    >
      {/* AFTER IMAGE (BOTTOM) */}
      <img src={afterImage} alt={altAfter} className="absolute inset-0 w-full h-full object-cover" />
      <div className="absolute top-3 right-3 bg-emerald-600/95 text-white text-[10px] font-mono px-2.5 py-1 rounded-md shadow-sm font-semibold tracking-wide">
        AFTER RESOLUTION
      </div>

      {/* BEFORE IMAGE (TOP CLIPPED) */}
      <div className="absolute inset-0 overflow-hidden" style={{ width: `${sliderPos}%` }}>
        <img
          src={beforeImage}
          alt={altBefore}
          className="absolute inset-0 w-full h-full object-cover max-w-none"
          style={{ width: '100%', height: '100%' }}
        />
        <div className="absolute top-3 left-3 bg-slate-900/85 text-white text-[10px] font-mono px-2.5 py-1 rounded-md shadow-sm font-semibold tracking-wide">
          BEFORE REPORTED
        </div>
      </div>

      {/* SLIDER DIVIDER LINE & HANDLE */}
      <div className="before-after-divider" style={{ left: `${sliderPos}%` }}>
        <div className="before-after-handle">
          <Icon name="move-horizontal" className="w-4 h-4 text-white stroke-[2.5]" />
        </div>
      </div>

      {/* RANGE INPUT CONTROLLER */}
      <input
        type="range"
        min="0"
        max="100"
        value={sliderPos}
        onChange={(e) => setSliderPos(Number(e.target.value))}
        className="absolute inset-0 w-full h-full opacity-0 cursor-ew-resize z-40"
        aria-label="Before after slider scrub"
      />
    </div>
  );
}
