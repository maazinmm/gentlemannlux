import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="editorial-container flex min-h-[65vh] flex-col items-center justify-center py-24 text-center">
      <p className="label-micro">404</p>
      <h1 className="mt-3 text-4xl font-medium tracking-editorial sm:text-5xl">Page not found.</h1>
      <p className="mt-4 max-w-sm text-sm text-noir-muted">
        The piece or archive page you requested is unavailable or has moved.
      </p>
      <div className="mt-8 flex items-center gap-3">
        <Link href="/" className="btn-primary">
          Return Home
        </Link>
        <Link href="/collections" className="btn-secondary">
          Browse Catalog
        </Link>
      </div>
    </div>
  );
}
