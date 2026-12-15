"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import { Menu, X } from "lucide-react";
import { DIRECTORY_SECTIONS, WORKSPACE_SECTIONS } from "@/lib/navigation";
import { cn } from "@/lib/cn";
import { SearchField } from "@/components/ui";

/**
 * Native <dialog> modal navigation drawer for narrow viewports.
 * Uses showModal() so background inerting, Escape key handling, and focus restoration
 * are managed natively by the browser.
 */
export function MobileNavDrawer() {
  const pathname = usePathname();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const drawerId = useId();
  const [isOpen, setIsOpen] = useState(false);

  function openDrawer() {
    const dialog = dialogRef.current;
    if (!dialog || dialog.open) return;
    dialog.showModal();
    setIsOpen(true);
  }

  function closeDrawer() {
    const dialog = dialogRef.current;
    if (!dialog || !dialog.open) return;
    dialog.close();
    setIsOpen(false);
  }

  // Close drawer automatically after route navigation.
  useEffect(() => {
    const dialog = dialogRef.current;
    if (dialog?.open) {
      dialog.close();
      setIsOpen(false);
    }
  }, [pathname]);

  return (
    <>
      <button
        type="button"
        onClick={openDrawer}
        aria-expanded={isOpen}
        aria-controls={drawerId}
        aria-label="Open navigation menu"
        className="touch-target inline-flex items-center gap-2 rounded-[2px] border border-rule-strong bg-surface px-3 py-2 text-xs font-medium text-ink transition-colors hover:bg-surface-muted lg:hidden"
      >
        <Menu aria-hidden="true" className="size-4" strokeWidth={1.6} />
        <span>Menu</span>
      </button>

      <dialog
        ref={dialogRef}
        id={drawerId}
        aria-label="CWID site navigation"
        onClose={() => setIsOpen(false)}
        onClick={(event) => {
          if (event.target === dialogRef.current) {
            closeDrawer();
          }
        }}
        className="cwid-drawer"
      >
        <div className="cwid-drawer-panel flex flex-col justify-between p-5">
          <div>
            <div className="flex items-center justify-between border-b border-rule pb-4">
              <div>
                <p className="font-display text-lg font-medium tracking-tight text-ink">
                  CWID
                </p>
                <p className="font-mono text-[0.7rem] uppercase tracking-[0.12em] text-ink-muted">
                  Index & Workspace
                </p>
              </div>
              <button
                type="button"
                autoFocus
                onClick={closeDrawer}
                aria-label="Close navigation menu"
                className="touch-target inline-flex items-center justify-center rounded-[2px] border border-rule p-2 text-ink-secondary hover:bg-surface-muted hover:text-ink"
              >
                <X aria-hidden="true" className="size-4" strokeWidth={1.6} />
              </button>
            </div>

            <div className="mt-4">
              <SearchField label="Search CWID" placeholder="Search index…" />
            </div>

            <nav aria-label="Mobile navigation" className="mt-6 space-y-6">
              <div>
                <p className="font-mono text-[0.7rem] uppercase tracking-[0.14em] text-ink-muted">
                  Directory
                </p>
                <ul className="mt-2 divide-y divide-rule border-y border-rule">
                  {DIRECTORY_SECTIONS.map((item) => {
                    const isActive =
                      item.href === "/"
                        ? pathname === "/"
                        : pathname.startsWith(item.href);

                    return (
                      <li key={item.id}>
                        <Link
                          href={item.href}
                          aria-current={isActive ? "page" : undefined}
                          className={cn(
                            "flex items-center justify-between py-3 text-sm transition-colors",
                            isActive
                              ? "nav-link-active font-semibold text-accent"
                              : "text-ink hover:text-accent",
                          )}
                        >
                          <span>{item.label}</span>
                          {isActive ? (
                            <span className="font-mono text-[0.6875rem] uppercase tracking-wider text-accent">
                              Active
                            </span>
                          ) : null}
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </div>

              <div>
                <p className="font-mono text-[0.7rem] uppercase tracking-[0.14em] text-ink-muted">
                  Workspace
                </p>
                <ul className="mt-2 divide-y divide-rule border-y border-rule">
                  {WORKSPACE_SECTIONS.map((item) => {
                    const isActive = pathname.startsWith(item.href);

                    return (
                      <li key={item.id}>
                        <Link
                          href={item.href}
                          aria-current={isActive ? "page" : undefined}
                          className={cn(
                            "flex items-center justify-between py-3 text-sm transition-colors",
                            isActive
                              ? "nav-link-active font-semibold text-accent"
                              : "text-ink hover:text-accent",
                          )}
                        >
                          <span>{item.label}</span>
                          {isActive ? (
                            <span className="font-mono text-[0.6875rem] uppercase tracking-wider text-accent">
                              Active
                            </span>
                          ) : null}
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </div>
            </nav>
          </div>

          <p className="mt-8 border-t border-rule pt-4 text-xs text-ink-muted">
            Milestone 1 · Foundation Shell · Your work. Your identity.
          </p>
        </div>
      </dialog>
    </>
  );
}
