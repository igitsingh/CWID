import type { ReactNode } from "react";
import { AppShell } from "@/components/shell";

export default function ShellLayout({
  children,
}: Readonly<{
  children: ReactNode;
}>) {
  return <AppShell>{children}</AppShell>;
}
