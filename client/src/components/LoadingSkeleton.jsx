export function TableSkeleton({ rows = 6 }) {
  return (
    <div className="divide-y divide-white/[0.06]" aria-busy="true" aria-label="Loading issues">
      {Array.from({ length: rows }).map((_, idx) => (
        <div
          key={idx}
          className="flex items-center justify-between gap-4 px-5 py-3.5"
        >
          <div className="flex min-w-0 flex-1 items-center gap-4">
            <div className="h-4 w-16 rounded bg-white/[0.06]" />
            <div className="h-4 w-2/5 rounded bg-white/[0.06]" />
          </div>
          <div className="hidden items-center gap-6 sm:flex">
            <div className="h-5 w-20 rounded bg-white/[0.06]" />
            <div className="h-4 w-16 rounded bg-white/[0.06]" />
            <div className="h-4 w-24 rounded bg-white/[0.06]" />
            <div className="h-4 w-16 rounded bg-white/[0.06]" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function DashboardSkeleton() {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="Loading dashboard">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        {Array.from({ length: 6 }).map((_, idx) => (
          <div
            key={idx}
            className="h-24 rounded-xl border border-white/[0.07] bg-[#111622] p-4"
          >
            <div className="h-3.5 w-20 rounded bg-white/[0.06]" />
            <div className="mt-4 h-7 w-14 rounded bg-white/[0.08]" />
          </div>
        ))}
      </div>
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="h-64 rounded-xl border border-white/[0.07] bg-[#111622]" />
        <div className="h-64 rounded-xl border border-white/[0.07] bg-[#111622]" />
      </div>
    </div>
  );
}
