"use client";

import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { WorkspaceFooter } from "./WorkspaceFooter";

export function ShellFrame({ children }: { readonly children: ReactNode }) {
  const pathname = usePathname();
  const isFullViewportProfile = pathname === "/profile";

  if (isFullViewportProfile) {
    return (
      <main className="mx-auto flex w-full max-w-[96rem] flex-1 flex-col px-4 py-3 sm:px-6 lg:px-8 lg:py-4">
        {children}
      </main>
    );
  }

  return (
    <>
      <main className="mx-auto w-full max-w-[84rem] flex-1 px-4 py-8 sm:px-6 sm:py-10 lg:px-10 lg:py-12">
        {children}
      </main>
      <WorkspaceFooter />
    </>
  );
}
