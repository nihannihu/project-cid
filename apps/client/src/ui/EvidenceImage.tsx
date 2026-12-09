import { type ImgHTMLAttributes, useEffect, useRef, useState } from 'react';
import { getLqipForUrl, loadEvidenceImage, resolveAssetUrl } from '../utils/evidenceAssets';

export interface EvidenceImageProps
  extends Omit<ImgHTMLAttributes<HTMLImageElement>, 'src'> {
  src: string;
  alt: string;
  wrapperClassName?: string;
  priority?: boolean;
}

/**
 * Progressive studio-grade image renderer:
 * - Zero-latency 24px inline WebP LQIP blur-up backdrop (0 ms first paint)
 * - Priority fetch hinting & async decode
 * - Smooth crossfade unless already decoded in RAM cache
 */
export function EvidenceImage({
  src,
  alt,
  className = '',
  wrapperClassName = '',
  priority = false,
  style,
  onLoad,
  ...rest
}: EvidenceImageProps) {
  const imgRef = useRef<HTMLImageElement>(null);
  const [loaded, setLoaded] = useState(false);
  const lqip = getLqipForUrl(src);

  useEffect(() => {
    const el = imgRef.current;
    if (el && el.complete && el.naturalWidth > 0) {
      setLoaded(true);
      return;
    }
    setLoaded(false);
    // Warm shared decode cache in background as well
    void loadEvidenceImage(src).catch(() => undefined);
  }, [src]);

  return (
    <div className={`relative overflow-hidden bg-stone-950 ${wrapperClassName}`}>
      {lqip && !loaded && (
        <img
          src={lqip}
          alt=""
          aria-hidden="true"
          className={`pointer-events-none select-none absolute inset-0 h-full w-full ${className}`}
          style={{
            ...style,
            filter: 'blur(12px)',
            transform: 'scale(1.06)',
          }}
        />
      )}
      <img
        ref={imgRef}
        src={resolveAssetUrl(src)}
        alt={alt}
        loading={priority ? 'eager' : 'lazy'}
        decoding="async"
        fetchPriority={priority ? 'high' : 'auto'}
        onLoad={(e) => {
          setLoaded(true);
          onLoad?.(e);
        }}
        className={`${className} transition-opacity duration-200 ${loaded ? 'opacity-100' : 'opacity-0'}`}
        style={style}
        {...rest}
      />
    </div>
  );
}
