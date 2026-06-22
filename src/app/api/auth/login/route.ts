import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { setSession } from "@/lib/auth";

// MVP login: pick a user by email (no password). See README limitations.
export async function POST(req: Request) {
  const form = await req.formData().catch(() => null);
  const email = (form?.get("email") as string | null)?.trim();
  if (!email) {
    return NextResponse.redirect(new URL("/login?error=missing", req.url));
  }
  const user = await prisma.user.findUnique({ where: { email } });
  if (!user) {
    return NextResponse.redirect(new URL("/login?error=notfound", req.url));
  }
  setSession(user.id);
  return NextResponse.redirect(new URL("/", req.url));
}
