import { Skeleton } from "@/components/ui/form-primitives";

export default function DashboardLoading() {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="Memuat data dashboard">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-2">
          <Skeleton className="h-6 w-56" />
          <Skeleton className="h-4 w-80 max-w-full" />
        </div>
        <Skeleton className="h-8 w-36" />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        <div className="rounded-lg border border-slate-200 bg-white p-5 sm:col-span-2">
          <Skeleton className="h-3.5 w-32" />
          <Skeleton className="mt-3 h-8 w-24" />
          <Skeleton className="mt-3 h-3.5 w-44" />
        </div>
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="rounded-lg border border-slate-200 bg-white p-5">
            <Skeleton className="h-3.5 w-24" />
            <Skeleton className="mt-3 h-7 w-16" />
            <Skeleton className="mt-3 h-3.5 w-28" />
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <div className="rounded-lg border border-slate-200 bg-white p-5 lg:col-span-7">
          <Skeleton className="h-4 w-48" />
          <Skeleton className="mt-4 h-64 w-full" />
        </div>
        <div className="rounded-lg border border-slate-200 bg-white p-5 lg:col-span-5">
          <Skeleton className="h-4 w-44" />
          <Skeleton className="mt-4 h-28 w-full" />
          <Skeleton className="mt-3 h-28 w-full" />
        </div>
      </div>
    </div>
  );
}
