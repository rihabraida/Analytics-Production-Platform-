// middleware.ts — runs on EVERY request before any page renders.
// This is your security guard. It reads the session and decides
// whether to allow, redirect, or block the request.
//
// IMPORTANT: This file MUST be at src/middleware.ts
// Do not put it inside app/ or anywhere else.

// import { auth } from "@/lib/auth"
// import { NextResponse } from "next/server"

// export default auth((req: any) => {
//   const { pathname } = req.nextUrl
//   const session      = req.auth          // the current session (or null)
//   const role         = session?.user?.role // "admin" | "operator" | undefined

//   // ── 1. User is NOT logged in ──────────────────────────────
//   // Allow /login to render. Block everything else.
//   if (!session) {
//     if (pathname === "/login") return NextResponse.next()
//     // Redirect to /login and remember where they wanted to go
//     const url = new URL("/login", req.url)
//     url.searchParams.set("callbackUrl", pathname)
//     return NextResponse.redirect(url)
//   }

//   // ── 2. User IS logged in and visiting /login ──────────────
//   // Redirect them to their correct space instead of showing login again
//   if (pathname === "/login") {
//     const dest = role === "admin" ? "/admin" : "/dashboard"
//     return NextResponse.redirect(new URL(dest, req.url))
//   }

//   // ── 3. Operator trying to reach /admin ────────────────────
//   // Block and send back to dashboard
//   if (pathname.startsWith("/admin") && role !== "admin") {
//     return NextResponse.redirect(new URL("/dashboard", req.url))
//   }

//   // ── 4. Root path "/" → redirect to correct space ─────────
//   if (pathname === "/") {
//     const dest = role === "admin" ? "/admin" : "/dashboard"
//     return NextResponse.redirect(new URL(dest, req.url))
//   }

//   // ── 5. Everything else → allow ───────────────────────────
//   return NextResponse.next()
// })

// // Tell Next.js which paths this middleware runs on.
// // Excludes static files, images, and NextAuth's own API routes.
// export const config = {
//   matcher: [
//     "/((?!_next/static|_next/image|favicon.ico|api/auth).*)",
//   ],
// }

// src/middleware.ts
// Uses roleName (from roles table) instead of role string directly on user

import { auth } from "@/lib/auth"
import { NextResponse } from "next/server"

export default auth((req: any) => {
  const { pathname } = req.nextUrl
  const session      = req.auth
  const roleName     = session?.user?.roleName  // "admin" | "operator" | etc.

  // ── Not logged in ─────────────────────────────────────────
  if (!session) {
    if (pathname === "/login") return NextResponse.next()
    const url = new URL("/login", req.url)
    url.searchParams.set("callbackUrl", pathname)
    return NextResponse.redirect(url)
  }

  // ── Already logged in, visiting /login ────────────────────
  if (pathname === "/login") {
    const dest = roleName === "admin" ? "/admin" : "/dashboard"
    return NextResponse.redirect(new URL(dest, req.url))
  }

  // ── Non-admin trying to reach /admin ──────────────────────
  if (pathname.startsWith("/admin") && roleName !== "admin") {
    return NextResponse.redirect(new URL("/dashboard", req.url))
  }

  // ── Root redirect ─────────────────────────────────────────
  if (pathname === "/") {
    const dest = roleName === "admin" ? "/admin" : "/dashboard"
    return NextResponse.redirect(new URL(dest, req.url))
  }

  return NextResponse.next()
})

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|api/auth).*)"],
}