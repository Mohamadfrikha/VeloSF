import React from 'react';
import { Loader2 } from 'lucide-react';

export const Spinner = ({ className = 'h-5 w-5' }) => (
  <Loader2 className={`animate-spin text-ink-subtle ${className}`} aria-hidden="true" />
);

export const Loader = ({ label = 'Chargement…' }) => (
  <div className="flex items-center justify-center gap-3 py-16 text-sm text-ink-muted" role="status">
    <Spinner />
    <span>{label}</span>
  </div>
);

export const FullPageLoader = () => (
  <div className="flex min-h-screen items-center justify-center bg-page">
    <Loader />
  </div>
);
