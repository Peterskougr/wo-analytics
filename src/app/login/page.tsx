import { prisma } from "@/lib/prisma";
import { Card, CardContent, CardHeader, CardTitle, Button } from "@/components/ui";

export const dynamic = "force-dynamic";

export default async function LoginPage() {
  const users = await prisma.user.findMany({ orderBy: { role: "asc" } });
  return (
    <div className="mx-auto mt-10 max-w-md">
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Sign in to UDEFlow</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="mb-4 text-sm text-slate-500">
            MVP sign-in — choose a seeded user (no password).
          </p>
          <form action="/api/auth/login" method="post" className="space-y-3">
            <select
              name="email"
              className="flex h-9 w-full rounded-md border border-border bg-white px-3 text-sm"
              defaultValue={users[0]?.email}
            >
              {users.map((u) => (
                <option key={u.id} value={u.email}>
                  {u.name} — {u.role}
                </option>
              ))}
            </select>
            <Button type="submit" className="w-full">
              Sign in
            </Button>
          </form>
          {users.length === 0 && (
            <p className="mt-4 text-sm text-red-600">
              No users found. Run <code>npm run db:seed</code> first.
            </p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
