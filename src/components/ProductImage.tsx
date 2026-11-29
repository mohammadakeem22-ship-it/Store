import React, { useEffect, useState } from 'react';
import { Package } from 'lucide-react';
import { CategoryIcon } from './CategoryIcon';

interface ProductImageProps {
  src?: string;
  alt: string;
  iconName?: string;
  className?: string;
  imgClassName?: string;
}

export const ProductImage: React.FC<ProductImageProps> = React.memo(({
  src,
  alt,
  iconName = 'Package',
  className = '',
  imgClassName = 'w-full h-full object-cover',
}) => {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  const hasValidSrc = Boolean(src && src.trim().length > 0 && !failed);

  if (!hasValidSrc) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-slate-100 via-slate-50 to-blue-50/70 dark:from-slate-800 dark:via-slate-850 dark:to-slate-900 text-slate-400 dark:text-slate-500 select-none ${className}`}
        aria-label={alt}
      >
        <div className="w-12 h-12 rounded-2xl bg-white/80 dark:bg-slate-800/80 border border-slate-200/70 dark:border-slate-700/70 flex items-center justify-center shadow-xs mb-1.5">
          {iconName ? <CategoryIcon name={iconName} className="w-6 h-6 text-[#2874F0]" /> : <Package className="w-6 h-6 text-[#2874F0]" />}
        </div>
        <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 px-3 text-center line-clamp-1">
          {alt}
        </span>
      </div>
    );
  }

  return (
    <div className={`overflow-hidden bg-slate-50 dark:bg-slate-800/60 ${className}`}>
      <img
        src={src}
        alt={alt}
        referrerPolicy="no-referrer"
        loading="lazy"
        decoding="async"
        onError={() => setFailed(true)}
        className={imgClassName}
      />
    </div>
  );
});
