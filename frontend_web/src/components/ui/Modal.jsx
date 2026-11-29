import React, { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { AlertTriangle, CheckCircle2, X } from 'lucide-react';
import { Button } from './Button';

/** Fenêtre modale (maquettes : carte blanche arrondie sur voile gris). */
export const Modal = ({ open, onClose, title, description, children, footer, size = 'md', dismissible = true }) => {
  const panelRef = useRef(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    if (!open) return undefined;
    const previous = document.activeElement;
    const { overflow } = document.body.style;
    document.body.style.overflow = 'hidden';

    const onKey = (e) => {
      if (e.key === 'Escape' && dismissible) onCloseRef.current?.();
      if (e.key === 'Tab' && panelRef.current) {
        const focusables = panelRef.current.querySelectorAll(
          'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
        );
        if (!focusables.length) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    document.addEventListener('keydown', onKey);
    window.setTimeout(() => {
      const target = panelRef.current?.querySelector('input, select, textarea, button');
      (target || panelRef.current)?.focus();
    }, 0);

    return () => {
      document.body.style.overflow = overflow;
      document.removeEventListener('keydown', onKey);
      previous?.focus?.();
    };
  }, [open, dismissible]);

  if (!open) return null;

  const width = { sm: 'max-w-[480px]', md: 'max-w-[540px]', lg: 'max-w-[620px]', xl: 'max-w-[760px]' }[size];

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-ink/30 p-0 sm:items-center sm:p-6">
      <div className="absolute inset-0" aria-hidden="true" onClick={dismissible ? onClose : undefined} />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        tabIndex={-1}
        className={`relative flex max-h-[92vh] w-full ${width} flex-col rounded-t-[20px] bg-white shadow-pop outline-none sm:rounded-[20px]`}
      >
        <div className="flex items-start justify-between gap-4 px-6 pb-2 pt-6">
          <div>
            <h2 className="text-xl font-bold text-ink">{title}</h2>
            {description && <p className="mt-1 text-[13px] leading-relaxed text-ink-muted">{description}</p>}
          </div>
          {dismissible && (
            <button
              type="button"
              onClick={onClose}
              className="-mr-2 -mt-1 rounded-lg p-1.5 text-ink-subtle hover:bg-page hover:text-ink focus:outline-none focus-visible:ring-2 focus-visible:ring-ink/20"
              aria-label="Fermer"
            >
              <X className="h-5 w-5" />
            </button>
          )}
        </div>
        <div className="overflow-y-auto px-6 pb-6 pt-3">{children}</div>
        {footer && <div className="border-t border-line-soft px-6 py-4">{footer}</div>}
      </div>
    </div>,
    document.body
  );
};

/** Pied de modale standard : Annuler + action principale, à parts égales. */
export const ModalActions = ({ onCancel, submitLabel, loading, variant = 'primary', form, onSubmit, disabled }) => (
  <div className="grid grid-cols-2 gap-3 pt-2">
    <Button variant="secondary" onClick={onCancel} disabled={loading}>
      Annuler
    </Button>
    <Button
      variant={variant}
      type={form || !onSubmit ? 'submit' : 'button'}
      form={form}
      onClick={onSubmit}
      loading={loading}
      disabled={disabled}
    >
      {submitLabel}
    </Button>
  </div>
);

/** Confirmation d'une action destructive (maquette « Retirer ce vélo du parc ? »). */
export const ConfirmDialog = ({ open, onClose, onConfirm, title, subtitle, children, confirmLabel, loading, error, tone = 'danger' }) => {
  if (!open) return null;
  return createPortal(
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/30 p-4">
      <div className="absolute inset-0" aria-hidden="true" onClick={onClose} />
      <div role="alertdialog" aria-modal="true" aria-label={title} className="relative w-full max-w-[500px] rounded-[20px] bg-white p-6 shadow-pop">
        <div className="flex items-start gap-3">
          <span
            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
              tone === 'danger' ? 'bg-danger-soft text-danger' : 'bg-brand-soft text-ink'
            }`}
          >
            {tone === 'danger' ? <AlertTriangle className="h-5 w-5" aria-hidden="true" /> : <CheckCircle2 className="h-5 w-5" aria-hidden="true" />}
          </span>
          <div>
            <h2 className="text-lg font-bold text-ink">{title}</h2>
            {subtitle && <p className="mt-0.5 text-sm text-ink-muted">{subtitle}</p>}
          </div>
        </div>
        {children && <div className="mt-4 text-sm leading-relaxed text-ink">{children}</div>}
        {error && <p className="mt-3 text-sm text-danger">{error}</p>}
        <div className="mt-6 flex justify-end gap-3">
          <Button variant="secondary" onClick={onClose} disabled={loading}>
            Annuler
          </Button>
          <Button variant={tone === 'danger' ? 'danger' : 'primary'} onClick={onConfirm} loading={loading} autoFocus>
            {confirmLabel}
          </Button>
        </div>
      </div>
    </div>,
    document.body
  );
};
