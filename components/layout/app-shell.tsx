import { Suspense, type ReactNode } from "react";
import { ShellRouteGate } from "./shell-route-gate";
import { ShellNavigation } from "./shell-nav";

function ShellFallback() {
  return (
    <header className="no-print sticky top-0 z-20 h-13 border-b border-[#E6E4DF] bg-white lg:pl-[248px]" />
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  return (
    <ShellRouteGate
      guestFallback={children}
      adminShell={
        <div className="min-h-screen bg-[#F8F7F4] text-[#18181B]">
          <Suspense fallback={<ShellFallback />}>
            <ShellNavigation />
          </Suspense>
          <div className="min-w-0 lg:pl-[248px] print:pl-0">
            <main className="mx-auto w-full min-w-0 max-w-[1320px] px-4 py-5 sm:px-6 lg:px-7 lg:py-6 print:max-w-none print:p-0">
              {children}
            </main>
          </div>
        </div>
      }
    />
  );
}
