import { prisma } from "@/lib/prisma";
import { Card, CardContent } from "@/components/ui";

export const dynamic = "force-dynamic";

export default async function AuditPage() {
  const logs = await prisma.auditLog.findMany({
    include: { user: { select: { name: true } }, job: { select: { reference: true } } },
    orderBy: { createdAt: "desc" },
    take: 200,
  });
  return (
    <div className="space-y-6">
      <h1 className="text-xl font-semibold">Audit log</h1>
      <Card>
        <CardContent className="p-0">
          <table className="w-full text-sm">
            <thead className="border-b border-border text-left text-xs text-slate-500">
              <tr>
                <th className="p-3">When</th>
                <th className="p-3">User</th>
                <th className="p-3">Action</th>
                <th className="p-3">Entity</th>
                <th className="p-3">Job</th>
              </tr>
            </thead>
            <tbody>
              {logs.map((l) => (
                <tr key={l.id} className="border-b border-border last:border-0">
                  <td className="p-3 whitespace-nowrap text-slate-500">{l.createdAt.toLocaleString()}</td>
                  <td className="p-3">{l.user?.name ?? "system"}</td>
                  <td className="p-3 font-medium">{l.action}</td>
                  <td className="p-3">{l.entityType}</td>
                  <td className="p-3">{l.job?.reference ?? "—"}</td>
                </tr>
              ))}
              {logs.length === 0 && (
                <tr><td className="p-6 text-center text-slate-400" colSpan={5}>No audit entries yet.</td></tr>
              )}
            </tbody>
          </table>
        </CardContent>
      </Card>
    </div>
  );
}
