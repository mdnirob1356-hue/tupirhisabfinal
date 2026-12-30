import { getImagePreset } from '../constants/assets';

interface ProductThumbProps {
  imageKey: string;
  alt: string;
  sizeClass?: string;
}

export function ProductThumb({ imageKey, alt, sizeClass = 'w-10 h-10' }: ProductThumbProps) {
  const preset = getImagePreset(imageKey);
  return (
    <div
      title={alt}
      className={`${sizeClass} rounded border ${preset.bgClass} ${preset.textClass} ${preset.borderClass} flex items-center justify-center shrink-0`}
    >
      <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
        {preset.icon}
      </span>
    </div>
  );
}
