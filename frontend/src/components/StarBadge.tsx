import React from 'react';

interface StarBadgeProps {
  count: bigint | number;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}

export default function StarBadge({ count, size = 'md', className = '' }: StarBadgeProps) {
  const sizeClasses = {
    sm: 'text-sm gap-1',
    md: 'text-base gap-1.5',
    lg: 'text-2xl gap-2',
    xl: 'text-5xl gap-3',
  };

  const emojiSizes = {
    sm: 'text-sm',
    md: 'text-base',
    lg: 'text-2xl',
    xl: 'text-5xl',
  };

  return (
    <span className={`inline-flex items-center font-bold font-display ${sizeClasses[size]} ${className}`}>
      <span className={emojiSizes[size]}>⭐</span>
      <span>{count.toString()}</span>
    </span>
  );
}
