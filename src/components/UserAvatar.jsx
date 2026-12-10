import React from 'react';

const SIZE_MAP = {
  xs: { box: 'w-7 h-7 rounded-xl', text: 'text-[10px]', emoji: 'text-sm' },
  sm: { box: 'w-9 h-9 rounded-2xl', text: 'text-xs', emoji: 'text-base' },
  md: { box: 'w-11 h-11 rounded-2xl', text: 'text-sm', emoji: 'text-xl' },
  lg: { box: 'w-14 h-14 rounded-2xl', text: 'text-lg', emoji: 'text-2xl' },
};

export default function UserAvatar({
  profile,
  size = 'md',
  className = '',
  fallbackInitials = 'HD',
}) {
  const dims = SIZE_MAP[size] || SIZE_MAP.md;
  const avatar = profile?.avatar;
  const first = profile?.firstName?.[0] || '';
  const last = profile?.lastName?.[0] || '';
  const initials = (first + last || fallbackInitials).toUpperCase();

  if (avatar?.type === 'photo' && avatar?.value) {
    return (
      <div
        className={`${dims.box} overflow-hidden shrink-0 bg-[#EFEAE0] border border-black/5 ${className}`}
      >
        <img
          src={avatar.value}
          alt={profile?.firstName || 'Avatar'}
          className="w-full h-full object-cover"
        />
      </div>
    );
  }

  if (avatar?.type === 'preset' && avatar?.emoji) {
    return (
      <div
        className={`${dims.box} flex items-center justify-center shrink-0 border border-black/5 ${dims.emoji} ${className}`}
        style={{ backgroundColor: avatar.bg || '#EFE5D8' }}
        aria-label={profile?.firstName || 'Avatar'}
      >
        <span className="leading-none select-none">{avatar.emoji}</span>
      </div>
    );
  }

  return (
    <div
      className={`${dims.box} bg-[#1F201D] text-white font-extrabold flex items-center justify-center shrink-0 ${dims.text} ${className}`}
    >
      {initials}
    </div>
  );
}
