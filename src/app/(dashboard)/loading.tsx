import { Skeleton } from "@/components/ui/form-primitives";

export default function DashboardLoading() {
  return (
    <div className="space-y-8" aria-busy="true" aria-label="Memuat data dashboard">
      <div className="space-y-2">
        <Skeleton className="h-7 w-56" />
        <Skeleton className="h-4 w-80" />
      </div>
      <Skeleton className="h-24 w-full" />
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-2">
        <Skeleton className="h-64 w-full" />
        <Skeleton className="h-64 w-full" />
      </div>
    </div>
  );
}
