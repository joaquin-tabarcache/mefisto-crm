import React, { useState } from 'react';

interface UserAvatarProps {
  name: string;
  avatar?: string;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

const COLOR_PALETTE = [
  'bg-[#1D2CE0] text-white',
  'bg-[#065F46] text-white',
  'bg-[#78350F] text-white',
  'bg-[#5B21B6] text-white',
  'bg-[#991B1B] text-white',
  'bg-[#3730A3] text-white',
  'bg-[#115E59] text-white',
  'bg-[#1E293B] text-white',
];

function getStableColor(str: string): string {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = str.charCodeAt(i) + ((hash << 5) - hash);
  }
  const index = Math.abs(hash) % COLOR_PALETTE.length;
  return COLOR_PALETTE[index];
}

function getInitials(name: string): string {
  if (!name) return 'U';
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export const UserAvatar: React.FC<UserAvatarProps> = ({
  name,
  avatar,
  size = 'md',
  className = '',
}) => {
  const [imgError, setImgError] = useState(false);

  // Check if avatar is actually an image URL or just raw initials
  const isLikelyUrl =
    avatar &&
    (avatar.startsWith('http://') ||
      avatar.startsWith('https://') ||
      avatar.startsWith('/') ||
      avatar.startsWith('data:image/'));

  const sizeClasses = {
    sm: 'w-6 h-6 text-[11px]',
    md: 'w-8 h-8 text-xs',
    lg: 'w-10 h-10 text-sm',
  }[size];

  const initials = getInitials(name);
  const colorClass = getStableColor(name);

  if (isLikelyUrl && !imgError) {
    return (
      <img
        src={avatar}
        alt={name}
        onError={() => setImgError(true)}
        className={`${sizeClasses} rounded-full object-cover ring-1 ring-[var(--line)] shrink-0 ${className}`}
      />
    );
  }

  return (
    <div
      className={`${sizeClasses} ${colorClass} rounded-full flex items-center justify-center font-bold tracking-tight shrink-0 shadow-xs ring-1 ring-black/10 select-none ${className}`}
      title={name}
      aria-label={`Avatar de ${name}`}
    >
      {initials}
    </div>
  );
};
