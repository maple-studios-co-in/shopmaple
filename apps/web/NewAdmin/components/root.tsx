"use client";
import { useState, type ComponentProps } from "react";
import { PortalContainerProvider } from "@/NewAdmin/components/ui/portal-container";
import { TooltipProvider } from "@/NewAdmin/components/ui/tooltip";
import { cn } from "@/NewAdmin/lib/cn";

/**
 * The `.new-admin` element every new admin screen renders in. It carries the new admin's tokens and scoped base
 * (styles/new-admin.css), and dialogs, menus and tooltips render inside it so they get the same.
 */
export function NewAdminRoot({ className, children, ...props }: ComponentProps<"section">) {
  const [root, setRoot] = useState<HTMLElement | null>(null);
  return (
    <section ref={setRoot} className={cn("new-admin", className)} {...props}>
      <PortalContainerProvider container={root}>
        <TooltipProvider delayDuration={300}>{children}</TooltipProvider>
      </PortalContainerProvider>
    </section>
  );
}
