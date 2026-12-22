import React from 'react';
import {
  Briefcase,
  Car,
  Coins,
  Film,
  Gift,
  GraduationCap,
  HeartPulse,
  Home,
  Laptop,
  Plane,
  Receipt,
  RotateCcw,
  ShieldCheck,
  ShoppingBag,
  ShoppingBasket,
  Tag,
  Target,
  TrendingUp,
  Utensils,
  Wallet,
  Zap,
} from 'lucide-react';
import { getCategoryMeta } from '../../data/categories';

const ICONS = {
  Home,
  Utensils,
  ShoppingBasket,
  Car,
  ShoppingBag,
  Zap,
  HeartPulse,
  Film,
  GraduationCap,
  Plane,
  Receipt,
  Briefcase,
  Laptop,
  TrendingUp,
  Coins,
  RotateCcw,
  Gift,
  Wallet,
  ShieldCheck,
  Target,
  Tag,
};

export function LucideIconByName({ name, className = 'h-4 w-4', strokeWidth = 1.9, style }) {
  const Icon = ICONS[name] || Tag;
  return <Icon className={className} strokeWidth={strokeWidth} style={style} />;
}

export default function CategoryIcon({
  category,
  size = 'md',
  className = '',
}) {
  const meta = getCategoryMeta(category);
  const sizeClass =
    size === 'sm'
      ? 'h-8 w-8 rounded-lg'
      : size === 'lg'
        ? 'h-11 w-11 rounded-xl'
        : 'h-9 w-9 rounded-xl';
  const iconClass =
    size === 'sm' ? 'h-4 w-4' : size === 'lg' ? 'h-5 w-5' : 'h-[18px] w-[18px]';

  return (
    <div
      className={`inline-flex shrink-0 items-center justify-center ${sizeClass} ${meta.softBg} ${className}`}
      aria-hidden="true"
    >
      <LucideIconByName name={meta.icon} className={iconClass} />
    </div>
  );
}
