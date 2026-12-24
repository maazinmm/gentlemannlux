export default function Loading() {
  return (
    <div className="editorial-container py-16 animate-pulse">
      <div className="h-[480px] w-full rounded-2xl bg-noir-surface" />
      <div className="mt-12 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="space-y-3">
            <div className="aspect-[3/4] w-full rounded-xl bg-noir-surface" />
            <div className="h-4 w-2/3 rounded bg-noir-surface" />
            <div className="h-3 w-1/3 rounded bg-noir-surface" />
          </div>
        ))}
      </div>
    </div>
  );
}
