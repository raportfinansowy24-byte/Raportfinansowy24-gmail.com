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
      className={`group relative rounded-2xl p-4 sm:p-6 lg:p-7 text-left flex flex-col justify-between transition-all duration-200 cursor-pointer focus-visible:ring-2 focus-visible:ring-[#DC143C] focus-visible:outline-none ${
        featured
          ? 'col-span-2 min-h-[140px] sm:min-h-[175px] lg:min-h-[210px]'
          : 'col-span-1 min-h-[140px] sm:min-h-[175px] lg:min-h-[210px]'
      } ${
        isHighlighted
          ? 'bg-[linear-gradient(160deg,#181014_0%,#0b0b0f_55%,#08080b_100%)] border border-[#DC143C] shadow-[inset_0_1px_0_rgba(255,255,255,0.12),0_0_26px_-6px_rgba(220,20,60,0.55)] -translate-y-0.5'
          : featured
          ? 'bg-[linear-gradient(160deg,#150d11_0%,#0a0a0e_55%,#08080b_100%)] border border-[#DC143C]/45 hover:border-[#DC143C] shadow-[inset_0_1px_0_rgba(255,255,255,0.1),0_6px_24px_-8px_rgba(220,20,60,0.32)] hover:shadow-[inset_0_1px_0_rgba(255,255,255,0.14),0_8px_28px_-6px_rgba(220,20,60,0.5)] hover:-translate-y-0.5'
          : 'bg-[linear-gradient(160deg,#121216_0%,#0a0a0e_60%,#08080b_100%)] border border-[#DC143C]/30 hover:border-[#DC143C]/85 shadow-[inset_0_1px_0_rgba(255,255,255,0.08),0_6px_22px_-10px_rgba(220,20,60,0.22)] hover:shadow-[inset_0_1px_0_rgba(255,255,255,0.12),0_8px_26px_-6px_rgba(220,20,60,0.45)] hover:-translate-y-0.5'
      } ${isDimmed ? 'opacity-45' : 'opacity-100'}`}
    >
      {/* Wyłącznie ikona */}
      <div
        className="w-11 h-11 sm:w-12 sm:h-12 rounded-full border border-[#DC143C]/35 bg-[#DC143C]/15 text-[#ef4444] shadow-[inset_0_1px_0_rgba(255,255,255,0.15),0_0_14px_-4px_rgba(220,20,60,0.35)] flex items-center justify-center mb-4 transition-all duration-200 shrink-0 group-hover:bg-[#DC143C] group-hover:border-[#ff4d6d]/60 group-hover:text-white group-hover:shadow-[0_0_18px_rgba(220,20,60,0.55)]"
      >
        <Icon size={21} />
      </div>

      {/* Wyłącznie nazwa i jedno zdanie opisu */}
      <div className="w-full">
        <h2 className="text-sm sm:text-lg lg:text-xl font-bold text-white leading-snug tracking-tight">
          {title}
        </h2>
        <p className="text-[11px] sm:text-xs lg:text-sm text-zinc-400 mt-1.5 leading-relaxed line-clamp-2">
          {description}
        </p>
      </div>
    </button>
  );
};
