import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { Card, CardContent, Button, Select, Input, Label } from "@/components/ui";
import { StatusBadge } from "@/components/status-badge";
import { JOB_STATUSES, type JobStatus } from "@/lib/domain";

export const dynamic = "force-dynamic";

export default async function JobsPage({
  searchParams,
}: {
  searchParams: { status?: string; electricianId?: string; from?: string; to?: string };
}) {
  const where: any = {};
  if (searchParams.status) where.status = searchParams.status as JobStatus;
  if (searchParams.electricianId) where.electricianId = searchParams.electricianId;
  if (searchParams.from || searchParams.to) {
    where.createdAt = {};
    if (searchParams.from) where.createdAt.gte = new Date(searchParams.from);
    if (searchParams.to) where.createdAt.lte = new Date(searchParams.to);
  }

  const [jobs, electricians] = await Promise.all([
    prisma.job.findMany({
      where,
      include: { customer: true, electrician: true, property: true },
      orderBy: { createdAt: "desc" },
    }),
    prisma.electrician.findMany({ orderBy: { name: "asc" } }),
  ]);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-semibold">Jobs</h1>
        <Link href="/jobs/new"><Button>New ΥΔΕ job</Button></Link>
      </div>

      <Card>
        <CardContent className="pt-5">
          <form className="grid grid-cols-1 gap-3 sm:grid-cols-5" method="get">
            <div>
              <Label>Status</Label>
              <Select name="status" defaultValue={searchParams.status ?? ""}>
                <option value="">All</option>
                {JOB_STATUSES.map((s) => <option key={s} value={s}>{s.replaceAll("_", " ")}</option>)}
              </Select>
            </div>
            <div>
              <Label>Electrician</Label>
              <Select name="electricianId" defaultValue={searchParams.electricianId ?? ""}>
                <option value="">All</option>
                {electricians.map((e) => <option key={e.id} value={e.id}>{e.name}</option>)}
              </Select>
            </div>
            <div><Label>From</Label><Input type="date" name="from" defaultValue={searchParams.from} /></div>
            <div><Label>To</Label><Input type="date" name="to" defaultValue={searchParams.to} /></div>
            <div className="flex items-end gap-2">
              <Button type="submit" className="flex-1">Filter</Button>
              <Link href="/jobs" className="flex-1"><Button variant="outline" className="w-full">Reset</Button></Link>
            </div>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="p-0">
          <table className="w-full text-sm">
            <thead className="border-b border-border text-left text-xs text-slate-500">
              <tr>
                <th className="p-3">Reference</th>
                <th className="p-3">Customer</th>
                <th className="p-3">Property</th>
                <th className="p-3">Electrician</th>
                <th className="p-3">Status</th>
                <th className="p-3">Created</th>
              </tr>
            </thead>
            <tbody>
              {jobs.map((j) => (
                <tr key={j.id} className="border-b border-border last:border-0 hover:bg-slate-50">
                  <td className="p-3 font-medium">
                    <Link href={`/jobs/${j.id}`} className="text-blue-600 hover:underline">{j.reference}</Link>
                  </td>
                  <td className="p-3">{j.customer?.name ?? "—"}</td>
                  <td className="p-3">{j.property?.address ?? "—"}</td>
                  <td className="p-3">{j.electrician?.name ?? "—"}</td>
                  <td className="p-3"><StatusBadge status={j.status} /></td>
                  <td className="p-3 text-slate-500">{j.createdAt.toLocaleDateString()}</td>
                </tr>
              ))}
              {jobs.length === 0 && (
                <tr><td className="p-6 text-center text-slate-400" colSpan={6}>No jobs match these filters.</td></tr>
              )}
            </tbody>
          </table>
        </CardContent>
      </Card>
    </div>
  );
}
