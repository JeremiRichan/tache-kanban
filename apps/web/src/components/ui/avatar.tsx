import { getInitials } from '@/lib/utils';
import type { User } from '@/lib/types';

interface AvatarProps {
  user: User;
  size?: 'sm' | 'md';
}

const sizes = {
  sm: 'h-6 w-6 text-[10px]',
  md: 'h-8 w-8 text-xs',
};

export function Avatar({ user, size = 'sm' }: AvatarProps) {
  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center rounded-full font-semibold text-white ring-2 ring-white ${sizes[size]}`}
      style={{ backgroundColor: user.avatarColor }}
      title={user.name}
      aria-hidden="true"
    >
      {getInitials(user.name)}
    </span>
  );
}
