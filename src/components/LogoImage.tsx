import { useState } from 'react';

import { normalizeAssetUrl } from '../utils/assets';

interface LogoImageProps {
  src?: string | null;
  alt: string;
  fallbackLabel?: string | null;
  frameClassName: string;
  imageClassName: string;
  fallbackClassName?: string;
}

const LogoImage = ({
  src,
  alt,
  fallbackLabel,
  frameClassName,
  imageClassName,
  fallbackClassName = 'text-xs font-semibold uppercase tracking-wide text-slate-500',
}: LogoImageProps) => {
  const normalizedSrc = normalizeAssetUrl(src);
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const hasFailed = Boolean(normalizedSrc && failedSrc === normalizedSrc);

  if (!normalizedSrc && !fallbackLabel) {
    return null;
  }

  return (
    <div className={frameClassName}>
      {normalizedSrc && !hasFailed ? (
        <img
          src={normalizedSrc}
          alt={alt}
          className={imageClassName}
          onError={() => setFailedSrc(normalizedSrc)}
        />
      ) : fallbackLabel ? (
        <span className={fallbackClassName}>{fallbackLabel}</span>
      ) : null}
    </div>
  );
};

export default LogoImage;
