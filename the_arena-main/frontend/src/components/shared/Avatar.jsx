import { memo, useMemo } from 'react';
import ResponsiveImage from './ResponsiveImage';

const Avatar = memo(({ 
  src, 
  alt = 'User avatar', 
  size = 'md', 
  fallback,
  sizes: imageSizes = null,
  className = '' 
}) => {
  const sizeClasses = {
    xs: 'w-6 h-6 text-xs',
    sm: 'w-8 h-8 text-sm',
    md: 'w-10 h-10 text-base',
    lg: 'w-12 h-12 text-lg',
    xl: 'w-16 h-16 text-xl',
    '2xl': 'w-24 h-24 text-2xl',
  };

  // Memoize initials calculation
  const initials = useMemo(() => {
    if (!fallback) return null;
    const parts = fallback.split(' ');
    if (parts.length >= 2) {
      return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
    }
    return fallback.substring(0, 2).toUpperCase();
  }, [fallback]);

  return (
    <div 
      className={`${sizeClasses[size]} rounded-full overflow-hidden flex items-center justify-center bg-primary-100 dark:bg-primary-900 ${className}`}
    >
      {(imageSizes || src) ? (
        <ResponsiveImage
          src={src}
          sizes={imageSizes}
          alt={alt}
          className="w-full h-full"
          aspectRatio="1"
          objectFit="cover"
          lazy={true}
          clickToView={false}
          onError={(e) => {
            e.target.style.display = 'none';
            if (e.target.parentElement?.nextSibling) {
              e.target.parentElement.nextSibling.style.display = 'flex';
            }
          }}
        />
      ) : null}
      <div 
        className={`w-full h-full flex items-center justify-center font-semibold text-primary-700 dark:text-primary-300 ${(imageSizes || src) ? 'hidden' : 'flex'}`}
      >
        {initials || (
          <svg 
            className="w-3/5 h-3/5" 
            fill="currentColor" 
            viewBox="0 0 24 24"
          >
            <path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z"/>
          </svg>
        )}
      </div>
    </div>
  );
});

Avatar.displayName = 'Avatar';

export default Avatar;
