import { cookies } from "next/headers";
import { prisma } from "@/lib/prisma";
import type { Role } from "@/lib/domain";

// Deliberately simple session for the MVP: a signed-ish cookie holding the
// user id. This is NOT production-grade auth — see README "known limitations".
// It exists to give every action an actor for the audit trail and to drive
// role-based UI gating.

const COOKIE_NAME = "udeflow_session";

export interface SessionUser {
  id: string;
  name: string;
  email: string;
  role: Role;
}

export async function getCurrentUser(): Promise<SessionUser | null> {
  const userId = cookies().get(COOKIE_NAME)?.value;
  if (!userId) return null;
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) return null;
  return { id: user.id, name: user.name, email: user.email, role: user.role as Role };
}

export async function requireUser(): Promise<SessionUser> {
  const user = await getCurrentUser();
  if (!user) throw new Error("Not authenticated");
  return user;
}

export function setSession(userId: string): void {
  cookies().set(COOKIE_NAME, userId, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });
}

export function clearSession(): void {
  cookies().delete(COOKIE_NAME);
}

export function hasRole(user: SessionUser | null, ...roles: Role[]): boolean {
  return !!user && roles.includes(user.role);
}
