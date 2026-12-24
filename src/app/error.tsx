'use client';

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="editorial-container flex min-h-[60vh] flex-col items-center justify-center py-24 text-center">
      <p className="label-micro">System Notice</p>
      <h1 className="mt-3 text-3xl font-medium tracking-editorial">Something interrupted this view.</h1>
      <p className="mt-3 max-w-md text-sm text-noir-muted">{error.message || 'Please retry loading the page.'}</p>
      <button onClick={reset} className="btn-primary mt-8">
        Try Again
      </button>
    </div>
  );
}
