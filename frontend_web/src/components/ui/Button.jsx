import React from 'react';
import { Link } from 'react-router-dom';
import { Loader2 } from 'lucide-react';

const VARIANTS = {
  // Bouton principal des espaces de gestion (bleu nuit)
  primary: 'bg-ink text-white hover:bg-ink-900 focus-visible:ring-ink/30',
  // Appel à l'action vert (authentification, espace client)
  cta: 'bg-brand text-ink shadow-cta hover:bg-brand-hover focus-visible:ring-brand/40',
  success: 'bg-brand text-ink hover:bg-brand-hover focus-visible:ring-brand/40',
  secondary: 'border border-line bg-white text-ink hover:bg-page focus-visible:ring-ink/15',
  outline: 'border border-ink bg-white text-ink hover:bg-page focus-visible:ring-ink/15',
  danger: 'bg-danger text-white hover:bg-[#c21f1f] focus-visible:ring-danger/30',
  ghost: 'text-ink hover:bg-page focus-visible:ring-ink/15',
};

const SIZES = {
  sm: 'h-9 px-3.5 text-[13px] gap-1.5 rounded-lg',
  md: 'h-11 px-5 text-sm gap-2 rounded-xl',
  lg: 'h-[54px] px-6 text-[15px] gap-2.5 rounded-xl',
};

export const Button = ({
  variant = 'primary',
  size = 'md',
  icon: Icon,
  iconRight: IconRight,
  loading = false,
  block = false,
  to,
  className = '',
  children,
  disabled,
  type = 'button',
  ...props
}) => {
  const cls = [
    'inline-flex shrink-0 items-center justify-center whitespace-nowrap font-semibold transition-colors',
    'focus:outline-none focus-visible:ring-4 disabled:cursor-not-allowed disabled:opacity-55',
    VARIANTS[variant],
    SIZES[size],
    block ? 'w-full' : '',
    className,
  ].join(' ');

  const iconSize = size === 'sm' ? 'h-4 w-4' : 'h-[18px] w-[18px]';
  const content = (
    <>
      {loading ? (
        <Loader2 className={`${iconSize} animate-spin`} aria-hidden="true" />
      ) : (
        Icon && <Icon className={iconSize} aria-hidden="true" />
      )}
      {children}
      {IconRight && !loading && <IconRight className={iconSize} aria-hidden="true" />}
    </>
  );

  if (to) {
    return (
      <Link to={to} className={cls} {...props}>
        {content}
      </Link>
    );
  }
  return (
    <button type={type} className={cls} disabled={disabled || loading} {...props}>
      {content}
    </button>
  );
};

/** Petit bouton carré des colonnes « Actions » (modifier, voir, supprimer). */
export const IconButton = ({ icon: Icon, label, tone = 'default', className = '', size = 'md', ...props }) => (
  <button
    type="button"
    title={label}
    aria-label={label}
    className={[
      'inline-flex items-center justify-center rounded-lg border border-line bg-white transition-colors',
      'hover:bg-page focus:outline-none focus-visible:ring-4 focus-visible:ring-ink/15 disabled:opacity-40',
      size === 'lg' ? 'h-10 w-10 rounded-xl' : 'h-8 w-8',
      tone === 'danger' ? 'text-danger' : 'text-ink',
      className,
    ].join(' ')}
    {...props}
  >
    <Icon className={size === 'lg' ? 'h-[18px] w-[18px]' : 'h-4 w-4'} aria-hidden="true" />
  </button>
);
