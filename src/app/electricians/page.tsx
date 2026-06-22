import { prisma } from "@/lib/prisma";
import { createElectrician } from "@/app/actions";
import { Card, CardContent, CardHeader, CardTitle, Button, Input, Label } from "@/components/ui";

export const dynamic = "force-dynamic";

export default async function ElectriciansPage() {
  const electricians = await prisma.electrician.findMany({ orderBy: { createdAt: "desc" } });
  return (
    <div className="space-y-6">
      <h1 className="text-xl font-semibold">Electricians</h1>
      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-1">
          <CardHeader><CardTitle>New electrician</CardTitle></CardHeader>
          <CardContent>
            <form action={createElectrician} className="space-y-3">
              <div><Label>Name *</Label><Input name="name" required /></div>
              <div><Label>License number</Label><Input name="licenseNumber" /></div>
              <div><Label>Phone</Label><Input name="phone" /></div>
              <div><Label>Email</Label><Input name="email" type="email" /></div>
              <Button type="submit" className="w-full">Create</Button>
            </form>
          </CardContent>
        </Card>
        <Card className="lg:col-span-2">
          <CardContent className="p-0">
            <table className="w-full text-sm">
              <thead className="border-b border-border text-left text-xs text-slate-500">
                <tr><th className="p-3">Name</th><th className="p-3">License</th><th className="p-3">Phone</th><th className="p-3">Email</th></tr>
              </thead>
              <tbody>
                {electricians.map((e) => (
                  <tr key={e.id} className="border-b border-border last:border-0">
                    <td className="p-3 font-medium">{e.name}</td>
                    <td className="p-3">{e.licenseNumber ?? "—"}</td>
                    <td className="p-3">{e.phone ?? "—"}</td>
                    <td className="p-3">{e.email ?? "—"}</td>
                  </tr>
                ))}
                {electricians.length === 0 && (
                  <tr><td className="p-3 text-slate-400" colSpan={4}>No electricians yet.</td></tr>
                )}
              </tbody>
            </table>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
