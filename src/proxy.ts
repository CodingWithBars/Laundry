import { NextResponse, type NextRequest } from "next/server";
import { isCustomerOnlyMode, isPathAllowedInMode } from "@/lib/app-mode";

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (isCustomerOnlyMode() && !isPathAllowedInMode(pathname, "customer")) {
    if (pathname === "/staff" || pathname.startsWith("/staff/")) {
      return NextResponse.redirect(new URL("/login", request.url));
    }
    return NextResponse.redirect(new URL("/dashboard", request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/staff/:path*",
    "/users/:path*",
    "/shops/:path*",
    "/customers/:path*",
    "/inventory/:path*",
    "/orders/new/:path*",
  ],
};
