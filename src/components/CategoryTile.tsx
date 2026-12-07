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
          ? 'bg-gradient-to-b from-[#1e1318] to-[#121216] border border-[#DC143C] shadow-lg shadow-[#DC143C]/15'
          : featured
          ? 'bg-gradient-to-br from-[#191216] via-[#131318] to-[#111116] border border-[#DC143C]/35 hover:border-[#DC143C] hover:bg-[#171217]'
          : 'bg-[#121216] border border-white/[0.08] hover:border-[#DC143C]/65 hover:bg-[#16161c]'
      } ${isDimmed ? 'opacity-45' : 'opacity-100'}`}
    >
      {/* Wyłącznie ikona */}
      <div
        className={`w-10 h-10 sm:w-12 sm:h-12 rounded-xl border flex items-center justify-center mb-4 transition-colors duration-200 shrink-0 ${
          featured || isHighlighted
            ? 'bg-[#DC143C]/15 border-[#DC143C]/35 text-[#DC143C] group-hover:bg-[#DC143C] group-hover:text-white'
            : 'bg-white/[0.04] border-white/[0.09] text-zinc-200 group-hover:bg-[#DC143C] group-hover:border-[#DC143C] group-hover:text-white'
        }`}
      >
        <Icon size={22} />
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
