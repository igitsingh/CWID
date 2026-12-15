import { WipWordmark } from "@/components/ui";

export default function AppLoading() {
  return (
    <div
      role="status"
      aria-live="polite"
      className="min-h-screen bg-canvas text-ink flex flex-col items-center justify-center gap-3 px-6"
    >
      <WipWordmark size="lg" />
      <p className="text-xs font-medium tracking-wider uppercase text-ink-secondary">
        Work In Progress · Loading
      </p>
    </div>
  );
}
