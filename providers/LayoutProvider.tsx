"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { SidebarProvider, ThemeProvider, useSidebar } from "@r3b2p/uilib";

function MobileSidebarCloser() {
  const pathname = usePathname();
  const { isMobileOpen, toggleMobileSidebar } = useSidebar();

  useEffect(() => {
    if (isMobileOpen) {
      toggleMobileSidebar();
    }

  }, [pathname]);

  return null;
}

export default function LayoutProvider({ children }: { children: React.ReactNode }) {
  return (
    <ThemeProvider>
      <SidebarProvider>
        <MobileSidebarCloser />
        {children}
      </SidebarProvider>
    </ThemeProvider>
  );
}