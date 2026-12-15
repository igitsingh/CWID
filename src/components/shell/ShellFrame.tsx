"use client";

import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { WorkspaceFooter } from "./WorkspaceFooter";

export function ShellFrame({ children }: { readonly children: ReactNode }) {
  const pathname = usePathname();
  const isFullViewportProfile = pathname === "/profile";

  if (isFullViewportProfile) {
    return (
      <main className="flex w-full flex-1 flex-col py-1">{children}</main>
    );
  }

  return (
    <>
      <main className="w-full flex-1 py-4 sm:py-5">{children}</main>
      <div className="pt-8">
        <WorkspaceFooter />
      </div>
    </>
  );
}
