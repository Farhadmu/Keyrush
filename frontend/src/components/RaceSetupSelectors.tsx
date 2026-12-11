'use client';

import React from 'react';
import { Camera } from 'lucide-react';
import {
  TRACK_THEMES,
  CAMERA_PRESETS,
  TrackTheme,
  CameraMode,
} from '../game/three/TrackCatalog';

interface TrackEnvironmentSelectorProps {
  value: TrackTheme;
  onChange: (theme: TrackTheme) => void;
  disabled?: boolean;
  compact?: boolean;
}

export function TrackEnvironmentSelector({
  value,
  onChange,
  disabled = false,
  compact = false,
}: TrackEnvironmentSelectorProps) {
  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <label className="text-xs font-mono font-bold text-text-muted uppercase tracking-wider">
          3D Track Environment
        </label>
        <span className="text-[10px] font-mono text-accent">
          {TRACK_THEMES.find((t) => t.id === value)?.badge || 'Select Scene'}
        </span>
      </div>

      <div className={`grid grid-cols-1 sm:grid-cols-2 ${compact ? 'lg:grid-cols-3' : 'lg:grid-cols-3'} gap-2.5`}>
        {TRACK_THEMES.map((theme) => {
          const isSelected = value === theme.id;
          return (
            <button
              key={theme.id}
              type="button"
              disabled={disabled}
              onClick={() => onChange(theme.id)}
              className={`group relative rounded-xl border overflow-hidden text-left transition-all disabled:opacity-60 ${
                isSelected
                  ? 'border-accent bg-accent/10 ring-1 ring-accent/40 shadow-md shadow-accent/15'
                  : 'border-white/10 bg-surface-dark/70 hover:border-white/25'
              }`}
            >
              {/* Demo Preview Pic */}
              <div className="relative h-20 w-full overflow-hidden bg-slate-900">
                <img
                  src={theme.previewImage}
                  alt={theme.name}
                  className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-transparent" />
                <span className="absolute top-1.5 right-1.5 px-1.5 py-0.5 rounded bg-black/65 backdrop-blur-sm text-[9px] font-mono font-bold text-white border border-white/15">
                  {theme.badge}
                </span>
                {isSelected && (
                  <span className="absolute top-1.5 left-1.5 px-1.5 py-0.5 rounded bg-accent text-black text-[9px] font-mono font-black">
                    SELECTED
                  </span>
                )}
              </div>

              <div className="p-2.5">
                <div className="flex items-center space-x-1.5">
                  <span className={`h-2 w-2 rounded-full flex-shrink-0 ${theme.dot}`} />
                  <span className={`text-xs font-bold truncate ${isSelected ? 'text-text' : 'text-text-muted'}`}>
                    {theme.name}
                  </span>
                </div>
                {!compact && (
                  <div className="text-[10px] text-text-dim mt-0.5 line-clamp-1">{theme.desc}</div>
                )}
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}

interface CameraAngleSelectorProps {
  value: CameraMode;
  onChange: (mode: CameraMode) => void;
  disabled?: boolean;
}

export function CameraAngleSelector({
  value,
  onChange,
  disabled = false,
}: CameraAngleSelectorProps) {
  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <span className="text-xs font-mono font-bold text-text-muted uppercase tracking-wider flex items-center space-x-1.5">
          <Camera className="h-3.5 w-3.5 text-primary" />
          <span>Camera Angle & Height</span>
        </span>
        <span className="text-[10px] font-mono text-primary">
          {CAMERA_PRESETS.find((c) => c.id === value)?.badge}
        </span>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2">
        {CAMERA_PRESETS.map((cam) => {
          const isSelected = value === cam.id;
          return (
            <button
              key={cam.id}
              type="button"
              disabled={disabled}
              onClick={() => onChange(cam.id)}
              className={`rounded-xl border p-2.5 text-left transition-all disabled:opacity-60 ${
                isSelected
                  ? 'border-primary bg-primary/15 text-text ring-1 ring-primary/40 shadow-sm'
                  : 'border-white/10 bg-surface-dark/70 text-text-muted hover:border-white/25 hover:text-text'
              }`}
            >
              <div className="text-xs font-bold">{cam.shortLabel}</div>
              <div className="text-[10px] text-text-dim mt-0.5 leading-tight">{cam.desc}</div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
