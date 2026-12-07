import React from 'react';
import type { LucideIcon } from 'lucide-react';

export interface CategoryTileProps {
  title: string;
  description: string;
  icon: LucideIcon;
  featured?: boolean;
  isHighlighted?: boolean;
  isDimmed?: boolean;
  onClick: () => void;
}

export const CategoryTile: React.FC<CategoryTileProps> = ({
  title,
  description,
  icon: Icon,
  featured = false,
  isHighlighted = false,
  isDimmed = false,
  onClick
}) => {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`group relative rounded-2xl p-4 sm:p-6 lg:p-7 text-left flex flex-col justify-between transition-all duration-200 cursor-pointer focus-visible:ring-2 focus-visible:ring-white focus-visible:outline-none ${
        featured
          ? 'col-span-2 min-h-[140px] sm:min-h-[175px] lg:min-h-[210px]'
          : 'col-span-1 min-h-[140px] sm:min-h-[175px] lg:min-h-[210px]'
      } ${
        isHighlighted
          ? 'bg-[linear-gradient(145deg,#f5224e_0%,#cc1239_42%,#7d0921_100%)] border border-white/55 shadow-[inset_0_1px_2px_rgba(255,255,255,0.5),inset_0_-1px_1px_rgba(0,0,0,0.35),0_16px_36px_-8px_rgba(220,20,60,0.75)] -translate-y-0.5'
          : featured
          ? 'bg-[linear-gradient(145deg,#eb1c47_0%,#bf1135_44%,#70081d_100%)] border border-white/35 hover:border-white/60 shadow-[inset_0_1px_2px_rgba(255,255,255,0.45),inset_0_-1px_1px_rgba(0,0,0,0.35),0_14px_32px_-8px_rgba(220,20,60,0.65)] hover:shadow-[inset_0_1px_2px_rgba(255,255,255,0.55),0_18px_38px_-6px_rgba(220,20,60,0.8)] hover:-translate-y-0.5'
          : 'bg-[linear-gradient(145deg,#dc143c_0%,#a80e2d_48%,#630619_100%)] border border-white/25 hover:border-white/50 shadow-[inset_0_1px_1px_rgba(255,255,255,0.38),inset_0_-1px_1px_rgba(0,0,0,0.35),0_12px_28px_-10px_rgba(220,20,60,0.55)] hover:shadow-[inset_0_1px_2px_rgba(255,255,255,0.5),0_16px_34px_-8px_rgba(220,20,60,0.75)] hover:-translate-y-0.5'
      } ${isDimmed ? 'opacity-45' : 'opacity-100'}`}
    >
      {/* Wyłącznie ikona */}
      <div
        className="w-10 h-10 sm:w-12 sm:h-12 rounded-xl border border-white/30 bg-white/15 text-white backdrop-blur-sm shadow-[inset_0_1px_0_rgba(255,255,255,0.35)] flex items-center justify-center mb-4 transition-colors duration-200 shrink-0 group-hover:bg-white group-hover:border-white group-hover:text-[#9e0e2b]"
      >
        <Icon size={22} />
      </div>

      {/* Wyłącznie nazwa i jedno zdanie opisu */}
      <div className="w-full">
        <h2 className="text-sm sm:text-lg lg:text-xl font-bold text-white leading-snug tracking-tight drop-shadow-sm">
          {title}
        </h2>
        <p className="text-[11px] sm:text-xs lg:text-sm text-rose-100/90 mt-1.5 leading-relaxed line-clamp-2">
          {description}
        </p>
      </div>
    </button>
  );
};
