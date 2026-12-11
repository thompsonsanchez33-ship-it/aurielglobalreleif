import React, { useState } from 'react';

interface BrandLogo3DProps {
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

const SIZE_CLASSES: Record<'sm' | 'md' | 'lg', string> = {
  sm: 'w-9 h-9',
  md: 'w-14 h-14',
  lg: 'w-20 h-20',
};

export const BrandLogo3D: React.FC<BrandLogo3DProps> = ({ size = 'sm', className = '' }) => {
  const [imgFailed, setImgFailed] = useState(false);

  return (
    <span
      className={`relative inline-flex items-center justify-center rounded-full overflow-hidden bg-[#080A0D] ring-1 ring-[#D4AF37]/45 shadow-[0_6px_20px_rgba(212,175,55,0.18)] shrink-0 transition-transform duration-300 hover:scale-105 ${SIZE_CLASSES[size]} ${className}`}
    >
      {!imgFailed ? (
        <img
          src="/src/assets/images/aurelia_3d_logo_1796974205734.jpg"
          alt="Aurelia Global Relief 3D emblem depicting a woman extending aid to adults and children"
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="w-full h-full object-cover scale-110"
        />
      ) : (
        <svg
          viewBox="0 0 64 64"
          className="w-full h-full p-1.5"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="goldRelief" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#F6D365" />
              <stop offset="50%" stopColor="#D4AF37" />
              <stop offset="100%" stopColor="#8A6A1C" />
            </linearGradient>
          </defs>
          <circle cx="32" cy="32" r="29" fill="#0B0E14" stroke="url(#goldRelief)" strokeWidth="2.5" />
          {/* Woman figure */}
          <circle cx="21" cy="20" r="4" fill="url(#goldRelief)" />
          <path d="M15 47 C15 34, 18 26, 22 26 C26 26, 28 32, 31 33 L35 33" fill="none" stroke="url(#goldRelief)" strokeWidth="2.6" strokeLinecap="round" />
          {/* Aid offering */}
          <rect x="31" y="29" width="6" height="5" rx="1" fill="#F6D365" />
          {/* Adult & children */}
          <circle cx="44" cy="24" r="3.5" fill="#E5DEC9" />
          <path d="M40 47 L42 30 L47 30 L48 47" fill="none" stroke="#E5DEC9" strokeWidth="2.2" strokeLinecap="round" />
          <circle cx="38" cy="36" r="2.6" fill="#E5DEC9" />
          <path d="M36 47 L38 40 L40 47" fill="none" stroke="#E5DEC9" strokeWidth="2" strokeLinecap="round" />
        </svg>
      )}
    </span>
  );
};
