import type { Metadata } from "next";
import "./globals.css";
import { Sidebar } from "@/components/sidebar";
import { getCurrentUser } from "@/lib/auth";

export const metadata: Metadata = {
  title: "UDEFlow",
  description: "Workflow and document platform for Greek ΥΔΕ files",
};

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getCurrentUser();
  return (
    <html lang="en">
      <body>
        <div className="flex h-screen overflow-hidden">
          <Sidebar />
          <div className="flex flex-1 flex-col overflow-hidden">
            <header className="flex h-14 shrink-0 items-center justify-end gap-4 border-b border-border bg-white px-6">
              {user ? (
                <div className="flex items-center gap-3 text-sm">
                  <span className="text-slate-600">{user.name}</span>
                  <span className="rounded bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600">
                    {user.role}
                  </span>
                  <a href="/api/auth/logout" className="text-xs text-slate-400 hover:text-slate-700">
                    Sign out
                  </a>
                </div>
              ) : (
                <a href="/login" className="text-sm text-blue-600">
                  Sign in
                </a>
              )}
            </header>
            <main className="flex-1 overflow-auto p-6">{children}</main>
          </div>
        </div>
      </body>
    </html>
  );
}
