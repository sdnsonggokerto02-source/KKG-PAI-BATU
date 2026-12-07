import React, { useEffect, useState } from 'react';
import { ImageOff } from 'lucide-react';
import { resolvePortalAssetUrl } from '../services/firestorePortal';

interface SafeImageProps {
  src?: string;
  alt: string;
  className?: string;
  fallbackLabel?: string;
}

const FB_ASSET_PREFIX = 'fb-asset://';

export const SafeImage: React.FC<SafeImageProps> = ({
  src,
  alt,
  className = 'w-full h-full object-cover',
  fallbackLabel,
}) => {
  const [failed, setFailed] = useState(false);
  const [resolvedSrc, setResolvedSrc] = useState<string>(() =>
    src && !src.startsWith(FB_ASSET_PREFIX) ? src : ''
  );

  useEffect(() => {
    setFailed(false);
    if (!src) {
      setResolvedSrc('');
      return;
    }
    if (!src.startsWith(FB_ASSET_PREFIX)) {
      setResolvedSrc(src);
      return;
    }
    let active = true;
    const assetId = src.slice(FB_ASSET_PREFIX.length);
    resolvePortalAssetUrl(assetId).then((url) => {
      if (!active) return;
      if (url) {
        setResolvedSrc(url);
      } else {
        setFailed(true);
      }
    });
    return () => {
      active = false;
    };
  }, [src]);

  if (!src || !resolvedSrc || failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-[#003566] via-[#004b8e] to-[#0a66b8] text-white/90 p-4 text-center ${className}`}
        role="img"
        aria-label={alt}
      >
        <ImageOff className="w-6 h-6 mb-2 opacity-75" />
        <span className="text-xs font-medium leading-snug max-w-[180px] line-clamp-2">
          {fallbackLabel || alt}
        </span>
      </div>
    );
  }

  return (
    <img
      src={resolvedSrc}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
};
