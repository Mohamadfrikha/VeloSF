import React from 'react';
import { AlertCircle, CheckCircle2, Info, AlertTriangle } from 'lucide-react';

const DOTS = {
  green: 'bg-brand',
  blue: 'bg-info',
  orange: 'bg-warning',
  red: 'bg-danger',
  violet: 'bg-violet',
  ink: 'bg-ink',
  grey: 'bg-ink-faint',
};

/** Pastille de statut : fond blanc, bordure fine, point coloré (maquettes). */
export const StatusPill = ({ tone = 'grey', children, className = '' }) => (
  <span
    className={`inline-flex items-center gap-2 whitespace-nowrap rounded-full border border-line bg-white px-3 py-1 text-xs font-semibold text-ink ${className}`}
  >
    <span className={`h-2 w-2 rounded-full ${DOTS[tone] || DOTS.grey}`} aria-hidden="true" />
    {children}
  </span>
);

export const statusPill = (map, value) => {
  const s = map[value] || { label: value || '—', tone: 'grey' };
  return <StatusPill tone={s.tone}>{s.label}</StatusPill>;
};

export const Dot = ({ tone = 'grey', color }) => (
  <span
    className={`inline-block h-2.5 w-2.5 shrink-0 rounded-full ${color ? '' : DOTS[tone]}`}
    style={color ? { backgroundColor: color, boxShadow: 'inset 0 0 0 1px rgba(31,42,68,.12)' } : undefined}
    aria-hidden="true"
  />
);

export const Card = ({ children, className = '', as: Tag = 'div', ...props }) => (
  <Tag className={`rounded-2xl border border-line bg-white ${className}`} {...props}>
    {children}
  </Tag>
);

/** Indicateur de la page Stations : point + libellé + grand chiffre. */
export const StatTile = ({ tone = 'ink', label, value, hint }) => (
  <Card className="px-5 py-5">
    <p className="flex items-center gap-2 text-[13px] text-ink">
      <Dot tone={tone} />
      {label}
    </p>
    <p className="mt-2 text-[28px] font-bold leading-none text-ink">{value}</p>
    {hint && <p className="mt-2 text-xs text-ink-muted">{hint}</p>}
  </Card>
);

/** Tuile d'information des panneaux de détail (libellé gris + valeur). */
export const InfoTile = ({ label, children, className = '' }) => (
  <div className={`rounded-xl border border-line bg-page px-4 py-3 ${className}`}>
    <p className="text-xs text-ink-muted">{label}</p>
    <p className="mt-1 text-sm font-semibold text-ink">{children}</p>
  </div>
);

export const PageHeader = ({ title, subtitle, actions }) => (
  <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
    <div>
      <h1 className="text-2xl font-bold text-ink sm:text-[26px]">{title}</h1>
      {subtitle && <p className="mt-1 text-sm text-ink-muted">{subtitle}</p>}
    </div>
    {actions && <div className="flex flex-wrap gap-3">{actions}</div>}
  </div>
);

const NOTICE = {
  error: { icon: AlertCircle, cls: 'border-danger/25 bg-danger-soft text-danger' },
  success: { icon: CheckCircle2, cls: 'border-brand/30 bg-brand-soft text-ink' },
  info: { icon: Info, cls: 'border-line bg-page text-ink-muted' },
  warning: { icon: AlertTriangle, cls: 'border-warning-line bg-warning-bg text-ink' },
};

export const Notice = ({ tone = 'info', children, className = '', title }) => {
  const { icon: Icon, cls } = NOTICE[tone];
  return (
    <div role={tone === 'error' ? 'alert' : 'status'} className={`flex gap-3 rounded-xl border px-4 py-3 text-[13px] leading-relaxed ${cls} ${className}`}>
      <Icon className={`mt-0.5 h-4 w-4 shrink-0 ${tone === 'warning' ? 'text-warning' : ''}`} aria-hidden="true" />
      <div>
        {title && <p className="font-semibold text-ink">{title}</p>}
        {children}
      </div>
    </div>
  );
};

export const EmptyState = ({ icon: Icon, title, children, action }) => (
  <div className="flex flex-col items-center px-6 py-14 text-center">
    {Icon && (
      <span className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-page text-ink-muted">
        <Icon className="h-6 w-6" aria-hidden="true" />
      </span>
    )}
    <p className="text-[15px] font-semibold text-ink">{title}</p>
    {children && <p className="mt-1 max-w-sm text-sm text-ink-muted">{children}</p>}
    {action && <div className="mt-5">{action}</div>}
  </div>
);

/** Petite icône sur fond vert pâle (pages mot de passe / vérification). */
export const IconBadge = ({ icon: Icon }) => (
  <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-soft text-ink">
    <Icon className="h-5 w-5" aria-hidden="true" />
  </span>
);
