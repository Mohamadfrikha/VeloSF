import React from 'react';
import { Link } from 'react-router-dom';

/** Logo VéloSF : pictogramme « SF » + mot-symbole « Vélo SF ». */
export const Logo = ({ tone = 'dark', to = '/', compact = false, className = '', size = 'md' }) => {
  const mark = tone === 'light' ? '/images/logo-mark-light.png' : '/images/logo-mark.png';
  const markSize = size === 'lg' ? 'h-11' : size === 'sm' ? 'h-7' : 'h-9';
  const textSize = size === 'lg' ? 'text-[22px]' : size === 'sm' ? 'text-base' : 'text-xl';
  const content = (
    <>
      <img src={mark} alt="" className={`${markSize} w-auto`} />
      {!compact && (
        <span className={`${textSize} font-bold leading-none ${tone === 'light' ? 'text-white' : 'text-ink'}`}>
          Vélo <span className="text-brand-logo">SF</span>
        </span>
      )}
    </>
  );
  const cls = `inline-flex items-center gap-3 ${className}`;
  return to ? (
    <Link to={to} className={cls} aria-label="Vélo SF — accueil">
      {content}
    </Link>
  ) : (
    <span className={cls}>{content}</span>
  );
};
