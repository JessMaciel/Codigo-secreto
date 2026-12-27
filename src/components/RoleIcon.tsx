import { Flame, Leaf, Minus, Shield, Skull } from 'lucide-react';
import type { CardRole } from '../types/game';

interface RoleIconProps {
  role: CardRole;
  className?: string;
}

export function RoleIcon({ role, className = 'w-3.5 h-3.5' }: RoleIconProps) {
  switch (role) {
    case 'red':
      return <Flame className={className} aria-hidden="true" />;
    case 'blue':
      return <Shield className={className} aria-hidden="true" />;
    case 'green':
      return <Leaf className={className} aria-hidden="true" />;
    case 'neutral':
      return <Minus className={className} aria-hidden="true" />;
    case 'assassin':
      return <Skull className={className} aria-hidden="true" />;
  }
}
