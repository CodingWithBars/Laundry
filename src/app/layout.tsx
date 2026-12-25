import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { getAppMode } from "@/lib/app-mode";
import {
  hasAnyUserAccount,
  loadCatalog,
  loadSessionByUserId,
} from "@/lib/catalog";
import { emptyCatalog } from "@/lib/catalog-types";
import { ToasterProvider } from "@/components/toaster";
import { BRAND_LOGO, BRAND_NAME } from "@/lib/brand";
import { readSessionUserId } from "@/lib/session";
import { StoreProvider } from "@/lib/store";
import type { SessionUser } from "@/lib/types";
import "./globals.css";

export const dynamic = "force-dynamic";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: BRAND_NAME,
  description: "Laundry services, customer tickets, and shop management.",
  icons: {
    icon: [{ url: BRAND_LOGO, type: "image/jpeg" }],
    apple: [{ url: BRAND_LOGO, type: "image/jpeg" }],
  },
};

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const appMode = getAppMode();
  let initialUser: SessionUser | null = null;
  let catalog = emptyCatalog();
  let hasAccounts = appMode === "customer";
  let dbError: string | null = null;

  try {
    const sessionUserId = await readSessionUserId();
    initialUser = sessionUserId
      ? await loadSessionByUserId(sessionUserId)
      : null;
    if (
      appMode === "customer" &&
      initialUser &&
      initialUser.role !== "customer"
    ) {
      initialUser = null;
    }
    catalog = await loadCatalog(initialUser);
    hasAccounts =
      appMode === "customer" ? true : await hasAnyUserAccount();
  } catch (error) {
    dbError =
      error instanceof Error
        ? error.message
        : "Could not connect to the laundry_shop database.";
  }

  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <body className="min-h-full bg-background text-foreground">
        <ToasterProvider>
          <StoreProvider
            initialUser={initialUser}
            initialCatalog={catalog}
            hasAccounts={hasAccounts}
            appMode={appMode}
            dbError={dbError}
          >
            {children}
          </StoreProvider>
        </ToasterProvider>
      </body>
    </html>
  );
}
