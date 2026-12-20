export function ProductCardSkeleton() {
  return (
    <div className="glass-panel flex flex-col overflow-hidden rounded-xl">
      <div className="aspect-video animate-pulse motion-reduce:animate-none bg-[var(--bg-elevated)]" />
      <div className="flex flex-1 flex-col p-4">
        <div className="mb-3 flex gap-2">
          <div className="h-5 w-14 animate-pulse motion-reduce:animate-none rounded bg-[var(--bg-elevated)]" />
          <div className="h-5 w-16 animate-pulse motion-reduce:animate-none rounded bg-[var(--bg-elevated)]" />
        </div>
        <div className="h-5 w-4/5 animate-pulse motion-reduce:animate-none rounded bg-[var(--bg-elevated)]" />
        <div className="mt-2 h-4 w-full animate-pulse motion-reduce:animate-none rounded bg-[var(--bg-elevated)]" />
        <div className="mt-1.5 h-4 w-2/3 animate-pulse motion-reduce:animate-none rounded bg-[var(--bg-elevated)]" />
        <div className="mt-5 flex items-center justify-between border-t border-[var(--border)] pt-3">
          <div className="h-6 w-20 animate-pulse motion-reduce:animate-none rounded bg-[var(--bg-elevated)]" />
          <div className="h-8 w-24 animate-pulse motion-reduce:animate-none rounded-lg bg-[var(--bg-elevated)]" />
        </div>
      </div>
    </div>
  );
}

export function ProductPageSkeleton() {
  return (
    <div className="grid gap-8 lg:grid-cols-12">
      <div className="space-y-6 lg:col-span-7">
        <div className="glass-panel aspect-video animate-pulse motion-reduce:animate-none rounded-xl" />
        <div className="glass-panel h-48 animate-pulse motion-reduce:animate-none rounded-xl" />
      </div>
      <div className="lg:col-span-5">
        <div className="glass-panel h-96 animate-pulse motion-reduce:animate-none rounded-xl" />
      </div>
    </div>
  );
}

export function OrderCardSkeleton() {
  return (
    <div className="glass-panel space-y-3 rounded-xl p-5">
      <div className="flex items-center justify-between border-b border-[var(--border)] pb-3">
        <div className="h-5 w-32 animate-pulse motion-reduce:animate-none rounded bg-[var(--bg-elevated)]" />
        <div className="h-6 w-24 animate-pulse motion-reduce:animate-none rounded-full bg-[var(--bg-elevated)]" />
      </div>
      <div className="h-4 w-3/4 animate-pulse motion-reduce:animate-none rounded bg-[var(--bg-elevated)]" />
      <div className="h-4 w-1/2 animate-pulse motion-reduce:animate-none rounded bg-[var(--bg-elevated)]" />
    </div>
  );
}

export function AdminTableSkeleton({ rows = 5 }) {
  return (
    <div className="glass-panel overflow-hidden rounded-xl">
      <div className="border-b border-[var(--border)] bg-[var(--bg-elevated)] px-4 py-3">
        <div className="h-4 w-48 animate-pulse motion-reduce:animate-none rounded bg-[var(--border)]" />
      </div>
      <div className="divide-y divide-[var(--border)] p-4">
        {Array.from({ length: rows }, (_, idx) => (
          <div key={idx} className="flex items-center justify-between gap-4 py-3">
            <div className="flex items-center gap-3">
              <div className="h-10 w-16 animate-pulse motion-reduce:animate-none rounded bg-[var(--bg-elevated)]" />
              <div className="h-4 w-44 animate-pulse motion-reduce:animate-none rounded bg-[var(--bg-elevated)]" />
            </div>
            <div className="h-4 w-24 animate-pulse motion-reduce:animate-none rounded bg-[var(--bg-elevated)]" />
            <div className="h-8 w-20 animate-pulse motion-reduce:animate-none rounded-lg bg-[var(--bg-elevated)]" />
          </div>
        ))}
      </div>
    </div>
  );
}
