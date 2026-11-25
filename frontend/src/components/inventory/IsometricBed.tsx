import React from 'react';
import { BedStatus } from '../../types/inventory.types';

export interface IsometricBedProps {
  id: number;
  bedNumber?: string;
  bedCode: string;
  status: BedStatus;
  label?: string;
  occupantName?: string | null;
  agreedRent?: number | null;
  selected?: boolean;
  disabled?: boolean;
  onClick?: () => void;
  size?: 'sm' | 'md' | 'lg';
}

export const IsometricBed: React.FC<IsometricBedProps> = ({
  bedCode,
  status,
  label,
  occupantName,
  selected = false,
  disabled = false,
  onClick,
  size = 'md',
}) => {
  const isAvailable = status === 'AVAILABLE';
  const isOccupied = status === 'OCCUPIED';

  // Palette based on status
  const theme = isAvailable
    ? {
        duvetTop: '#10b981', // emerald-500
        duvetSide: '#059669', // emerald-600
        duvetFront: '#047857', // emerald-700
        pillow: '#d1fae5', // emerald-100
        sheetTop: '#ecfdf5', // emerald-50
        accentPill: 'bg-emerald-50 text-emerald-700 border-emerald-200',
        statusLabel: 'Available',
        ringFocus: 'focus:ring-emerald-500',
        borderHover: 'hover:border-emerald-300',
      }
    : isOccupied
    ? {
        duvetTop: '#f43f5e', // rose-500
        duvetSide: '#e11d48', // rose-600
        duvetFront: '#be123c', // rose-700
        pillow: '#ffe4e6', // rose-100
        sheetTop: '#fff1f2', // rose-50
        accentPill: 'bg-rose-50 text-rose-700 border-rose-200',
        statusLabel: 'Occupied',
        ringFocus: 'focus:ring-rose-500',
        borderHover: 'hover:border-rose-300',
      }
    : {
        duvetTop: '#94a3b8', // slate-400
        duvetSide: '#64748b', // slate-500
        duvetFront: '#475569', // slate-600
        pillow: '#f1f5f9', // slate-100
        sheetTop: '#f8fafc', // slate-50
        accentPill: 'bg-slate-100 text-slate-700 border-slate-300',
        statusLabel: 'Maintenance',
        ringFocus: 'focus:ring-slate-500',
        borderHover: 'hover:border-slate-300',
      };

  const displayLabel = label || bedCode.split('-').pop() || bedCode;
  const accessibleName = `Bed ${displayLabel}, ${theme.statusLabel}${occupantName ? `, Occupant: ${occupantName}` : ''}`;

  const dimensions = {
    sm: { width: 110, height: 95 },
    md: { width: 140, height: 120 },
    lg: { width: 180, height: 150 },
  }[size];

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (disabled || !onClick) return;
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      onClick();
    }
  };

  return (
    <div
      role="button"
      tabIndex={disabled ? -1 : 0}
      aria-label={accessibleName}
      aria-disabled={disabled}
      onClick={!disabled ? onClick : undefined}
      onKeyDown={handleKeyDown}
      className={`group relative flex flex-col items-center justify-between rounded-xl p-3 transition-all duration-200 select-none outline-none ${
        disabled
          ? 'cursor-not-allowed opacity-60'
          : 'cursor-pointer hover:-translate-y-1 hover:shadow-md'
      } ${
        selected
          ? 'ring-2 ring-indigo-600 bg-indigo-50/60 border-indigo-300'
          : 'bg-white border border-slate-200 shadow-sm'
      } ${!disabled ? `${theme.borderHover} ${theme.ringFocus}` : ''} focus:ring-2 focus:ring-offset-2`}
    >
      {/* Bed Top Header: Label & Status Indicator */}
      <div className="w-full flex items-center justify-between gap-1 mb-1">
        <span className="font-bold text-xs uppercase tracking-wider text-slate-800">
          Bed {displayLabel}
        </span>
        <span
          className={`inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-semibold border ${theme.accentPill}`}
        >
          {theme.statusLabel}
        </span>
      </div>

      {/* Isometric SVG Vector Illustration */}
      <div className="relative flex items-center justify-center my-1">
        <svg
          width={dimensions.width}
          height={dimensions.height}
          viewBox="0 0 200 170"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="transition-transform duration-200 group-hover:scale-105"
        >
          <defs>
            {/* Ground Shadow Gradient */}
            <radialGradient id={`shadow-${bedCode}`} cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#0f172a" stopOpacity="0.18" />
              <stop offset="100%" stopColor="#0f172a" stopOpacity="0" />
            </radialGradient>

            {/* Frame Wood Gradients */}
            <linearGradient id={`headboard-${bedCode}`} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#475569" />
              <stop offset="100%" stopColor="#334155" />
            </linearGradient>
            <linearGradient id={`frame-${bedCode}`} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#64748b" />
              <stop offset="100%" stopColor="#475569" />
            </linearGradient>
          </defs>

          {/* 1. Ground Ambient Shadow */}
          <ellipse cx="100" cy="140" rx="72" ry="22" fill={`url(#shadow-${bedCode})`} />

          {/* 2. Headboard (Back Corner) */}
          <path
            d="M 55 45 L 95 22 L 105 28 L 65 51 Z"
            fill="#334155"
          />
          <path
            d="M 55 45 L 65 51 L 65 95 L 55 89 Z"
            fill="#1e293b"
          />
          <path
            d="M 65 51 L 105 28 L 105 72 L 65 95 Z"
            fill={`url(#headboard-${bedCode})`}
          />

          {/* 3. Bed Frame Foundation (Wooden Base) */}
          {/* Back leg */}
          <rect x="98" y="65" width="6" height="25" rx="1" fill="#1e293b" />
          {/* Left leg */}
          <rect x="56" y="86" width="6" height="30" rx="1" fill="#1e293b" />
          {/* Right leg */}
          <rect x="144" y="80" width="6" height="30" rx="1" fill="#1e293b" />
          {/* Front leg */}
          <rect x="102" y="118" width="7" height="30" rx="1" fill="#0f172a" />

          {/* Side Frame Left */}
          <path
            d="M 58 102 L 104 128 L 104 136 L 58 110 Z"
            fill="#334155"
          />
          {/* Side Frame Right */}
          <path
            d="M 104 128 L 148 102 L 148 110 L 104 136 Z"
            fill="#475569"
          />

          {/* 4. Mattress Base (White/Cream underlayer) */}
          {/* Mattress Top */}
          <path
            d="M 103 48 L 146 72 L 104 97 L 61 73 Z"
            fill={theme.sheetTop}
            stroke="#cbd5e1"
            strokeWidth="0.8"
          />
          {/* Mattress Left Edge */}
          <path
            d="M 61 73 L 104 97 L 104 105 L 61 81 Z"
            fill="#cbd5e1"
          />
          {/* Mattress Right Edge */}
          <path
            d="M 104 97 L 146 72 L 146 80 L 104 105 Z"
            fill="#94a3b8"
          />

          {/* 5. Isometric Pillow (Near Headboard) */}
          {/* Pillow Shadow */}
          <ellipse cx="88" cy="62" rx="18" ry="7" fill="#64748b" opacity="0.25" />
          {/* Pillow Top Face */}
          <path
            d="M 86 51 L 105 62 L 91 70 L 72 59 Z"
            fill={theme.pillow}
            stroke="#94a3b8"
            strokeWidth="0.75"
          />
          {/* Pillow Left Face */}
          <path
            d="M 72 59 L 91 70 L 91 74 L 72 63 Z"
            fill="#cbd5e1"
          />
          {/* Pillow Right Face */}
          <path
            d="M 91 70 L 105 62 L 105 66 L 91 74 Z"
            fill="#94a3b8"
          />

          {/* 6. Duvet / Blanket (Covering bottom 65% of mattress) */}
          {/* Duvet Top Surface */}
          <path
            d="M 77 82 L 120 57 L 146 72 L 104 97 Z"
            fill={theme.duvetTop}
          />
          {/* Duvet Fold / Turn-down trim highlight */}
          <path
            d="M 77 82 L 120 57 L 122 58 L 79 83 Z"
            fill="#ffffff"
            opacity="0.45"
          />
          {/* Duvet Left Drape Edge */}
          <path
            d="M 77 82 L 104 97 L 104 117 L 77 102 Z"
            fill={theme.duvetSide}
          />
          {/* Duvet Right Drape Edge */}
          <path
            d="M 104 97 L 146 72 L 146 92 L 104 117 Z"
            fill={theme.duvetFront}
          />
          {/* Crease line highlight */}
          <path
            d="M 104 97 L 104 117"
            stroke="#ffffff"
            strokeWidth="0.75"
            opacity="0.3"
          />
        </svg>
      </div>

      {/* Bed Footer: Occupant Name or Call to Action */}
      <div className="w-full text-center mt-1 pt-1.5 border-t border-slate-100">
        {isOccupied && occupantName ? (
          <div className="truncate text-xs font-medium text-slate-800" title={occupantName}>
            {occupantName}
          </div>
        ) : isAvailable ? (
          <div className="text-[11px] font-medium text-emerald-600 group-hover:underline">
            Click to Allocate
          </div>
        ) : (
          <div className="text-[11px] text-slate-400">
            Unavailable
          </div>
        )}
      </div>
    </div>
  );
};
