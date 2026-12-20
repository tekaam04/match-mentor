import { Suspense } from "react";
import { AppHeader, AppHeaderSkeleton } from "@/components/app-header";

export default function AppLayout({ children }: LayoutProps<"/">) {
  return (
    // --tab-bar-height: the phone tab bar's height, so pages and sticky actions can clear it.
    <div className="flex flex-1 flex-col bg-background [--tab-bar-height:calc(4.25rem+env(safe-area-inset-bottom))] md:[--tab-bar-height:0px]">
      <Suspense fallback={<AppHeaderSkeleton />}>
        <AppHeader />
      </Suspense>
      <main className="mx-auto w-full max-w-5xl flex-1 px-5 pt-6 pb-[calc(var(--tab-bar-height)+2rem)] sm:px-6 md:pt-10 md:pb-10">{children}</main>
    </div>
  );
}
