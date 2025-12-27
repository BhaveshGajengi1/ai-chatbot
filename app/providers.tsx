"use client";

import { SidebarProvider } from "@/components/ui/sidebar";
import { DataStreamProvider } from "@/components/data-stream-provider";

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <SidebarProvider>
      <DataStreamProvider>{children}</DataStreamProvider>
    </SidebarProvider>
  );
}
