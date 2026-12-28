import type { CSSProperties } from "react";
import { Toaster } from "sonner";
import { AdminSidebar, AdminTabs } from "@/components/admin/AdminNav";
import { requireAdmin } from "@/lib/auth";
import { getNavCounts, getStoreSettings } from "@/lib/queries";

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const session = await requireAdmin();
  const [settings, counts] = await Promise.all([getStoreSettings(), getNavCounts()]);

  return (
    <div
      className="energy-root min-h-dvh text-[15px] leading-[1.7] lg:flex"
      style={{ "--accent": settings.accentColor } as CSSProperties}
    >
      <AdminSidebar username={session.username} counts={counts} />
      <div className="min-w-0 flex-1">
        {/* A save bar brings its own space at the bottom. */}
        <main className="mx-auto flex max-w-[1240px] flex-col gap-6 px-4 pb-10 has-[[data-save-bar]]:pb-0 lg:gap-7 lg:px-10 lg:pt-8">
          {children}
        </main>
        <AdminTabs />
      </div>
      <Toaster
        dir="rtl"
        visibleToasts={1}
        position="bottom-center"
        offset={{ bottom: 88 }}
        mobileOffset={{ bottom: 80, left: 16, right: 16 }}
        style={{ "--width": "420px" } as CSSProperties}
        toastOptions={{
          unstyled: true,
          classNames: {
            toast:
              "flex min-h-14 w-full items-center justify-between gap-3 rounded-shop bg-ink py-1.5 pl-2 pr-[18px] font-sans text-[15px] text-white",
            title: "font-semibold leading-[1.6]",
            content: "min-w-0 flex-1",
            icon: "hidden",
            actionButton: "h-11 flex-none rounded-shop-inner bg-highlight px-3.5 font-bold text-ink",
          },
        }}
      />
    </div>
  );
}
