import React from 'react';

interface Props {
  count: number;
  className?: string;
}

export const NotificationBadge: React.FC<Props> = ({ count, className = '' }) => {
  if (count <= 0) return null;

  const displayCount = count > 99 ? '99+' : count;

  return (
    <span
      className={`inline-flex items-center justify-center px-1.5 py-0.5 text-[10px] font-bold leading-none text-white bg-red-500 rounded-full shadow-sm animate-in zoom-in-50 duration-200 ${className}`}
    >
      {displayCount}
    </span>
  );
};
