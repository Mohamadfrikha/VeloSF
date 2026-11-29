import React, { useId, useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';

/** Libellé + champ + aide/erreur. Le champ enfant reçoit id et aria-*. */
export const Field = ({ label, required, hint, error, children, className = '' }) => {
  const id = useId();
  const hintId = `${id}-hint`;
  const child = React.Children.only(children);
  return (
    <div className={className}>
      {label && (
        <label htmlFor={id} className="mb-2 block text-[13px] font-semibold text-ink">
          {label}
          {required && <span className="ml-0.5 text-warning">*</span>}
        </label>
      )}
      {React.cloneElement(child, {
        id,
        'aria-invalid': error ? 'true' : undefined,
        'aria-describedby': hint || error ? hintId : undefined,
      })}
      {(error || hint) && (
        <p id={hintId} className={`mt-1.5 text-xs ${error ? 'text-danger' : 'text-ink-muted'}`}>
          {error || hint}
        </p>
      )}
    </div>
  );
};

export const Input = React.forwardRef(({ className = '', ...props }, ref) => (
  <input ref={ref} className={`field-input ${className}`} {...props} />
));
Input.displayName = 'Input';

export const Select = React.forwardRef(({ className = '', children, ...props }, ref) => (
  <select ref={ref} className={`field-input ${className}`} {...props}>
    {children}
  </select>
));
Select.displayName = 'Select';

export const Textarea = React.forwardRef(({ className = '', ...props }, ref) => (
  <textarea ref={ref} className={`field-input resize-y ${className}`} {...props} />
));
Textarea.displayName = 'Textarea';

/** Champ avec icône à gauche et élément optionnel à droite (maquettes d'authentification). */
export const IconInput = React.forwardRef(({ icon: Icon, trailing, className = '', ...props }, ref) => (
  <div className="relative">
    {Icon && (
      <Icon className="pointer-events-none absolute left-4 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-ink" aria-hidden="true" />
    )}
    <input
      ref={ref}
      className={`field-input h-[50px] ${Icon ? 'pl-12' : ''} ${trailing ? 'pr-12' : ''} ${className}`}
      {...props}
    />
    {trailing && <div className="absolute right-3 top-1/2 -translate-y-1/2">{trailing}</div>}
  </div>
));
IconInput.displayName = 'IconInput';

export const PasswordInput = React.forwardRef(({ icon, ...props }, ref) => {
  const [visible, setVisible] = useState(false);
  return (
    <IconInput
      ref={ref}
      icon={icon}
      type={visible ? 'text' : 'password'}
      trailing={
        <button
          type="button"
          onClick={() => setVisible((v) => !v)}
          className="flex h-8 w-8 items-center justify-center rounded-lg text-ink-muted hover:text-ink focus:outline-none focus-visible:ring-2 focus-visible:ring-ink/20"
          aria-label={visible ? 'Masquer' : 'Afficher'}
        >
          {visible ? <EyeOff className="h-[18px] w-[18px]" /> : <Eye className="h-[18px] w-[18px]" />}
        </button>
      }
      {...props}
    />
  );
});
PasswordInput.displayName = 'PasswordInput';

export const Checkbox = ({ checked, onChange, children, id }) => (
  <label htmlFor={id} className="inline-flex cursor-pointer items-start gap-2.5 text-[13px] text-ink">
    <span className="relative mt-px flex h-5 w-5 shrink-0 items-center justify-center">
      <input
        id={id}
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="peer h-5 w-5 cursor-pointer appearance-none rounded-md border border-line bg-white checked:border-brand checked:bg-brand focus:outline-none focus-visible:ring-4 focus-visible:ring-brand/20"
      />
      <svg viewBox="0 0 16 16" className="pointer-events-none absolute h-3 w-3 text-ink opacity-0 peer-checked:opacity-100" aria-hidden="true">
        <path d="M3 8.5 6.5 12 13 4.5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </span>
    <span>{children}</span>
  </label>
);

/** Sélecteur à onglets (Abonné / Occasionnel, durées…). */
export const Segmented = ({ options, value, onChange, variant = 'tabs', className = '' }) => (
  <div
    role="tablist"
    className={
      variant === 'tabs'
        ? `grid gap-1 rounded-xl bg-page p-1 ${className}`
        : `grid gap-3 ${className}`
    }
    style={{ gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))` }}
  >
    {options.map((opt) => {
      const active = opt.value === value;
      const cls =
        variant === 'tabs'
          ? active
            ? 'border-brand bg-white text-ink font-semibold'
            : 'border-transparent text-ink-muted hover:text-ink'
          : active
          ? 'border-ink bg-ink text-white'
          : 'border-line bg-white text-ink hover:bg-page';
      return (
        <button
          key={opt.value}
          type="button"
          role="tab"
          aria-selected={active}
          onClick={() => onChange(opt.value)}
          className={`h-11 rounded-[10px] border text-sm font-semibold transition-colors focus:outline-none focus-visible:ring-4 focus-visible:ring-brand/20 ${cls}`}
        >
          {opt.label}
        </button>
      );
    })}
  </div>
);
