import React from 'react';

const SIZE_CLASSES = {
  xs: {
    box: 'w-6 h-6 text-[10px]',
    emoji: 'text-xs leading-none',
  },
  sm: {
    box: 'w-8 h-8 text-xs',
    emoji: 'text-base leading-none',
  },
  md: {
    box: 'w-11 h-11 text-sm',
    emoji: 'text-xl leading-none',
  },
  lg: {
    box: 'w-16 h-16 text-xl',
    emoji: 'text-3xl leading-none',
  },
};

export default function UserAvatar({
  profile,
  avatar: avatarProp,
  firstName: firstNameProp,
  lastName: lastNameProp,
  size = 'md',
  variant = 'default',
  className = '',
}) {
  const avatar = avatarProp !== undefined ? avatarProp : profile?.avatar;
  const firstName =
    firstNameProp !== undefined ? firstNameProp : profile?.firstName || '';
  const lastName =
    lastNameProp !== undefined ? lastNameProp : profile?.lastName || '';

  const sz = SIZE_CLASSES[size] || SIZE_CLASSES.md;
  const initials = `${(firstName[0] || 'H').toUpperCase()}${
    lastName[0] ? lastName[0].toUpperCase() : firstName[1] ? '' : 'D'
  }`;

  if (avatar?.type === 'photo' && avatar?.value) {
    return (
      <div
        className={`${sz.box} rounded-full overflow-hidden shrink-0 border border-black/10 bg-[#EFEAE0] ${className}`}
      >
        <img
          src={avatar.value}
          alt={firstName || 'Avatar'}
          className="w-full h-full object-cover"
        />
      </div>
    );
  }

  if (avatar?.type === 'preset' && avatar?.emoji) {
    return (
      <div
        className={`${sz.box} rounded-full flex items-center justify-center shrink-0 border border-black/10 ${className}`}
        style={{ backgroundColor: avatar.bg || '#EFE5D8' }}
      >
        <span className={sz.emoji}>{avatar.emoji}</span>
      </div>
    );
  }

  const fallbackColors =
    variant === 'dark'
      ? 'bg-white/15 text-white border border-white/15'
      : 'bg-[#1F201D] text-white';

  return (
    <div
      className={`${sz.box} rounded-full font-extrabold flex items-center justify-center shrink-0 ${fallbackColors} ${className}`}
    >
      {initials}
    </div>
  );
}
