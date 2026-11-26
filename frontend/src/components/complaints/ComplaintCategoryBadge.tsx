import React from 'react';
import { ComplaintCategory } from '../../types/complaint.types';
import {
  Zap,
  Droplets,
  Wifi,
  Sparkles,
  Hammer,
  UtensilsCrossed,
  HelpCircle,
} from 'lucide-react';

interface ComplaintCategoryBadgeProps {
  category: ComplaintCategory;
  className?: string;
  size?: 'sm' | 'md';
}

export const ComplaintCategoryBadge: React.FC<ComplaintCategoryBadgeProps> = ({
  category,
  className = '',
  size = 'md',
}) => {
  const sizeClasses = size === 'sm' ? 'px-2 py-0.5 text-xs' : 'px-2.5 py-1 text-xs';
  const iconSize = size === 'sm' ? 'w-3 h-3' : 'w-3.5 h-3.5';

  switch (category) {
    case ComplaintCategory.ELECTRICAL:
      return (
        <span
          className={`inline-flex items-center gap-1.5 rounded-md font-medium bg-amber-50 text-amber-700 border border-amber-200 ${sizeClasses} ${className}`}
        >
          <Zap className={iconSize} />
          <span>Electrical</span>
        </span>
      );
    case ComplaintCategory.PLUMBING:
      return (
        <span
          className={`inline-flex items-center gap-1.5 rounded-md font-medium bg-sky-50 text-sky-700 border border-sky-200 ${sizeClasses} ${className}`}
        >
          <Droplets className={iconSize} />
          <span>Plumbing</span>
        </span>
      );
    case ComplaintCategory.WIFI:
      return (
        <span
          className={`inline-flex items-center gap-1.5 rounded-md font-medium bg-indigo-50 text-indigo-700 border border-indigo-200 ${sizeClasses} ${className}`}
        >
          <Wifi className={iconSize} />
          <span>Wi-Fi</span>
        </span>
      );
    case ComplaintCategory.CLEANING:
      return (
        <span
          className={`inline-flex items-center gap-1.5 rounded-md font-medium bg-teal-50 text-teal-700 border border-teal-200 ${sizeClasses} ${className}`}
        >
          <Sparkles className={iconSize} />
          <span>Cleaning</span>
        </span>
      );
    case ComplaintCategory.CARPENTRY:
      return (
        <span
          className={`inline-flex items-center gap-1.5 rounded-md font-medium bg-orange-50 text-orange-700 border border-orange-200 ${sizeClasses} ${className}`}
        >
          <Hammer className={iconSize} />
          <span>Carpentry</span>
        </span>
      );
    case ComplaintCategory.FOOD:
      return (
        <span
          className={`inline-flex items-center gap-1.5 rounded-md font-medium bg-purple-50 text-purple-700 border border-purple-200 ${sizeClasses} ${className}`}
        >
          <UtensilsCrossed className={iconSize} />
          <span>Food / Mess</span>
        </span>
      );
    case ComplaintCategory.OTHER:
    default:
      return (
        <span
          className={`inline-flex items-center gap-1.5 rounded-md font-medium bg-slate-100 text-slate-700 border border-slate-200 ${sizeClasses} ${className}`}
        >
          <HelpCircle className={iconSize} />
          <span>Other</span>
        </span>
      );
  }
};
