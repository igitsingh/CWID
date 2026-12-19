export function SettingsLoadingSkeleton() {
  return (
    <div className="space-y-6 animate-pulse">
      <div className="space-y-2">
        <div className="h-7 w-36 rounded-md bg-surface-muted" />
        <div className="h-4 w-72 rounded-md bg-surface-muted" />
      </div>
      <div className="h-64 rounded-[16px] border border-rule bg-surface" />
    </div>
  );
}
