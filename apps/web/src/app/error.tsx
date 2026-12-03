'use client';

import { useEffect } from 'react';

interface ErrorPageProps {
  error: Error & { digest?: string };
  reset: () => void;
}

export default function ErrorPage({ error, reset }: ErrorPageProps) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <main className="flex min-h-screen items-center justify-center p-6">
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
        <h1 className="text-lg font-semibold text-slate-900">Le tableau n’a pas pu s’afficher</h1>
        <p className="mt-2 text-sm text-slate-500">
          Une erreur inattendue est survenue. Vous pouvez réessayer, ou vérifier que l’API est bien
          démarrée.
        </p>
        <button
          type="button"
          onClick={reset}
          className="mt-5 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-indigo-700"
        >
          Réessayer
        </button>
      </div>
    </main>
  );
}
