'use client';

import { AlertIcon, XIcon } from './icons';

interface ErrorBannerProps {
  message: string;
  onRetry?: () => void;
  onDismiss?: () => void;
}

export function ErrorBanner({ message, onRetry, onDismiss }: ErrorBannerProps) {
  return (
    <div
      role="alert"
      className="flex flex-wrap items-center gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
    >
      <AlertIcon className="h-5 w-5 shrink-0 text-rose-500" />
      <p className="flex-1">{message}</p>

      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="rounded-lg bg-white px-3 py-1.5 text-xs font-semibold text-rose-700 ring-1 ring-rose-200 transition hover:bg-rose-100"
        >
          Réessayer
        </button>
      )}

      {onDismiss && (
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Masquer l’erreur"
          className="rounded-full p-1 text-rose-400 transition hover:bg-rose-100 hover:text-rose-700"
        >
          <XIcon className="h-4 w-4" />
        </button>
      )}
    </div>
  );
}
