export function SummarySkeleton() {
  return (
    <div className="animate-pulse space-y-4">
      <div className="h-6 bg-secondary/50 rounded w-3/4"></div>
      <div className="space-y-2">
        <div className="h-4 bg-secondary/50 rounded"></div>
        <div className="h-4 bg-secondary/50 rounded"></div>
        <div className="h-4 bg-secondary/50 rounded w-5/6"></div>
      </div>
      <div className="h-24 bg-secondary/30 rounded-lg mt-4"></div>
    </div>
  );
}

export function CardSkeleton() {
  return (
    <div className="animate-pulse bg-secondary/20 p-5 rounded-xl border border-secondary/50">
      <div className="h-6 bg-secondary/60 rounded w-2/3 mb-4"></div>
      <div className="flex gap-2 mb-4">
        <div className="h-4 bg-secondary/40 rounded w-24"></div>
        <div className="h-4 bg-secondary/40 rounded w-20"></div>
      </div>
      <div className="space-y-2">
        <div className="h-4 bg-secondary/30 rounded"></div>
        <div className="h-4 bg-secondary/30 rounded w-4/5"></div>
      </div>
    </div>
  );
}

export function DocumentSkeleton() {
  return (
    <div className="animate-pulse flex items-center p-4 border border-secondary/40 rounded-lg bg-secondary/10">
      <div className="h-10 w-10 bg-secondary/50 rounded mr-4"></div>
      <div className="flex-1 space-y-2">
        <div className="h-5 bg-secondary/50 rounded w-1/3"></div>
        <div className="h-3 bg-secondary/40 rounded w-1/4"></div>
      </div>
      <div className="h-8 w-8 bg-secondary/30 rounded-full"></div>
    </div>
  );
}
