import { NextResponse, type NextRequest } from "next/server";
import { sessionCookie } from "./app/auth/cookie";

export function proxy(request: NextRequest) {
  if (request.nextUrl.pathname === "/login" || request.cookies.has(sessionCookie)) return NextResponse.next();
  if (request.nextUrl.pathname.startsWith("/api/")) return new NextResponse(null, { status: 401 });
  return NextResponse.redirect(new URL("/login", request.url));
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|icon.svg|apple-icon.png).*)"],
};
